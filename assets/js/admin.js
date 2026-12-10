document.addEventListener('DOMContentLoaded', () => {
  fetch('../../backend/config/csrf.php', { cache: 'no-store' })
    .then(response => response.json())
    .then(data => { window.csrfToken = data.csrf_token || ''; })
    .catch(() => { window.csrfToken = ''; });

  loadDashboardStats();
  loadProducts();
  loadOrders();
  loadParents();

  const form = document.querySelector('#product-form');
  if (form) {
    form.addEventListener('submit', event => {
      event.preventDefault();
      const productId = form.elements.product_id.value;
      const submitButton = document.querySelector('#product-submit');
      submitButton.disabled = true;
      fetch(`../../backend/products/${productId ? 'update-product.php' : 'add-product.php'}`, {
        method: 'POST',
        headers: { 'X-CSRF-Token': window.csrfToken || '' },
        body: new FormData(form)
      }).then(async response => ({ ok: response.ok, data: await response.json() }))
        .then(result => {
          if (!result.ok || !result.data.success) throw new Error(result.data.message || 'Unable to save product.');
          alert(result.data.message);
          resetProductForm();
          loadProducts();
        })
        .catch(error => alert(error.message))
        .finally(() => { submitButton.disabled = false; });
    });

    document.querySelector('#product-cancel-edit').addEventListener('click', resetProductForm);
    document.querySelector('#product-image').addEventListener('change', previewProductImage);
  }
});

function loadDashboardStats() {
  const productCount = document.querySelector('#product-count');
  const orderCount = document.querySelector('#order-count');
  const parentCount = document.querySelector('#parent-count');
  if (!productCount) return;

  fetch('../../backend/products/get-products.php?_=' + Date.now(), { cache: 'no-store' })
    .then(response => response.json())
    .then(data => { productCount.textContent = data.products?.length ?? 0; });

  fetch('../../backend/orders/get-orders.php?_=' + Date.now(), { cache: 'no-store' })
    .then(response => response.ok ? response.json() : Promise.reject(new Error('Please log in as admin')))
    .then(data => { orderCount.textContent = data.orders?.length ?? 0; })
    .catch(() => { orderCount.textContent = '0'; });

  fetch('../../backend/parents/get-parents.php?_=' + Date.now(), { cache: 'no-store' })
    .then(response => response.ok ? response.json() : Promise.reject(new Error('Please log in as admin')))
    .then(data => { parentCount.textContent = data.parents?.length ?? 0; })
    .catch(() => { parentCount.textContent = '0'; });
}

function loadProducts() {
  const container = document.querySelector('#product-admin-table') ||
                    document.querySelector('#inventory-table');
  if (!container) return;
  const canEditPrices = container.id === 'product-admin-table';
  fetch('../../backend/products/get-products.php?_=' + Date.now(), { cache: 'no-store' })
    .then(response => response.json())
    .then(data => {
      if (!data.success) throw new Error(data.message || 'Unable to load products.');
      populateProductSizeOptions(data.products);
      if (!canEditPrices) {
        renderInventory(container, data.products);
        return;
      }

      container.innerHTML = `<table><thead><tr><th>ID</th><th>Image</th><th>Name</th><th>Size</th><th>Price (RWF)</th><th>Stock</th><th>Action</th></tr></thead><tbody>${data.products.map(product => `
        <tr>
          <td>${product.product_id}</td>
          <td>${product.image ? `<img src="../../${escapeAttribute(product.image)}" alt="" width="48" height="48" style="object-fit:cover">` : ''}</td>
          <td>${escapeText(product.name)}</td>
          <td>${escapeText(product.size)}</td>
          <td>RWF ${Number(product.price).toLocaleString('en-US', { maximumFractionDigits: 2 })}</td>
          <td>${product.stock}</td>
          <td><div class="product-actions"><button class="button button-primary" type="button" data-product-edit="${product.product_id}">Edit</button><button class="button button-danger remove-product-button" type="button" data-product-remove="${product.product_id}">Remove</button></div></td>
        </tr>`).join('')}</tbody></table>`;

      container.querySelectorAll('[data-product-edit]').forEach(button => {
        button.addEventListener('click', () => {
          const product = data.products.find(item => String(item.product_id) === button.dataset.productEdit);
          if (product) populateProductForm(product);
        });
      });

      container.querySelectorAll('[data-product-remove]').forEach(button => {
        button.addEventListener('click', () => {
          const product = data.products.find(item => String(item.product_id) === button.dataset.productRemove);
          if (!product || !confirm(`Remove "${product.name}" from the product list? Products with order history cannot be removed.`)) {
            return;
          }

          button.disabled = true;
          fetch('../../backend/products/delete-product.php', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'X-CSRF-Token': window.csrfToken || ''
            },
            body: JSON.stringify({ product_id: product.product_id })
          })
            .then(async response => {
              const result = await response.json();
              if (!response.ok || !result.success) throw new Error(result.message || 'Unable to remove product.');
              alert(result.message);
              loadProducts();
            })
            .catch(error => {
              button.disabled = false;
              alert(error.message);
            });
        });
      });
    })
    .catch(error => {
      container.innerHTML = `<p class="inventory-empty">${escapeText(error.message)}</p>`;
    });
}

