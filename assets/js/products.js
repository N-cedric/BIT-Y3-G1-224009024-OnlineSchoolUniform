document.addEventListener('DOMContentLoaded', () => {
  fetch('../../backend/config/csrf.php', { cache: 'no-store' })
    .then(response => response.json())
    .then(data => { window.csrfToken = data.csrf_token || ''; })
    .catch(() => { window.csrfToken = ''; });

  const grid = document.querySelector('#uniform-grid');
  if (!grid) return;

  const liveSearch = document.querySelector('#uniform-live-search');
  const liveResults = document.querySelector('#uniform-live-results');
  let liveSearchTimer;
  if (liveSearch && liveResults) {
    liveSearch.addEventListener('input', () => {
      clearTimeout(liveSearchTimer);
      liveSearchTimer = setTimeout(() => {
        const query = liveSearch.value.trim();
        if (!query) {
          liveResults.innerHTML = '';
          grid.hidden = false;
          return;
        }
        grid.hidden = true;
        fetch('../../backend/products/search-products.php?q=' + encodeURIComponent(query), { cache: 'no-store' })
          .then(response => response.json())
          .then(data => {
            if (!data.success) throw new Error(data.message || 'Unable to search uniforms.');
            liveResults.innerHTML = data.products.length
              ? `<table><thead><tr><th>Uniform</th><th>Size</th><th>Price</th><th>Stock</th></tr></thead><tbody>${data.products.map(product => `
                  <tr><td>${escapeText(product.name)}</td><td>${escapeText(product.size)}</td>
                  <td>RWF ${Number(product.price).toLocaleString('en-US')}</td><td>${product.stock}</td></tr>`).join('')}</tbody></table>`
              : '<p>No uniforms match your search.</p>';
          })
          .catch(error => { liveResults.innerHTML = `<p>${escapeText(error.message)}</p>`; });
      }, 250);
    });
  }

  fetch('../../backend/products/get-products.php?_=' + Date.now(), { cache: 'no-store' })
    .then(response => response.json())
    .then(data => {
      if (!data.success) throw new Error(data.message || 'Unable to load uniforms.');
      if (!data.products.length) {
        grid.innerHTML = `
          <div class="parent-catalogue-empty">
            <span class="parent-catalogue-empty-icon"><img src="../../assets/images/icons/shirt.svg" alt=""></span>
            <h2>No uniforms are available right now</h2>
            <p>Please check back later or view your existing orders.</p>
            <a class="button button-primary" href="my-orders.html">View my orders</a>
          </div>`;
        return;
      }

      grid.innerHTML = data.products.map(product => {
        const stock = Number(product.stock);
        const stockStatus = stock === 0
          ? '<span class="parent-stock-badge parent-stock-empty">Out of stock</span>'
          : stock <= 5
            ? `<span class="parent-stock-badge parent-stock-low">${stock} left</span>`
            : '<span class="parent-stock-badge parent-stock-available">In stock</span>';
        const image = product.image
          ? `<div class="parent-product-image"><img src="../../${escapeText(product.image)}" alt="${escapeText(product.name)}"></div>`
          : '';

        return `
          <article class="parent-product-card">
            ${image}
            <div class="parent-product-heading">
              ${stockStatus}
              <h2>${escapeText(product.name)}</h2>
              <p>Size: <strong>${escapeText(product.size)}</strong></p>
            </div>
            <div class="parent-product-footer">
              <span class="parent-product-price">RWF ${Number(product.price).toLocaleString('en-US', { maximumFractionDigits: 2 })}</span>
              <div class="parent-product-order">
                <label for="quantity-${product.product_id}">Quantity</label>
                <input id="quantity-${product.product_id}" type="number" min="1" max="${stock}" value="1" required ${stock < 1 ? 'disabled' : ''}>
                <button class="button button-primary" type="button" data-order="${product.product_id}" ${stock < 1 ? 'disabled' : ''}>Place order</button>
              </div>
            </div>
          </article>`;
      }).join('');

      grid.querySelectorAll('[data-order]').forEach(button => {
        button.addEventListener('click', () => {
          const quantityInput = document.querySelector(`#quantity-${button.dataset.order}`);
          if (!quantityInput.reportValidity()) return;

          button.disabled = true;
          button.textContent = 'Placing order...';
          fetch('../../backend/orders/create-order.php', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'X-CSRF-Token': window.csrfToken || ''
            },
            body: JSON.stringify({
              product_id: button.dataset.order,
              quantity: quantityInput.value
            })
          })
            .then(async response => {
              const result = await response.json();
              if (!response.ok || !result.success) {
                throw new Error(result.message || 'Unable to place the order.');
              }
              alert(result.message);
              window.location.href = 'my-orders.html';
            })
            .catch(error => {
              alert(error.message || 'Unable to place the order.');
              button.disabled = false;
              button.textContent = 'Place order';
            });
        });
      });
    })
    .catch(error => {
      grid.innerHTML = `<p class="parent-load-error">${escapeText(error.message)}</p>`;
    });
});

function escapeText(value) {
  const element = document.createElement('div');
  element.textContent = String(value);
  return element.innerHTML;
}
