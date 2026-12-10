document.addEventListener('DOMContentLoaded', () => {
  const loginForm = document.querySelector('#login-form');
  const registerForm = document.querySelector('#register-form');
  const message = document.querySelector('#auth-message');
  let csrfToken = '';

  fetch('backend/config/csrf.php', { cache: 'no-store' })
    .then(response => response.json())
    .then(data => { csrfToken = data.csrf_token || ''; })
    .catch(() => { csrfToken = ''; });

  if (loginForm) {
    loginForm.addEventListener('submit', event => {
      event.preventDefault();
      submitForm(loginForm, 'backend/auth/login.php', data => {
        window.location.href = data.redirect;
      });
    });
  }

  if (registerForm) {
    registerForm.addEventListener('submit', event => {
      event.preventDefault();
      submitForm(registerForm, 'backend/auth/register.php', () => {
        message.textContent = 'Registration successful. Redirecting to login...';
        setTimeout(() => { window.location.href = 'login.html'; }, 800);
      });
    });
  }

  function submitForm(form, endpoint, successCallback) {
    const data = Object.fromEntries(new FormData(form).entries());
    message.textContent = 'Please wait...';
    fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-CSRF-Token': csrfToken
      },
      body: JSON.stringify(data)
    })
      .then(async response => ({
        ok: response.ok,
        data: await response.json()
      }))
      .then(result => {
        if (!result.ok) throw new Error(result.data.message);
        successCallback(result.data);
      })
      .catch(error => { message.textContent = error.message; });
  }
});