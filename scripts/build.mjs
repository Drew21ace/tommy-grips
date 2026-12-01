// Static site generator. Run with `node scripts/build.mjs`.
// Renders pages from the `pages` registry below into public/<path>/index.html
// (public/index.html for the home page), plus the manifest and sitemap.

import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SHOP, PRODUCTS, getProduct, getColor, unitPriceCents, formatMoney } from '../public/data/products.js';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const PUBLIC_DIR = path.join(ROOT, 'public');
const BUILD_YEAR = new Date().getFullYear();

const RING_ICON =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8"></circle></svg>';

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function ring(hex, selected) {
  const pressed = selected ? ' aria-pressed="true"' : '';
  return `<span class="ring" style="--ring-color:${escapeHtml(hex)}"${pressed}></span>`;
}

const NAV_LINKS = [
  { href: '/shop', label: 'Shop' },
  { href: '/#how', label: 'How it works' },
  { href: '/shipping', label: 'Shipping' },
];

function siteHeader(page) {
  const navHtml = NAV_LINKS.map((link) => {
    const linkPath = link.href.split('#')[0];
    const current = page && page.path === linkPath;
    return `<a href="${link.href}"${current ? ' aria-current="page"' : ''}>${link.label}</a>`;
  }).join('\n');
  return `
<header class="site-header">
  <div class="wrap">
    <a class="logo" href="/">
      <img src="/images/logo-160.webp" width="48" height="48" alt="Tommy Grips" />
    </a>
    <nav class="nav-desktop site-nav" aria-label="Main">
      ${navHtml}
    </nav>
    <div class="header-right">
      <details class="nav-toggle">
        <summary aria-label="Menu">Menu</summary>
        <nav class="site-nav">
          ${navHtml}
        </nav>
      </details>
      <div class="header-actions">
        <button type="button" class="cart-button" id="cart-toggle" aria-label="Cart, 0 items">
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8" fill="none" stroke="currentColor"></circle></svg>
          <span class="cart-count" id="cart-count" data-cart-count hidden>0</span>
        </button>
      </div>
    </div>
  </div>
</header>`;
}

function siteFooter() {
  return `
<footer class="site-footer">
  <div class="wrap">
    <div class="footer-brand">
      <img src="/images/logo-160.webp" width="64" height="64" alt="Tommy Grips" />
      <span class="footer-tagline">Pressure Point Performance</span>
    </div>
    <nav class="footer-links">
      <a href="${escapeHtml(SHOP.instagram)}">Instagram</a>
      <a href="/shipping">Shipping</a>
      <a href="/returns">Returns</a>
      <a href="/contact">Contact</a>
    </nav>
    <div class="footer-bottom">
      <span>&copy; ${BUILD_YEAR} Tommy Grips</span>
    </div>
  </div>
</footer>
<div id="cart-drawer" hidden></div>`;
}

