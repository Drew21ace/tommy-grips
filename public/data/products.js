// Shared product and shop data. Imported by both browser modules (/data/products.js)
// and Node (scripts/build.mjs, api/*.js). Keep this file dependency-free.

export const SHOP = {
  name: 'Tommy Grips',
  siteUrl: 'https://tommy-grips.vercel.app', // TODO(Drew): swap in the custom domain once it's live
  currency: 'usd',
  freeShipping: true, // shipping is built into the price; Checkout sends no shipping rate, so this only documents the fact
  shipCountries: ['US'],
  status: 'in_stock', // confirmed by Drew Dec 1
  contactEmail: null, // TODO(Drew): what inbox should Contact messages go to?
  instagram: 'https://www.instagram.com/tommy.grips',
  maxQtyPerLine: 10,
};

export const PRODUCTS = [
  {
    id: 'tommy-grips',
    slug: 'tommy-grips',
    name: 'Tommy Grips',
    unit: 'pair',
    priceCents: 3000,
    summary:
      'Ergonomic silicone grips engineered to fight arm pump, so you can ride longer without the burn.',
    sizes: [
      { id: 'adult', label: 'Adult' },
      { id: 'kids', label: 'Kids' },
    ],
    colors: [
      {
        id: 'red',
        label: 'Red',
        hex: '#d32f2f',
        image: '/images/grips/red.webp',
        imageSmall: '/images/grips/red-320.webp',
        upchargeCents: 0,
        available: true,
      },
      {
        id: 'orange',
        label: 'Orange',
        hex: '#e8711c',
        image: '/images/grips/orange.webp',
        imageSmall: '/images/grips/orange-320.webp',
        upchargeCents: 0,
        available: true,
      },
      {
        id: 'pink',
        label: 'Pink',
        hex: '#e8509a',
        image: '/images/grips/pink.webp',
        imageSmall: '/images/grips/pink-320.webp',
        upchargeCents: 0,
        available: true,
      },
      {
        id: 'purple',
        label: 'Purple',
        hex: '#7b4fd1',
        image: '/images/grips/purple.webp',
        imageSmall: '/images/grips/purple-320.webp',
        upchargeCents: 0,
        available: true,
      },
      {
        id: 'green',
        label: 'Green',
        hex: '#3fa33f',
        image: '/images/grips/green.webp',
        imageSmall: '/images/grips/green-320.webp',
        upchargeCents: 0,
        available: true,
      },
      {
        id: 'yellow',
        label: 'Yellow',
        hex: '#e8c91c',
        image: null, // TODO(Drew): no photo shot yet for yellow
        imageSmall: null,
        upchargeCents: 0,
        available: true,
      },
      {
        id: 'blue',
        label: 'Blue',
        hex: '#1a6fff',
        image: null, // TODO(Drew): no photo shot yet for blue
        imageSmall: null,
        upchargeCents: 0,
        available: true,
      },
      {
        id: 'glow',
        label: 'Glow in the dark',
        hex: '#d8f5c8',
        image: null, // TODO(Drew): no photo shot yet for glow
        imageSmall: null,
        upchargeCents: 200, // TODO(Drew): glow +$2 upcharge carried over from the old site, not yet confirmed
        available: true,
      },
      {
        id: 'black',
        label: 'Black',
        hex: '#1b1b1f',
        image: '/images/grips/black.webp',
        imageSmall: '/images/grips/black-320.webp',
        upchargeCents: 0,
        available: false, // TODO(Drew): photo exists but black isn't in the checkout color list yet, confirm if/when it sells
      },
    ],
    specs: null, // TODO(Drew): material details, dimensions, and which bikes/handlebars this fits
  },
];

export function getProduct(id) {
  return PRODUCTS.find((product) => product.id === id || product.slug === id) || null;
}

export function getColor(product, colorId) {
  if (!product) return null;
  return product.colors.find((color) => color.id === colorId) || null;
}

export function unitPriceCents(product, colorId) {
  if (!product) return 0;
  const color = getColor(product, colorId);
  const upcharge = color ? color.upchargeCents : 0;
  return product.priceCents + upcharge;
}

export function formatMoney(cents) {
  return `$${(cents / 100).toFixed(2)}`;
}

export function isSellable(product, sizeId, colorId) {
  if (!product) return false;
  const hasSize = product.sizes.some((size) => size.id === sizeId);
  const color = getColor(product, colorId);
  return hasSize && !!color && color.available;
}
