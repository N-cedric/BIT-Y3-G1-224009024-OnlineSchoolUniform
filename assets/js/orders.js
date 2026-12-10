document.addEventListener('DOMContentLoaded', () => {
  const tableContainer = document.querySelector('#order-table');
  const recentOrders = document.querySelector('#dashboard-recent-orders');
  const orderCount = document.querySelector('#order-count');
  const pendingCount = document.querySelector('#pending-count');
  const processingCount = document.querySelector('#processing-count');
  const completedCount = document.querySelector('#completed-count');
  const activeOrderCount = document.querySelector('#active-order-count');

  fetch('../../backend/orders/get-orders.php?_=' + Date.now(), { cache: 'no-store' })
    .then(response => response.json())
    .then(data => {
      if (!data.success) throw new Error(data.message || 'Unable to load orders.');
      const orders = data.orders;
      const pending = orders.filter(order => order.status === 'Pending').length;
      const processing = orders.filter(order => order.status === 'Processing').length;
      const completed = orders.filter(order => order.status === 'Completed').length;

      if (orderCount) orderCount.textContent = orders.length;
      if (pendingCount) pendingCount.textContent = pending;
      if (processingCount) processingCount.textContent = processing;
      if (completedCount) completedCount.textContent = completed;
      if (activeOrderCount) activeOrderCount.textContent = pending + processing;
      if (tableContainer) renderOrderTable(tableContainer, orders);
      if (recentOrders) renderRecentOrders(recentOrders, orders.slice(0, 2));
    })
    .catch(error => {
      const message = `<p class="parent-load-error">${escapeText(error.message)}</p>`;
      if (tableContainer) tableContainer.innerHTML = message;
      if (recentOrders) recentOrders.innerHTML = message;
      [orderCount, pendingCount, processingCount, completedCount, activeOrderCount]
        .filter(Boolean)
        .forEach(element => { element.textContent = 'Unavailable'; });
    });

  const productCount = document.querySelector('#product-count');
  if (productCount) {
    fetch('../../backend/products/get-products.php?_=' + Date.now(), { cache: 'no-store' })
      .then(response => response.json())
      .then(data => {
        if (!data.success) throw new Error(data.message || 'Unable to load products.');
        productCount.textContent = data.products.length;
      })
      .catch(() => { productCount.textContent = 'Unavailable'; });
  }
});

function renderOrderTable(container, orders) {
  if (!orders.length) {
    container.innerHTML = `
      <div class="parent-orders-empty">
        <span class="parent-orders-empty-icon"><img src="../../assets/images/icons/orders.svg" alt=""></span>
        <h3>No orders yet</h3>
        <p>Your orders will appear here after you choose a uniform.</p>
        <a class="button button-primary" href="uniforms.html">Browse uniforms</a>
      </div>`;
    return;
  }

  container.innerHTML = `
    <table>
      <thead><tr><th>Order</th><th>Product</th><th>Quantity</th><th>Total</th><th>Placed</th><th>Status</th></tr></thead>
      <tbody>${orders.map(order => `
        <tr>
          <td><strong class="parent-order-number">#${order.order_id}</strong></td>
          <td><div class="parent-ordered-product">
            ${order.image ? `<img class="parent-ordered-image" src="../../${escapeText(order.image)}" alt="${escapeText(order.product_name)}">` : ''}
            <div><strong>${escapeText(order.product_name)}</strong><span>Size: ${escapeText(order.size)}</span></div>
          </div></td>
          <td>${order.quantity}</td>
          <td class="parent-order-total">RWF ${Number(order.total).toLocaleString('en-US', { maximumFractionDigits: 2 })}</td>
          <td>${formatOrderDate(order.created_at)}</td>
          <td><span class="parent-order-status ${getStatusClass(order.status)}">${escapeText(order.status)}</span></td>
        </tr>`).join('')}
      </tbody>
    </table>`;
}

function renderRecentOrders(container, orders) {
  if (!orders.length) {
    container.innerHTML = `
      <div class="parent-recent-empty">
        <p>You have not placed an order yet.</p>
        <a href="uniforms.html">Explore the catalogue</a>
      </div>`;
    return;
  }

  container.innerHTML = `<div class="parent-recent-list">${orders.map(order => `
    <article class="parent-recent-order">
      <div class="parent-recent-order-main">
        ${order.image ? `<img class="parent-recent-order-image" src="../../${escapeText(order.image)}" alt="${escapeText(order.product_name)}">` : ''}
        <div><strong>${escapeText(order.product_name)}</strong>
          <span>#${order.order_id} &middot; ${escapeText(order.size)} &middot; ${formatOrderDate(order.created_at)}</span>
        </div>
      </div>
      <div class="parent-recent-order-meta">
        <span class="parent-order-status ${getStatusClass(order.status)}">${escapeText(order.status)}</span>
        <strong>RWF ${Number(order.total).toLocaleString('en-US', { maximumFractionDigits: 2 })}</strong>
      </div>
    </article>`).join('')}</div>`;
}

function getStatusClass(status) {
  return `parent-order-status-${String(status).toLowerCase().replace(/[^a-z-]/g, '')}`;
}

function formatOrderDate(value) {
  const dateText = String(value || '').split(' ')[0];
  if (!dateText) return 'Date unavailable';

  const date = new Date(`${dateText}T00:00:00`);
  return Number.isNaN(date.getTime())
    ? escapeText(dateText)
    : date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

function escapeText(value) {
  const element = document.createElement('div');
  element.textContent = String(value);
  return element.innerHTML;
}
