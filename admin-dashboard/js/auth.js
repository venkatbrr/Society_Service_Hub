(function () {
  const loginView = document.getElementById('login-view');
  const appView = document.getElementById('app-view');
  const loginForm = document.getElementById('login-form');
  const loginError = document.getElementById('login-error');
  const adminEmailEl = document.getElementById('admin-email');
  const signOutBtn = document.getElementById('sign-out-btn');

  function showError(msg) {
    loginError.textContent = msg;
    loginError.classList.remove('hidden');
  }

  function clearError() {
    loginError.textContent = '';
    loginError.classList.add('hidden');
  }

  function showApp(user) {
    loginView.classList.add('hidden');
    appView.classList.remove('hidden');
    if (adminEmailEl) {
      adminEmailEl.textContent = user?.email || user?.user_metadata?.full_name || 'Admin';
    }
    if (window.loadAdminDashboard) {
      window.loadAdminDashboard();
    }
  }

  function showLogin() {
    appView.classList.add('hidden');
    loginView.classList.remove('hidden');
  }

  window.initGoogleSignIn = function () {
    const clientId = window.WOORU_GOOGLE_WEB_CLIENT_ID;
    const container = document.getElementById('google-signin-container');
    if (!window.google?.accounts?.id || !clientId || clientId.includes('__GOOGLE_') || !container) {
      return;
    }
    window.google.accounts.id.initialize({
      client_id: clientId,
      callback: async (response) => {
        clearError();
        const { data, error } = await window.supabaseClient.auth.signInWithIdToken({
          provider: 'google',
          token: response.credential,
        });
        if (error) {
          showError(error.message);
          return;
        }
        if (data?.user) showApp(data.user);
      },
    });
    window.google.accounts.id.renderButton(container, {
      theme: 'outline',
      size: 'large',
      width: 300,
    });
  };

  if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      clearError();
      const email = document.getElementById('login-email').value.trim();
      const password = document.getElementById('login-password').value;
      const { data, error } = await window.supabaseClient.auth.signInWithPassword({
        email,
        password,
      });
      if (error) {
        showError(error.message);
        return;
      }
      if (data?.user) showApp(data.user);
    });
  }

  if (signOutBtn) {
    signOutBtn.addEventListener('click', async () => {
      await window.supabaseClient.auth.signOut();
      showLogin();
    });
  }

  (async function initSession() {
    const { data } = await window.supabaseClient.auth.getSession();
    if (data?.session?.user) {
      showApp(data.session.user);
    } else {
      showLogin();
    }
    if (window.google?.accounts?.id) {
      window.initGoogleSignIn();
    }
  })();
})();