function populateProductSizeOptions(products) {
    const options = document.querySelector('#product-size-options');
    if (!options) return;

    const sizes = new Set([
      ...Array.from(options.options, option => option.value),
      ...products.map(product => String(product.size).trim()).filter(Boolean)
    ]);
    options.replaceChildren(...Array.from(sizes, size => {
      const option = document.createElement('option');
      option.value = size;
      return option;
    }));
}

function renderInventory(container, products) {
  const productCount = document.querySelector('#inventory-product-count');
  const unitCount = document.querySelector('#inventory-unit-count');
  const lowCount = document.querySelector('#inventory-low-count');
  if (productCount) productCount.textContent = products.length;
  if (unitCount) unitCount.textContent = products.reduce((sum, product) => sum + Number(product.stock), 0);
  if (lowCount) lowCount.textContent = products.filter(product => Number(product.stock) <= 5).length;

  if (!products.length) {
    container.innerHTML = '<p class="inventory-empty">No products in inventory yet.</p>';
    return;
  }

  container.innerHTML = `<table><thead><tr><th>Product</th><th>Size</th><th>Price (RWF)</th><th>Quantity</th><th>Stock status</th></tr></thead><tbody>${products.map(product => {
    const stock = Number(product.stock);
    const status = stock === 0
      ? '<span class="stock-badge stock-out">Out of stock</span>'
      : stock <= 5
        ? '<span class="stock-badge stock-low">Low stock</span>'
        : '<span class="stock-badge stock-available">In stock</span>';
    const image = product.image ? `<img src="../../${escapeAttribute(product.image)}" alt="">` : '';
    return `<tr>
      <td><div class="inventory-product">${image}<strong>${escapeText(product.name)}</strong></div></td>
      <td>${escapeText(product.size)}</td>
      <td>RWF ${Number(product.price).toLocaleString('en-US', { maximumFractionDigits: 2 })}</td>
      <td><strong>${stock}</strong></td>
      <td>${status}</td>
    </tr>`;
  }).join('')}</tbody></table>`;
}