function layout(page) {
  const url = `${SHOP.siteUrl}${page.path}`;
  const jsonLd = page.jsonLd
    ? `<script type="application/ld+json">${JSON.stringify(page.jsonLd)}</script>`
    : '';
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${escapeHtml(page.title)}</title>
${page.noindex ? '<meta name="robots" content="noindex">' : ''}
<meta name="description" content="${escapeHtml(page.description)}">
<link rel="canonical" href="${url}">
<meta property="og:title" content="${escapeHtml(page.title)}">
<meta property="og:description" content="${escapeHtml(page.description)}">
<meta property="og:type" content="website">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SHOP.siteUrl}/images/og.jpg">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${escapeHtml(page.title)}">
<meta name="twitter:description" content="${escapeHtml(page.description)}">
<meta name="twitter:image" content="${SHOP.siteUrl}/images/og.jpg">
<meta name="theme-color" content="#07080c">
<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="icon" href="/favicon-32.png" type="image/png" sizes="32x32">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Teko:wght@500;600&family=Barlow:wght@400;500&family=Barlow+Condensed:wght@500&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/css/site.css">
${jsonLd}
</head>
<body>
${siteHeader(page)}
<main>
${page.main}
</main>
${siteFooter()}
<script type="module" src="/js/cart.js"></script>
${page.bodyScript || ''}
</body>
</html>
`;
}

function homePage() {
  const product = getProduct('tommy-grips');
  const photoColors = product.colors.filter((color) => color.image && color.available);
  const defaultColor = product.colors.find((color) => color.id === 'red');
  const priceLine = `$${product.priceCents / 100} a pair`;

  const heroSwatches = photoColors
    .map((color, index) => {
      const pressed = color.id === defaultColor.id;
      return `<button type="button" class="swatch hero-swatch" data-color="${color.id}" data-image="${escapeHtml(color.image)}" data-alt="Tommy Grips, ${color.label}, in the pack" aria-pressed="${pressed}" aria-label="${color.label}">
        ${ring(color.hex, pressed)}
      </button>`;
    })
    .join('\n');

  const benefits = ['Fight arm pump', 'Reduce numbness', 'More control', 'Ride longer'];
  const benefitsList = benefits
    .map((benefit) => `<li>${ring('var(--blue)', false)}<span>${benefit}</span></li>`)
    .join('\n');

  const colorStrip = product.colors
    .map((color) => {
      const note = !color.available
        ? 'Not available yet'
        : color.image
        ? ''
        : 'Photo coming soon';
      return `<li class="swatch">
        ${ring(color.hex, false)}
        <span class="swatch-label">${color.label}</span>
        ${note ? `<span class="swatch-note">${note}</span>` : ''}
      </li>`;
    })
    .join('\n');

  const main = `
<section class="hero">
  <div class="wrap">
    <div class="hero-media">
      <div class="hero-photo">
        <img id="hero-photo" src="${escapeHtml(defaultColor.image)}" width="494" height="494" fetchpriority="high" alt="Tommy Grips, ${defaultColor.label}, in the pack">
      </div>
      <div class="swatch-row">
        ${heroSwatches}
      </div>
    </div>
    <div class="hero-copy">
      <h1><span class="line">Ride longer.</span><span class="line line-blue">Ride stronger.</span></h1>
      <p>${product.summary}</p>
      <div class="hero-price">
        <span class="price">${priceLine}</span>
        <span class="shipping">Free shipping</span>
      </div>
      <div class="hero-actions">
        <a class="btn btn-primary" href="/products/${product.slug}">Shop grips</a>
        <a class="btn-text" href="#how">How it works</a>
      </div>
    </div>
  </div>
</section>

<section id="how">
  <div class="wrap section-grid">
    <div class="section-head">
      <h2>The pressure point behind every rider's arm pump</h2>
      <p>The spot between your thumb and index finger is called Hegu (LI4), one of the most sensitive pressure points in your hand. When gripping handlebars, pressure builds here and radiates up through your forearms. That's arm pump. Riders have tried everything to solve it, and some even get surgery. Tommy Grips redistribute that pressure so you can ride without the burn.</p>
    </div>
    <ul class="ring-list">
      ${benefitsList}
    </ul>
  </div>
</section>

<section>
  <div class="wrap">
    <div class="section-head">
      <h2>Why riders switch</h2>
    </div>
    <ul class="ring-list">
      <li>${ring('var(--blue)', false)}<span>Premium silicone that outlasts standard foam grip donuts. Built tough enough to handle race after race without wearing down.</span></li>
      <li>${ring('var(--blue)', false)}<span>Ergonomic bumps target the Hegu pressure point between your thumb and index finger, relieving the tension that causes arm pump in your forearms.</span></li>
    </ul>
  </div>
</section>

<section class="color-strip">
  <div class="wrap">
    <div class="section-head">
      <h2>Colors</h2>
    </div>
    <ul>
      ${colorStrip}
    </ul>
  </div>
</section>

<section class="closing">
  <div class="wrap">
    <img class="closing-logo" src="/images/logo-400.webp" width="200" height="200" loading="lazy" alt="Tommy Grips">
    <h2>Pick your color</h2>
    <div class="hero-price">
      <span class="price">${priceLine}</span>
      <span class="shipping">Free shipping</span>
    </div>
    <a class="btn btn-primary" href="/products/${product.slug}">Shop grips</a>
  </div>
