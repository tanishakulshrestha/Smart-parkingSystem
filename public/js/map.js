/* ============================================================
   map.js — Parking Grid Logic
   ============================================================ */

const POLL_INTERVAL = 10000; // auto-refresh every 10 seconds
let pollTimer = null;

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

// ---- Render Grid ----
function renderGrid(slots) {
  const grid = document.getElementById('parking-grid');
  const freeSlots = slots.filter(s => s.status === 'free').length;
  const occupiedSlots = slots.filter(s => s.status === 'occupied').length;

  document.getElementById('free-count').textContent = freeSlots;
  document.getElementById('occupied-count').textContent = occupiedSlots;

  grid.innerHTML = '';

  slots.forEach(slot => {
    const card = document.createElement('div');
    card.className = `slot-card ${slot.status}`;
    card.id = `slot-${slot.slot_number}`;
    card.setAttribute('data-slot-id', slot.id);
    card.setAttribute('data-slot-number', slot.slot_number);
    card.setAttribute('data-status', slot.status);
    card.setAttribute('role', slot.status === 'free' ? 'button' : 'presentation');
    card.setAttribute('tabindex', slot.status === 'free' ? '0' : '-1');
    card.setAttribute('aria-label',
      slot.status === 'free'
        ? `Slot ${slot.slot_number} — available. Click to book.`
        : `Slot ${slot.slot_number} — occupied`
    );

    card.innerHTML = `
      <span class="slot-icon">${slot.status === 'free' ? '🟢' : '🔴'}</span>
      <span class="slot-number">P${slot.slot_number}</span>
      <span class="slot-status-badge">${slot.status === 'free' ? 'Free' : 'Occupied'}</span>
    `;

    if (slot.status === 'free') {
      card.addEventListener('click', () => goToBooking(slot));
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') goToBooking(slot);
      });
    }

    grid.appendChild(card);
  });
}

// ---- Navigate to Booking ----
function goToBooking(slot) {
  window.location.href = `/booking?slot_id=${slot.id}&slot_number=${slot.slot_number}`;
}

// ---- Fetch Slots from API ----
async function loadSlots() {
  try {
    const res = await fetch('/api/slots');
    if (!res.ok) throw new Error(`Server error ${res.status}`);
    const json = await res.json();
    if (!json.success) throw new Error(json.error || 'Unknown error');
    renderGrid(json.data);
  } catch (err) {
    console.error('Failed to load slots:', err);
    document.getElementById('parking-grid').innerHTML = `
      <div class="empty-state" style="grid-column:1/-1;">
        <span class="empty-icon">⚠️</span>
        <p>Could not load parking data. Please refresh the page.</p>
      </div>`;
    showToast('Failed to load parking slots', 'error');
  }
}

// ---- Auto-poll ----
function startPolling() {
  loadSlots();
  pollTimer = setInterval(loadSlots, POLL_INTERVAL);
}

document.addEventListener('DOMContentLoaded', startPolling);
window.addEventListener('beforeunload', () => clearInterval(pollTimer));