function populateProductForm(product) {
  const form = document.querySelector('#product-form');
  form.elements.product_id.value = product.product_id;
  form.elements.name.value = product.name;
  form.elements.size.value = product.size;
  form.elements.price.value = product.price;
  form.elements.stock.value = product.stock;
  document.querySelector('#product-submit').textContent = 'Save Changes';
  document.querySelector('#product-cancel-edit').hidden = false;

  const preview = document.querySelector('#product-image-preview');
  preview.hidden = !product.image;
  preview.innerHTML = product.image
    ? `<p>Current image</p><img src="../../${escapeAttribute(product.image)}" alt="${escapeAttribute(product.name)}" width="100">`
    : '';
  form.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function previewProductImage(event) {
  const file = event.target.files[0];
  if (!file) return;
  const preview = document.querySelector('#product-image-preview');
  preview.hidden = false;
  const image = document.createElement('img');
  image.alt = 'Selected product image preview';
  image.width = 100;
  image.src = URL.createObjectURL(file);
  image.onload = () => URL.revokeObjectURL(image.src);
  preview.replaceChildren(image);
}

function resetProductForm() {
  const form = document.querySelector('#product-form');
  form.reset();
  form.elements.product_id.value = '';
  document.querySelector('#product-submit').textContent = 'Add Product';
  document.querySelector('#product-cancel-edit').hidden = true;
  const preview = document.querySelector('#product-image-preview');
  preview.hidden = true;
  preview.replaceChildren();
}

function loadOrders() {
  const container = document.querySelector('#admin-order-table');
  if (!container) return;
  const search = document.querySelector('#order-search');
  const statusFilter = document.querySelector('#order-status-filter');
  const resultsCount = document.querySelector('#orders-results-count');
  const totals = {
    all: document.querySelector('#orders-total'),
    pending: document.querySelector('#orders-pending'),
    processing: document.querySelector('#orders-processing'),
    completed: document.querySelector('#orders-completed')
  };

  const render = orders => {
    const query = search ? search.value.trim().toLowerCase() : '';
    const status = statusFilter ? statusFilter.value : '';
    const filteredOrders = orders.filter(order =>
      (!status || order.status === status) &&
      [order.order_id, order.parent_name, order.product_name]
        .some(value => String(value).toLowerCase().includes(query))
    );

    if (resultsCount) resultsCount.textContent = `Showing ${filteredOrders.length} of ${orders.length} orders`;
    if (!filteredOrders.length) {
      container.innerHTML = '<p class="order-empty">No orders match your filters.</p>';
      return;
    }

    container.innerHTML = `<table><thead><tr><th>Order</th><th>Parent</th><th>Uniform</th><th>Qty</th><th>Total</th><th>Date</th><th>Status</th><th>Action</th></tr></thead><tbody>${filteredOrders.map(order => `
      <tr>
        <td><strong class="order-number">#${order.order_id}</strong></td>
        <td>${escapeText(order.parent_name)}</td>
        <td><div class="ordered-product"><strong>${escapeText(order.product_name)}</strong><span>${escapeText(order.size)}</span></div></td>
        <td>${order.quantity}</td>
        <td class="order-total">RWF ${Number(order.total).toLocaleString('en-US', { maximumFractionDigits: 2 })}</td>
        <td>${escapeText(String(order.created_at).split(' ')[0])}</td>
        <td><select class="order-status-select status-${escapeText(order.status.toLowerCase())}" data-status="${order.order_id}" data-current-status="${escapeAttribute(order.status)}" aria-label="Status for order ${order.order_id}">
          <option ${order.status === 'Pending' ? 'selected' : ''}>Pending</option>
          <option ${order.status === 'Processing' ? 'selected' : ''}>Processing</option>
          <option ${order.status === 'Completed' ? 'selected' : ''}>Completed</option>
          <option ${order.status === 'Cancelled' ? 'selected' : ''}>Cancelled</option>
        </select></td>
        <td><button class="button button-danger" type="button" data-order-remove="${order.order_id}">Remove</button></td>
      </tr>`).join('')}</tbody></table>`;

    container.querySelectorAll('[data-status]').forEach(select => {
      select.addEventListener('change', () => {
        const previousStatus = select.dataset.currentStatus;
        select.disabled = true;
        fetch('../../backend/orders/update-order-status.php', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-CSRF-Token': window.csrfToken || ''
          },
          body: JSON.stringify({ order_id: select.dataset.status, status: select.value })
        })
          .then(async response => {
            const result = await response.json();
            if (!response.ok || !result.success) throw new Error(result.message || 'Unable to update order status.');
            loadOrders();
          })
          .catch(error => {
            select.value = previousStatus;
            select.disabled = false;
            alert(error.message);
          });
      });
    });

    container.querySelectorAll('[data-order-remove]').forEach(button => {
      button.addEventListener('click', () => {
        const order = filteredOrders.find(item => String(item.order_id) === button.dataset.orderRemove);
        if (!order || !confirm(`Remove order #${order.order_id}? Completed order stock will be restored.`)) return;

        button.disabled = true;
        fetch('../../backend/orders/delete-order.php', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-CSRF-Token': window.csrfToken || ''
          },
          body: JSON.stringify({ order_id: order.order_id })
        })
          .then(async response => {
            const result = await response.json();
            if (!response.ok || !result.success) throw new Error(result.message || 'Unable to remove order.');
            loadOrders();
          })
          .catch(error => {
            button.disabled = false;
            alert(error.message);
          });
      });
    });
  };

  fetch('../../backend/orders/get-orders.php?_=' + Date.now(), { cache: 'no-store' })
    .then(response => response.json())
    .then(data => {
      if (!data.success) throw new Error(data.message);
      if (totals.all) totals.all.textContent = data.orders.length;
      ['Pending', 'Processing', 'Completed'].forEach(status => {
        const key = status.toLowerCase();
        if (totals[key]) totals[key].textContent = data.orders.filter(order => order.status === status).length;
      });
      render(data.orders);
      if (search) search.oninput = () => render(data.orders);
      if (statusFilter) statusFilter.onchange = () => render(data.orders);
    })
    .catch(error => {
      container.innerHTML = `<p style="padding:14px">${escapeText(error.message)}</p>`;
    });
}