</section>
`;

  const bodyScript = `<script>
(function () {
  var photo = document.getElementById('hero-photo');
  var swatches = document.querySelectorAll('.hero-swatch');
  swatches.forEach(function (button) {
    button.addEventListener('click', function () {
      swatches.forEach(function (other) {
        other.setAttribute('aria-pressed', other === button ? 'true' : 'false');
      });
      photo.setAttribute('src', button.getAttribute('data-image'));
      photo.setAttribute('alt', button.getAttribute('data-alt'));
    });
  });
})();
</script>`;

  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: SHOP.name,
      url: SHOP.siteUrl,
      logo: `${SHOP.siteUrl}/images/logo-400.webp`,
      sameAs: [SHOP.instagram],
    },
    {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: product.name,
      description: product.summary,
      image: `${SHOP.siteUrl}${defaultColor.image}`,
      offers: {
        '@type': 'Offer',
        price: (product.priceCents / 100).toFixed(2),
        priceCurrency: SHOP.currency.toUpperCase(),
        availability:
          SHOP.status === 'preorder' ? 'https://schema.org/PreOrder' : 'https://schema.org/InStock',
      },
    },
  ];

  return {
    path: '/',
    outFile: 'index.html',
    title: `${SHOP.name}, Pressure Point Performance`,
    description: product.summary,
    main,
    bodyScript,
    jsonLd,
  };
}

function shopPage() {
  const hasUpcharge = PRODUCTS.some((product) => product.colors.some((color) => color.upchargeCents > 0));
  const single = PRODUCTS.length === 1;

  const cards = PRODUCTS.map((product) => {
    const thumbColor = getColor(product, 'red') || product.colors.find((color) => color.imageSmall);
    const priceLabel = hasUpcharge
      ? `From ${formatMoney(product.priceCents)} a ${product.unit}`
      : `${formatMoney(product.priceCents)} a ${product.unit}`;
    const dots = product.colors
      .filter((color) => color.available)
      .map((color) => ring(color.hex, false))
      .join('\n');

    if (single) {
      return `
    <a class="shop-feature" href="/products/${product.slug}">
      <div class="shop-feature-photo">
        <img src="${escapeHtml(thumbColor ? thumbColor.image : '')}" width="494" height="494" loading="lazy" alt="${escapeHtml(product.name)}, ${escapeHtml(thumbColor ? thumbColor.label : '')}, in the pack">
      </div>
      <div class="shop-feature-info">
        <h3>${escapeHtml(product.name)}</h3>
        <p class="shop-feature-price money">${escapeHtml(priceLabel)}</p>
        <div class="shop-card-dots" aria-hidden="true">
          ${dots}
        </div>
        <p class="muted">Free shipping</p>
        <span class="btn btn-primary">Choose options</span>
      </div>
    </a>`;
    }

    return `
    <a class="shop-card" href="/products/${product.slug}">
      <div class="shop-card-photo">
        <img src="${escapeHtml(thumbColor ? thumbColor.imageSmall : '')}" width="320" height="320" loading="lazy" alt="${escapeHtml(product.name)}, ${escapeHtml(thumbColor ? thumbColor.label : '')}, in the pack">
      </div>
      <h3>${escapeHtml(product.name)}</h3>
      <p class="shop-card-price money">${escapeHtml(priceLabel)}</p>
      <div class="shop-card-dots" aria-hidden="true">
        ${dots}
      </div>
    </a>`;
  }).join('\n');

  const main = `
<section class="shop-intro">
  <div class="wrap">
    <h1>Shop</h1>
    <p>Ergonomic silicone grips engineered to fight arm pump, so you can ride longer without the burn.</p>
  </div>
</section>
<section class="shop-grid-section">
  <div class="wrap">
    <div class="shop-grid${single ? ' shop-grid-single' : ''}">
      ${cards}
    </div>
  </div>
