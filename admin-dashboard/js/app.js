(function () {
  const sb = window.supabaseClient;
  let state = {
    profiles: [],
    foodItems: [],
    orders: [],
    activeTab: 'overview',
    orderFilter: 'all',
    menuSearch: '',
    userSearch: '',
  };

  const STATUS_COLORS = {
    placed: '#F59E0B',
    accepted: '#0F6E56',
    preparing: '#0284C7',
    ready: '#16A34A',
    delivered: '#15803D',
    cancelled: '#A32D2D',
  };

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function fmtCurrency(val) {
    return '₹' + Number(val || 0).toLocaleString('en-IN');
  }

  function fmtDate(iso) {
    if (!iso) return '—';
    return new Date(iso).toLocaleString('en-IN', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  function profileName(id) {
    const p = state.profiles.find((u) => u.id === id);
    return p ? p.shop_name || p.full_name || 'User' : 'User';
  }

  function switchTab(tabName) {
    state.activeTab = tabName;
    document.querySelectorAll('.nav-item').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tab === tabName);
    });
    document.querySelectorAll('.tab-panel').forEach((panel) => {
      panel.classList.toggle('hidden', panel.id !== 'tab-' + tabName);
    });
    renderCurrentTab();
  }

  document.querySelectorAll('.nav-item').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  document.getElementById('refresh-btn')?.addEventListener('click', () => {
    window.loadAdminDashboard();
  });

  document.getElementById('menu-search')?.addEventListener('input', (e) => {
    state.menuSearch = e.target.value.toLowerCase();
    renderMenu();
  });

  document.getElementById('user-search')?.addEventListener('input', (e) => {
    state.userSearch = e.target.value.toLowerCase();
    renderUsers();
  });

  document.getElementById('order-status-filter')?.addEventListener('change', (e) => {
    state.orderFilter = e.target.value;
    renderOrders();
  });

  window.loadAdminDashboard = async function () {
    const banner = document.getElementById('db-warning');
    try {
      const [profilesRes, foodRes, ordersRes] = await Promise.all([
        sb
          .from('profiles')
          .select('id, full_name, phone_number, is_seller, shop_name, shop_description, address, created_at')
          .order('created_at', { ascending: false }),
        sb.from('food_items').select('*').order('created_at', { ascending: false }),
        sb.from('orders').select('*').order('created_at', { ascending: false }),
      ]);

      if (profilesRes.error || foodRes.error || ordersRes.error) {
        const msg =
          profilesRes.error?.message || foodRes.error?.message || ordersRes.error?.message;
        if (banner) {
          banner.textContent =
            'Database note: ' + msg + ' (Ensure 20261129190000_food_ordering_redesign.sql is pushed.)';
          banner.classList.remove('hidden');
        }
      } else if (banner) {
        banner.classList.add('hidden');
      }

      state.profiles = profilesRes.data || [];
      state.foodItems = foodRes.data || [];
      state.orders = ordersRes.data || [];
      renderCurrentTab();
    } catch (err) {
      console.error('Admin load error:', err);
    }
  };

  function renderCurrentTab() {
    renderOverview();
    if (state.activeTab === 'sellers') renderSellers();
    if (state.activeTab === 'menu') renderMenu();
    if (state.activeTab === 'orders') renderOrders();
    if (state.activeTab === 'users') renderUsers();
  }

  function renderOverview() {
    const sellers = state.profiles.filter((p) => p.is_seller);
    const activeDishes = state.foodItems.filter((f) => f.is_available);
    const gmv = state.orders
      .filter((o) => o.status !== 'cancelled')
      .reduce((sum, o) => sum + Number(o.total_amount || 0), 0);

    document.getElementById('kpi-sellers').textContent = sellers.length;
    document.getElementById('kpi-dishes').textContent = activeDishes.length;
    document.getElementById('kpi-orders').textContent = state.orders.length;
    document.getElementById('kpi-gmv').textContent = fmtCurrency(gmv);

    const tbody = document.getElementById('overview-orders-body');
    const recent = state.orders.slice(0, 8);
    if (recent.length === 0) {
      tbody.innerHTML =
        '<tr><td colspan="5" style="text-align:center;color:var(--text-3);padding:24px;">No orders placed yet.</td></tr>';
      return;
    }
    tbody.innerHTML = recent
      .map(
        (o) => `
      <tr>
        <td><code>#${esc(o.id.slice(-6).toUpperCase())}</code></td>
        <td>${esc(profileName(o.buyer_id))}</td>
        <td>${esc(profileName(o.seller_id))}</td>
        <td><span class="badge" style="background:${STATUS_COLORS[o.status] || '#666'}20;color:${STATUS_COLORS[o.status] || '#666'};">${esc(o.status)}</span></td>
        <td><strong>${fmtCurrency(o.total_amount)}</strong></td>
      </tr>`
      )
      .join('');
  }

  function renderSellers() {
    const tbody = document.getElementById('sellers-body');
    const sellers = state.profiles.filter((p) => p.is_seller);
    if (sellers.length === 0) {
      tbody.innerHTML =
        '<tr><td colspan="5" style="text-align:center;color:var(--text-3);padding:24px;">No active sellers yet.</td></tr>';
      return;
    }
    tbody.innerHTML = sellers
      .map((s) => {
        const dishCount = state.foodItems.filter((f) => f.seller_id === s.id).length;
        return `
        <tr>
          <td><strong>${esc(s.shop_name || 'Unnamed Kitchen')}</strong></td>
          <td>${esc(s.full_name || '—')}</td>
          <td>${esc(s.phone_number || '—')}</td>
          <td>${dishCount} dishes</td>
          <td>
            <button class="btn btn-sm btn-outline" onclick="window.toggleSeller('${s.id}', false)">Disable Seller</button>
          </td>
        </tr>`;
      })
      .join('');
  }

  function renderMenu() {
    const tbody = document.getElementById('menu-body');
    const items = state.foodItems.filter(
      (f) =>
        !state.menuSearch ||
        (f.name || '').toLowerCase().includes(state.menuSearch) ||
        (f.category || '').toLowerCase().includes(state.menuSearch)
    );
    if (items.length === 0) {
      tbody.innerHTML =
        '<tr><td colspan="6" style="text-align:center;color:var(--text-3);padding:24px;">No food items found.</td></tr>';
      return;
    }
    tbody.innerHTML = items
      .map(
        (f) => `
      <tr>
        <td><strong>${esc(f.name)}</strong></td>
        <td>${esc(profileName(f.seller_id))}</td>
        <td>${esc(f.category || 'General')}</td>
        <td>${f.is_veg ? '🟢 Veg' : '🔴 Non-Veg'}</td>
        <td><strong>${fmtCurrency(f.price)}</strong></td>
        <td>
          <button class="btn btn-sm ${f.is_available ? 'btn-primary' : 'btn-outline'}" onclick="window.toggleDish('${f.id}', ${!f.is_available})">
            ${f.is_available ? 'Available' : 'Paused'}
          </button>
        </td>
      </tr>`
      )
      .join('');
  }

  function renderOrders() {
    const tbody = document.getElementById('orders-body');
    const filtered = state.orders.filter(
      (o) => state.orderFilter === 'all' || o.status === state.orderFilter
    );
    if (filtered.length === 0) {
      tbody.innerHTML =
        '<tr><td colspan="6" style="text-align:center;color:var(--text-3);padding:24px;">No orders match this filter.</td></tr>';
      return;
    }
    const statuses = ['placed', 'accepted', 'preparing', 'ready', 'delivered', 'cancelled'];
    tbody.innerHTML = filtered
      .map(
        (o) => `
      <tr>
        <td><code>#${esc(o.id.slice(-6).toUpperCase())}</code></td>
        <td>${esc(profileName(o.buyer_id))}</td>
        <td>${esc(profileName(o.seller_id))}</td>
        <td><strong>${fmtCurrency(o.total_amount)}</strong></td>
        <td>${fmtDate(o.created_at)}</td>
        <td>
          <select class="form-control" style="padding:4px 8px;font-size:12px;" onchange="window.updateOrderStatus('${o.id}', this.value)">
            ${statuses.map((st) => `<option value="${st}" ${o.status === st ? 'selected' : ''}>${st}</option>`).join('')}
          </select>
        </td>
      </tr>`
      )
      .join('');
  }

  function renderUsers() {
    const tbody = document.getElementById('users-body');
    const users = state.profiles.filter(
      (u) =>
        !state.userSearch ||
        (u.full_name || '').toLowerCase().includes(state.userSearch) ||
        (u.shop_name || '').toLowerCase().includes(state.userSearch) ||
        (u.phone_number || '').includes(state.userSearch)
    );
    if (users.length === 0) {
      tbody.innerHTML =
        '<tr><td colspan="5" style="text-align:center;color:var(--text-3);padding:24px;">No users found.</td></tr>';
      return;
    }
    tbody.innerHTML = users
      .map(
        (u) => `
      <tr>
        <td><strong>${esc(u.full_name || 'User')}</strong></td>
        <td>${esc(u.phone_number || '—')}</td>
        <td>${u.is_seller ? '<span class="badge" style="background:#E1F5EE;color:#0F6E56;">Seller</span>' : '<span class="badge" style="background:#F0EDE3;color:#6B6F6D;">Buyer</span>'}</td>
        <td>${esc(u.shop_name || '—')}</td>
        <td>
          <button class="btn btn-sm btn-outline" onclick="window.toggleSeller('${u.id}', ${!u.is_seller})">
            ${u.is_seller ? 'Set Buyer' : 'Make Seller'}
          </button>
        </td>
      </tr>`
      )
      .join('');
  }

  window.toggleSeller = async function (userId, nextVal) {
    await sb.from('profiles').update({ is_seller: nextVal }).eq('id', userId);
    await window.loadAdminDashboard();
  };

  window.toggleDish = async function (dishId, nextVal) {
    await sb.from('food_items').update({ is_available: nextVal }).eq('id', dishId);
    await window.loadAdminDashboard();
  };

  window.updateOrderStatus = async function (orderId, nextStatus) {
    await sb
      .from('orders')
      .update({ status: nextStatus, updated_at: new Date().toISOString() })
      .eq('id', orderId);
    await window.loadAdminDashboard();
  };
})();
