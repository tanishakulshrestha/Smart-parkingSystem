/* ============================================================
   admin.js — Admin Dashboard Logic
   ============================================================ */

const ADMIN_PASSWORD = 'admin123';

// ---- Toast Utility ----
function showToast(message, type = 'info', duration = 3500) {
  const container = document.getElementById('toast-container');
  const icons = { success: '✅', error: '❌', info: 'ℹ️' };
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `<span class="toast-icon">${icons[type] || 'ℹ️'}</span><span>${message}</span>`;
  container.appendChild(toast);
  setTimeout(() => {
    toast.classList.add('fade-out');
    setTimeout(() => toast.remove(), 350);
  }, duration);
}

// ---- Format Date ----
function formatDate(dateStr) {
  try {
    const d = new Date(dateStr.replace(' ', 'T'));
    return d.toLocaleString('en-IN', {
      day: '2-digit', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit', hour12: true,
    });
  } catch {
    return dateStr;
  }
}

// ---- Admin Login ----
function setupLogin() {
  const overlay = document.getElementById('admin-login-overlay');
  const btn = document.getElementById('admin-login-btn');
  const input = document.getElementById('admin-password-input');
  const errorEl = document.getElementById('login-error');
  const content = document.getElementById('admin-content');

  const attemptLogin = () => {
    const val = input.value.trim();
    if (val === ADMIN_PASSWORD) {
      overlay.style.display = 'none';
      content.style.display = 'block';
      loadAdminData();
      errorEl.textContent = '';
    } else {
      errorEl.textContent = '❌ Wrong password. Try again.';
      input.value = '';
      input.focus();
      input.style.borderColor = 'var(--red)';
      setTimeout(() => { input.style.borderColor = ''; }, 1500);
    }
  };

  btn.addEventListener('click', attemptLogin);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') attemptLogin();
  });

  // Focus input on load
  setTimeout(() => input.focus(), 100);
}

// ---- Free a Slot ----
async function freeSlot(bookingId, slotNumber, btn) {
  // First click: ask for confirmation by changing button state
  if (btn.dataset.confirming !== 'yes') {
    btn.dataset.confirming = 'yes';
    btn.textContent = '⚠️ Confirm?';
    btn.style.background = 'var(--red)';
    btn.style.color = '#fff';
    btn.style.borderColor = 'var(--red)';
    // Auto-reset after 4 seconds if no second click
    setTimeout(() => {
      if (btn.dataset.confirming === 'yes') {
        btn.dataset.confirming = '';
        btn.textContent = '🔓 Free Slot';
        btn.style = '';
      }
    }, 4000);
    return;
  }

  // Second click: proceed with freeing
  btn.disabled = true;
  btn.textContent = '⏳ Freeing…';
  btn.style = '';

  try {
    const res = await fetch(`/api/bookings/${bookingId}/free`, { method: 'DELETE' });
    const json = await res.json();

    if (!res.ok || !json.success) throw new Error(json.error || 'Failed to free slot');

    showToast(`Slot P${slotNumber} is now free ✅`, 'success');
    await loadAdminData(); // refresh table
  } catch (err) {
    console.error('Free slot error:', err);
    showToast(err.message || 'Could not free slot', 'error');
    btn.disabled = false;
    btn.textContent = '🔓 Free Slot';
    btn.dataset.confirming = '';
  }
}

// ---- Render Table ----
function renderTable(bookings) {
  const tbody = document.getElementById('bookings-tbody');

  if (!bookings.length) {
    tbody.innerHTML = `
      <tr>
        <td colspan="8">
          <div class="empty-state">
            <span class="empty-icon">📭</span>
            <p>No bookings yet. Head to the map to book a slot!</p>
          </div>
        </td>
      </tr>`;
    return;
  }

  tbody.innerHTML = bookings.map((b, i) => `
    <tr>
      <td style="color:var(--text-muted); font-size:0.8rem;">${i + 1}</td>
      <td><span class="slot-badge">P${b.slot_number}</span></td>
      <td style="font-weight:500;">${escapeHtml(b.user_name)}</td>
      <td>
        <code style="
          background:var(--bg-secondary);
          padding:3px 8px;
          border-radius:6px;
          font-size:0.85rem;
          color:var(--text-primary);
          letter-spacing:0.05em;
        ">${escapeHtml(b.vehicle_number)}</code>
      </td>
      <td>${b.duration_hours} hr${b.duration_hours > 1 ? 's' : ''}</td>
      <td class="fare-cell">₹${b.fare}</td>
      <td class="time-cell">${formatDate(b.booked_at)}</td>
      <td>
        ${b.slot_status === 'occupied'
          ? `<button
               class="btn btn-danger"
               data-booking-id="${b.id}"
               data-slot-number="${b.slot_number}"
               onclick="freeSlot(${b.id}, ${b.slot_number}, this)"
             >🔓 Free Slot</button>`
          : `<span style="font-size:0.8rem;color:var(--green);">✔ Already Free</span>`
        }
      </td>
    </tr>
  `).join('');
}

// ---- Escape HTML ----
function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// ---- Load Dashboard Data ----
async function loadAdminData() {
  const tbody = document.getElementById('bookings-tbody');
  tbody.innerHTML = `
    <tr>
      <td colspan="8">
        <div class="spinner-wrap">
          <div class="spinner"></div>
          <span>Loading bookings…</span>
        </div>
      </td>
    </tr>`;

  try {
    // Fetch bookings and slots in parallel
    const [bookingsRes, slotsRes] = await Promise.all([
      fetch('/api/bookings'),
      fetch('/api/slots'),
    ]);

    if (!bookingsRes.ok || !slotsRes.ok) throw new Error('Server error');

    const bookingsJson = await bookingsRes.json();
    const slotsJson = await slotsRes.json();

    if (!bookingsJson.success || !slotsJson.success) throw new Error('Failed to load data');

    const bookings = bookingsJson.data;
    const slots = slotsJson.data;
    const totalRevenue = bookingsJson.totalRevenue || 0;
    const freeSlots = slots.filter(s => s.status === 'free').length;
    const occupiedSlots = slots.filter(s => s.status === 'occupied').length;

    // Update revenue banner
    document.getElementById('total-revenue').textContent = `₹ ${totalRevenue.toFixed(0)}`;
    document.getElementById('stat-total-bookings').textContent = bookings.length;
    document.getElementById('stat-free-slots').textContent = freeSlots;
    document.getElementById('stat-occupied-slots').textContent = occupiedSlots;

    renderTable(bookings);
  } catch (err) {
    console.error('Admin load error:', err);
    tbody.innerHTML = `
      <tr>
        <td colspan="8">
          <div class="empty-state">
            <span class="empty-icon">⚠️</span>
            <p>Failed to load data. Check server connection.</p>
          </div>
        </td>
      </tr>`;
    showToast('Failed to load dashboard data', 'error');
  }
}

// ---- Init ----
document.addEventListener('DOMContentLoaded', setupLogin);