</section>`;

  return {
    path: '/shop',
    outFile: 'shop/index.html',
    title: 'Shop Tommy Grips',
    description: 'Ergonomic silicone grips engineered to fight arm pump, so you can ride longer without the burn.',
    main,
  };
}

function productPage(product) {
  const photoColors = product.colors.filter((color) => color.image);
  const defaultColor = getColor(product, 'red') || photoColors[0];
  const statusWord = SHOP.status === 'preorder' ? 'Preorder' : 'In stock';
  const shippingLine = `Free shipping to ${SHOP.shipCountries.join('/')} addresses.`;

  const thumbs = photoColors
    .map(
      (color) => `
      <button type="button" class="gallery-thumb" data-color="${color.id}" aria-pressed="${color.id === defaultColor.id}" aria-label="${escapeHtml(color.label)}">
        <img src="${escapeHtml(color.imageSmall)}" width="80" height="80" alt="${escapeHtml(product.name)}, ${escapeHtml(color.label)}, in the pack">
      </button>`
    )
    .join('\n');

  const sizeOptions = product.sizes
    .map(
      (size) => `
      <label class="segmented-option">
        <input type="radio" name="size" value="${size.id}" required>
        <span>${escapeHtml(size.label)}</span>
      </label>`
    )
    .join('\n');

  const availableColors = product.colors.filter((color) => color.available);
  const unavailableColors = product.colors.filter((color) => !color.available);

  const colorOptions = availableColors
    .map(
      (color) => `
      <label class="swatch-radio">
        <input type="radio" name="color" value="${color.id}" required>
        <span class="ring" style="--ring-color:${escapeHtml(color.hex)}"></span>
        <span class="swatch-radio-label">${escapeHtml(color.label)}</span>
      </label>`
    )
    .join('\n');

  const unavailableColorsLine = unavailableColors.length
    ? `<p class="swatch-note muted">${escapeHtml(unavailableColors.map((color) => `${color.label}: not available yet`).join(', '))}</p>`
    : '';

  const specsMarkup = product.specs
    ? `<ul class="specs-list">${product.specs.map((spec) => `<li>${escapeHtml(spec)}</li>`).join('\n')}</ul>`
    : '<p class="muted">Specs coming soon</p>';

  const main = `
<section class="product-page">
  <div class="wrap product-layout">
    <div class="product-gallery">
      <div class="gallery-main">
        <img id="product-photo" src="${escapeHtml(defaultColor.image)}" width="494" height="494" fetchpriority="high" alt="Tommy Grips, ${escapeHtml(defaultColor.label)}, in the pack">
        <p class="gallery-note muted" id="gallery-note" hidden></p>
      </div>
      <div class="gallery-thumbs" role="group" aria-label="Color photos">
        ${thumbs}
      </div>
    </div>

    <form class="buy-box" id="buy-box">
      <h1>${escapeHtml(product.name)}</h1>
      <p class="buy-status">${statusWord}. ${escapeHtml(SHOP.shipNote)}.</p>
      <p class="buy-status">${shippingLine}</p>
      <p class="buy-price">
        <span class="price money" id="buy-price">${formatMoney(product.priceCents)}</span>
        <span class="buy-upcharge" id="buy-upcharge" hidden></span>
      </p>

      <fieldset class="field">
        <legend>Size</legend>
        <div class="segmented" role="radiogroup" aria-label="Size">
          ${sizeOptions}
        </div>
      </fieldset>

      <fieldset class="field">
        <legend>Color, <span id="selected-color-label">Choose a color</span></legend>
        <div class="swatch-group" role="radiogroup" aria-label="Color">
          ${colorOptions}
        </div>
        ${unavailableColorsLine}
      </fieldset>

      <div class="field">
        <label for="qty">Quantity</label>
        <div class="qty-stepper">
          <button type="button" id="qty-minus" aria-label="Decrease quantity">-</button>
          <input type="number" id="qty" min="1" max="${SHOP.maxQtyPerLine}" value="1">
          <button type="button" id="qty-plus" aria-label="Increase quantity">+</button>
        </div>
      </div>

      <button type="button" class="btn btn-primary add-to-cart" id="add-to-cart">Add to cart</button>
      <p class="form-message" id="form-message" role="alert" hidden></p>
    </form>
  </div>
