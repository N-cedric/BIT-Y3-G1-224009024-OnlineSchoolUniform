document.addEventListener('DOMContentLoaded', () => {
  const grid = document.querySelector('#product-grid');
  if (!grid) return;

  fetch('backend/products/get-products.php?_=' + Date.now(), { cache: 'no-store' })
    .then(response => response.json())
    .then(data => {
      if (!data.success) throw new Error(data.message);
      if (!data.products.length) {
        grid.innerHTML = '<p class="home-products-empty">There are no uniforms to show right now. Please check back soon.</p>';
        return;
      }

      grid.innerHTML = data.products.map(product => `
        <article class="product-card">
          ${product.image ? `<img src="${escapeHtml(product.image)}" alt="${escapeHtml(product.name)}">` : ''}
          <h3>${escapeHtml(product.name)}</h3>
          <span class="product-meta">Size: ${escapeHtml(product.size)} · Stock: ${product.stock}</span>
          <span class="product-price">${formatRwf(product.price)}</span>
          <a class="button button-primary full-width" href="login.html">Order now</a>
        </article>
      `).join('');
    })
    .catch(error => {
      grid.innerHTML = `<p class="home-products-empty">Unable to load uniforms right now. ${escapeHtml(error.message)}</p>`;
    });
});

function escapeHtml(value) {
  const element = document.createElement('div');
  element.textContent = String(value);
  return element.innerHTML;
}

function formatRwf(value) {
  const amount = Number(value);
  return `RWF ${Number.isFinite(amount) ? amount.toLocaleString('en-US', { maximumFractionDigits: 2 }) : '0'}`;
}