function loadParents() {
  const container = document.querySelector('#parent-table');
  if (!container) return;
  const search = document.querySelector('#parent-search');
  const total = document.querySelector('#parents-total');
  const resultCount = document.querySelector('#parents-results-count');
  let parents = [];

  const render = () => {
    const query = search ? search.value.trim().toLowerCase() : '';
    const filteredParents = parents.filter(parent =>
      [parent.full_name, parent.email, parent.phone]
        .some(value => String(value).toLowerCase().includes(query))
    );

    if (resultCount) resultCount.textContent = `Showing ${filteredParents.length} of ${parents.length} parents`;
    if (!filteredParents.length) {
      container.innerHTML = '<p class="parent-empty">No parents match your search.</p>';
      return;
    }

    container.innerHTML = `<table><thead><tr><th>Parent</th><th>Contact details</th><th>Parent ID</th><th>Action</th></tr></thead><tbody>${filteredParents.map(parent => {
      const initials = parent.full_name.trim().split(/\s+/).slice(0, 2).map(part => part.charAt(0)).join('').toUpperCase();
      return `<tr>
        <td><div class="parent-identity"><span class="parent-avatar">${escapeText(initials)}</span><strong>${escapeText(parent.full_name)}</strong></div></td>
        <td><div class="parent-contact"><a href="mailto:${escapeAttribute(parent.email)}">${escapeText(parent.email)}</a><span>${escapeText(parent.phone)}</span></div></td>
        <td><span class="parent-id">#${parent.parent_id}</span></td>
        <td><button type="button" class="button button-primary" data-parent-edit="${parent.parent_id}">Edit</button>
        <button type="button" class="button button-danger" data-parent-remove="${parent.parent_id}">Remove</button></td>
      </tr>`;
    }).join('')}</tbody></table>`;

    container.querySelectorAll('[data-parent-edit]').forEach(button => {
      button.addEventListener('click', () => {
        const parent = parents.find(item => String(item.parent_id) === button.dataset.parentEdit);
        if (!parent) return;
        const fullName = prompt('Full name', parent.full_name);
        if (fullName === null) return;
        const phone = prompt('Phone', parent.phone);
        if (phone === null) return;
        const email = prompt('Email', parent.email);
        if (email === null) return;
        fetch('../../backend/parents/update-parent.php', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-CSRF-Token': window.csrfToken || ''
          },
          body: JSON.stringify({ parent_id: parent.parent_id, full_name: fullName, phone: phone, email: email })
        }).then(async response => {
          const result = await response.json();
          if (!response.ok || !result.success) throw new Error(result.message || 'Unable to update parent.');
          alert(result.message);
          loadParents();
        }).catch(error => alert(error.message));
      });
    });

    container.querySelectorAll('[data-parent-remove]').forEach(button => {
      button.addEventListener('click', () => {
        const parent = parents.find(item => String(item.parent_id) === button.dataset.parentRemove);
        if (!parent || !confirm(`Remove ${parent.full_name}? This cannot be undone.`)) return;
        fetch('../../backend/parents/delete-parent.php', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-CSRF-Token': window.csrfToken || ''
          },
          body: JSON.stringify({ parent_id: parent.parent_id })
        }).then(async response => {
          const result = await response.json();
          if (!response.ok || !result.success) throw new Error(result.message || 'Unable to remove parent.');
          alert(result.message);
          loadParents();
        }).catch(error => alert(error.message));
      });
    });
  };

  fetch('../../backend/parents/get-parents.php?_=' + Date.now(), { cache: 'no-store' })
    .then(response => response.json())
    .then(data => {
      if (!data.success) throw new Error(data.message || 'Unable to load parents.');
      parents = data.parents;
      if (total) total.textContent = parents.length;
      render();
      if (search) search.addEventListener('input', render);
    })
    .catch(error => {
      container.innerHTML = `<p class="parent-empty">${escapeText(error.message)}</p>`;
      if (resultCount) resultCount.textContent = 'Parent list unavailable';
    });
}

function escapeText(value) {
  const element = document.createElement('div');
  element.textContent = String(value);
  return element.innerHTML;
}

function escapeAttribute(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[character]);
}