</section>

<section id="how">
  <div class="wrap">
    <div class="section-head">
      <h2>How it works</h2>
      <p>The spot between your thumb and index finger is called Hegu (LI4), one of the most sensitive pressure points in your hand. When gripping handlebars, pressure builds here and radiates up through your forearms. That's arm pump. Riders have tried everything to solve it, and some even get surgery. Tommy Grips redistribute that pressure so you can ride without the burn.</p>
    </div>
  </div>
</section>

<section>
  <div class="wrap">
    <div class="section-head">
      <h2>Details</h2>
    </div>
    ${specsMarkup}
  </div>
</section>`;

  const bodyScript = `<script type="module">
import { getProduct, getColor, unitPriceCents, formatMoney } from '/data/products.js';

const product = getProduct('${product.id}');
const form = document.getElementById('buy-box');
const photo = document.getElementById('product-photo');
const note = document.getElementById('gallery-note');
const thumbButtons = Array.from(document.querySelectorAll('.gallery-thumb'));
const colorLabel = document.getElementById('selected-color-label');
const priceEl = document.getElementById('buy-price');
const upchargeEl = document.getElementById('buy-upcharge');
const qtyInput = document.getElementById('qty');
const addButton = document.getElementById('add-to-cart');
const formMessage = document.getElementById('form-message');

function findRadio(name, value) {
  return Array.from(form.querySelectorAll('input[name="' + name + '"]')).find((input) => input.value === value) || null;
}

function viewPhoto(color) {
  if (!color.image) return;
  photo.setAttribute('src', color.image);
  photo.setAttribute('alt', 'Tommy Grips, ' + color.label + ', in the pack');
  note.hidden = true;
  thumbButtons.forEach((button) => {
    button.setAttribute('aria-pressed', button.dataset.color === color.id ? 'true' : 'false');
  });
}

function applyColor(colorId) {
  const color = getColor(product, colorId);
  if (!color) return;
  if (color.image) {
    viewPhoto(color);
  } else {
    note.hidden = false;
    note.textContent = 'Photo of ' + color.label + ' coming soon';
    thumbButtons.forEach((button) => button.setAttribute('aria-pressed', 'false'));
  }
  colorLabel.textContent = color.label;
  priceEl.textContent = formatMoney(unitPriceCents(product, colorId));
  if (color.upchargeCents > 0) {
    upchargeEl.hidden = false;
    upchargeEl.textContent = '+' + formatMoney(color.upchargeCents);
  } else {
    upchargeEl.hidden = true;
  }
}

function currentSelection() {
  const sizeInput = form.querySelector('input[name="size"]:checked');
  const colorInput = form.querySelector('input[name="color"]:checked');
  return {
    sizeId: sizeInput ? sizeInput.value : null,
    colorId: colorInput ? colorInput.value : null,
  };
}

function updateAddButtonState() {
  const { sizeId, colorId } = currentSelection();
  const ready = Boolean(sizeId) && Boolean(colorId);
  addButton.classList.toggle('btn-primary', ready);
  addButton.classList.toggle('btn-ghost', !ready);
}

form.querySelectorAll('input[name="size"]').forEach((input) => {
  input.addEventListener('change', updateAddButtonState);
});

form.querySelectorAll('input[name="color"]').forEach((input) => {
  input.addEventListener('change', () => {
    applyColor(input.value);
    updateAddButtonState();
  });
});

thumbButtons.forEach((button) => {
  button.addEventListener('click', () => {
    const colorId = button.dataset.color;
    const radio = findRadio('color', colorId);
    if (radio && !radio.disabled) {
      radio.checked = true;
      applyColor(colorId);
      updateAddButtonState();
    } else {
      viewPhoto(getColor(product, colorId));
    }
  });
});

