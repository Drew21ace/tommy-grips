import Stripe from 'stripe';
import { SHOP, getProduct, getColor, unitPriceCents, isSellable } from '../public/data/products.js';

function validateCart(items) {
  if (!Array.isArray(items) || items.length < 1 || items.length > 20) return null;
  const lines = [];
  for (const item of items) {
    if (!item || typeof item !== 'object') return null;
    const { productId, sizeId, colorId, qty } = item;
    const product = getProduct(productId);
    if (!product) return null;
    const size = product.sizes.find((s) => s.id === sizeId);
    const color = getColor(product, colorId);
    if (!size || !color || !isSellable(product, sizeId, colorId)) return null;
    const qtyNum = Number(qty);
    if (!Number.isInteger(qtyNum) || qtyNum < 1 || qtyNum > SHOP.maxQtyPerLine) return null;
    lines.push({ product, size, color, qty: qtyNum });
  }
  return lines;
}

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const STRIPE_KEY = process.env.STRIPE_SECRET_KEY;
  if (!STRIPE_KEY) {
    console.warn('Checkout requested but Stripe is not configured');
    return res.status(503).json({ error: 'checkout_not_configured' });
  }

  const lines = validateCart(req.body && req.body.items);
  if (!lines) {
    return res.status(400).json({ error: 'invalid_cart' });
  }

  const protocol = req.headers['x-forwarded-proto'] || 'https';
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  const origin = `${protocol}://${host}`;

  const line_items = lines.map(({ product, size, color, qty }) => {
    const images = color.image ? [`${SHOP.siteUrl}${color.image}`] : [];
    return {
      price_data: {
        currency: SHOP.currency,
        product_data: {
          name: `${product.name}, ${size.label}, ${color.label}`,
          ...(images.length ? { images } : {}),
        },
        unit_amount: unitPriceCents(product, color.id),
      },
      quantity: qty,
    };
  });

  const cart = lines
    .map(({ product, size, color, qty }) => `${product.id}:${size.id}:${color.id}:${qty}`)
    .join('|');

  const shipping_options = SHOP.freeShipping
    ? [
        {
          shipping_rate_data: {
            type: 'fixed_amount',
            fixed_amount: { amount: 0, currency: SHOP.currency },
            display_name: 'Free shipping',
          },
        },
      ]
    : undefined;

  const stripe = new Stripe(STRIPE_KEY);

  try {
    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      line_items,
      shipping_address_collection: { allowed_countries: SHOP.shipCountries },
      phone_number_collection: { enabled: true },
      ...(shipping_options ? { shipping_options } : {}),
      metadata: { cart, source: 'site' },
      // Stripe Tax is a paid add-on; leaving automatic_tax off until Drew decides to enable it.
      success_url: `${origin}/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/cart?canceled=1`,
    });

    return res.status(200).json({ url: session.url });
  } catch (err) {
    console.error('Stripe checkout error:', err.message);
    return res.status(502).json({ error: 'checkout_failed' });
  }
}