document.getElementById('qty-minus').addEventListener('click', () => {
  qtyInput.value = Math.max(1, (parseInt(qtyInput.value, 10) || 1) - 1);
});
document.getElementById('qty-plus').addEventListener('click', () => {
  qtyInput.value = Math.min(${SHOP.maxQtyPerLine}, (parseInt(qtyInput.value, 10) || 1) + 1);
});

addButton.addEventListener('click', () => {
  const { sizeId, colorId } = currentSelection();
  if (!sizeId || !colorId) {
    formMessage.hidden = false;
    formMessage.textContent = 'Pick a size and color';
    return;
  }
  formMessage.hidden = true;
  const qty = parseInt(qtyInput.value, 10) || 1;
  window.TGCart.add(product.id, sizeId, colorId, qty);
  window.TGCart.open();
});

const params = new URLSearchParams(window.location.search);
const sizeParam = params.get('size');
const colorParam = params.get('color');
if (sizeParam) {
  const sizeRadio = findRadio('size', sizeParam);
  if (sizeRadio) sizeRadio.checked = true;
}
if (colorParam) {
  const colorRadio = findRadio('color', colorParam);
  if (colorRadio && !colorRadio.disabled) {
    colorRadio.checked = true;
    applyColor(colorParam);
  }
}
updateAddButtonState();
</script>`;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.summary,
    image: `${SHOP.siteUrl}${defaultColor.image}`,
    offers: product.colors
      .filter((color) => color.available)
      .map((color) => ({
        '@type': 'Offer',
        price: (unitPriceCents(product, color.id) / 100).toFixed(2),
        priceCurrency: SHOP.currency.toUpperCase(),
        availability:
          SHOP.status === 'preorder' ? 'https://schema.org/PreOrder' : 'https://schema.org/InStock',
      })),
  };

  return {
    path: `/products/${product.slug}`,
    outFile: `products/${product.slug}/index.html`,
    title: `${product.name}, silicone grip donuts`,
    description: product.summary,
    main,
    bodyScript,
    jsonLd,
  };
}

function cartPage() {
  const main = `
<section class="cart-page">
  <div class="wrap">
    <h1>Your cart</h1>
    <p class="cart-canceled-note muted" data-canceled hidden>Checkout canceled. Your cart is still here.</p>
    <div data-cart-page>
      <noscript>
        <p>Turn on JavaScript to use the cart, or message us on <a href="${escapeHtml(SHOP.instagram)}">Instagram</a>.</p>
      </noscript>
    </div>
  </div>
</section>`;

  return {
    path: '/cart',
    outFile: 'cart/index.html',
    title: 'Your cart',
    description: 'Review your Tommy Grips order before checkout.',
    main,
  };
}

function shippingPage() {
  const facts = [
    'Free shipping on every order.',
    'We ship to US addresses.',
    'The current order confirmation says orders ship within 2 weeks.',
  ];
  const factList = facts.map((fact) => `<li>${escapeHtml(fact)}</li>`).join('\n');

  const main = `
<section class="page-simple">
  <div class="wrap">
    <h1>Shipping</h1>
    <ul class="fact-list">
      ${factList}
    </ul>
    <div class="ph">
      <p>Full shipping policy coming soon: carrier, processing time, tracking, and lost-package help.</p>
    </div>
  </div>
</section>`;

  return {
    path: '/shipping',
    outFile: 'shipping/index.html',
    title: 'Shipping',
    description: 'Shipping details for Tommy Grips orders.',
    main,
  };
}

function returnsPage() {
  const main = `
<section class="page-simple">
  <div class="wrap">
    <h1>Returns and exchanges</h1>
    <div class="ph">
      <p>Returns and exchanges policy coming soon.</p>
    </div>
    <p>Questions about an order? Message us on <a href="${escapeHtml(SHOP.instagram)}">Instagram</a>.</p>
  </div>
</section>`;

  return {
    path: '/returns',
    outFile: 'returns/index.html',
    title: 'Returns and exchanges',
    description: 'Returns and exchanges information for Tommy Grips orders.',
    main,
  };
}

function contactPage() {
  const emailLine = SHOP.contactEmail
    ? `<p><a href="mailto:${escapeHtml(SHOP.contactEmail)}">${escapeHtml(SHOP.contactEmail)}</a></p>`
    : '';

  const main = `
<section class="page-simple">
  <div class="wrap">
    <h1>Contact</h1>
    <p><a class="ig-link" href="${escapeHtml(SHOP.instagram)}">Message @tommy.grips on Instagram</a></p>
    ${emailLine}
  </div>
</section>`;

  return {
    path: '/contact',
    outFile: 'contact/index.html',
    title: 'Contact',
    description: 'Contact Tommy Grips on Instagram.',
    main,
  };
}

function successPage() {
  const shipLine = SHOP.shipNote ? `<p>${escapeHtml(SHOP.shipNote)}.</p>` : '';

  const main = `
<section class="page-simple">
  <div class="wrap">
    <h1>Order confirmed</h1>
    <p>Welcome to the gang.</p>
    ${shipLine}
    <p>Check your email for a receipt.</p>
    <div class="hero-actions">
      <a class="btn btn-primary" href="${escapeHtml(SHOP.instagram)}">Follow @tommy.grips</a>
      <a class="btn-text" href="/shop">Back to shop</a>
    </div>
    <p class="muted order-ref" id="order-ref" hidden></p>
  </div>
</section>`;

  const bodyScript = `<script type="module">
const params = new URLSearchParams(window.location.search);
const sessionId = params.get('session_id');
if (sessionId) {
  if (window.TGCart) window.TGCart.clear();
  const ref = document.getElementById('order-ref');
  if (ref) {
    ref.hidden = false;
    ref.textContent = 'Order reference: ' + sessionId;
  }
}
</script>`;

  return {
    path: '/success',
    outFile: 'success.html',
    flat: true,
    noindex: true,
    title: 'Order received',
    description: 'Your Tommy Grips order is confirmed.',
    main,
    bodyScript,
  };
}

function notFoundPage() {
  const main = `
<section class="page-simple">
  <div class="wrap">
    <h1>Page not found</h1>
    <div class="hero-actions">
      <a class="btn btn-primary" href="/shop">Shop</a>
      <a class="btn-text" href="/">Home</a>
    </div>
  </div>
</section>`;

  return {
    path: '/404',
    outFile: '404.html',
    flat: true,
    noindex: true,
    title: 'Page not found',
    description: 'This page does not exist.',
    main,
  };
}

const pages = [
  homePage(),
  shopPage(),
  ...PRODUCTS.map(productPage),
  cartPage(),
  shippingPage(),
  returnsPage(),
  contactPage(),
];
const noIndexPages = [successPage(), notFoundPage()];

async function writePage(page) {
  const html = layout(page);
  const outFile = page.flat
    ? path.join(PUBLIC_DIR, page.outFile)
    : path.join(page.outFile === 'index.html' ? PUBLIC_DIR : path.join(PUBLIC_DIR, page.path), 'index.html');
  await mkdir(path.dirname(outFile), { recursive: true });
  await writeFile(outFile, html, 'utf8');
  return outFile;
}

async function writeManifest() {
  const manifest = {
    name: SHOP.name,
    short_name: 'Tommy Grips',
    start_url: '/',
    display: 'standalone',
    background_color: '#07080c',
    theme_color: '#07080c',
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
  };
  const outFile = path.join(PUBLIC_DIR, 'site.webmanifest');
  await writeFile(outFile, JSON.stringify(manifest, null, 2), 'utf8');
  return outFile;
}

async function writeSitemap(pageList) {
  const urls = pageList
    .map((page) => `  <url><loc>${SHOP.siteUrl}${page.path}</loc></url>`)
    .join('\n');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`;
  const outFile = path.join(PUBLIC_DIR, 'sitemap.xml');
  await writeFile(outFile, xml, 'utf8');
  return outFile;
}

async function build() {
  const written = [];
  for (const page of [...pages, ...noIndexPages]) {
    written.push(await writePage(page));
  }
  written.push(await writeManifest());
  written.push(await writeSitemap(pages));
  for (const file of written) {
    console.log(`wrote ${path.relative(ROOT, file)}`);
  }
}

build().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
