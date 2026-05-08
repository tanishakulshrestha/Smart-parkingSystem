/* ============================================================
   booking.js — Booking Form Logic
   ============================================================ */

const RATE_PER_HOUR = 10; // ₹10 per hour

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

// ---- Parse URL Params ----
function getQueryParams() {
  const params = new URLSearchParams(window.location.search);
  return {
    slotId: params.get('slot_id'),
    slotNumber: params.get('slot_number'),
  };
}

// ---- Live Fare Calculation ----
function updateFare() {
  const duration = parseInt(document.getElementById('duration').value, 10);
  const fareDisplay = document.getElementById('fare-display');
  if (!isNaN(duration) && duration >= 1 && duration <= 24) {
    fareDisplay.textContent = `₹ ${duration * RATE_PER_HOUR}`;
    fareDisplay.style.color = 'var(--gold)';
  } else {
    fareDisplay.textContent = '₹ —';
    fareDisplay.style.color = 'var(--text-muted)';
  }
}

// ---- Form Submission ----
async function handleSubmit(e) {
  e.preventDefault();

  const { slotId } = getQueryParams();
  const userName = document.getElementById('user-name').value.trim();
  const vehicleNumber = document.getElementById('vehicle-number').value.trim();
  const duration = parseInt(document.getElementById('duration').value, 10);
  const btn = document.getElementById('submit-btn');
  const btnText = document.getElementById('btn-text');

  // Client-side validation
  if (!userName) { showToast('Please enter your name', 'error'); return; }
  if (!vehicleNumber) { showToast('Please enter your vehicle number', 'error'); return; }
  if (isNaN(duration) || duration < 1 || duration > 24) {
    showToast('Duration must be between 1 and 24 hours', 'error'); return;
  }

  // Show loading state
  btn.disabled = true;
  btnText.textContent = '⏳ Booking…';

  try {
    const res = await fetch('/api/bookings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        slot_id: parseInt(slotId, 10),
        user_name: userName,
        vehicle_number: vehicleNumber,
        duration_hours: duration,
      }),
    });

    const json = await res.json();

    if (!res.ok || !json.success) {
      throw new Error(json.error || 'Booking failed');
    }

    const booking = json.data;
    showToast(
      `🎉 Slot P${booking.slot_number} booked! Fare: ₹${booking.fare}`,
      'success',
      4000
    );

    // Redirect to map after short delay
    setTimeout(() => { window.location.href = '/'; }, 2000);
  } catch (err) {
    console.error('Booking error:', err);
    showToast(err.message || 'Failed to create booking', 'error');
    btn.disabled = false;
    btnText.textContent = '✅ Confirm Booking';
  }
}

// ---- Init ----
document.addEventListener('DOMContentLoaded', () => {
  const { slotId, slotNumber } = getQueryParams();
  const form = document.getElementById('booking-form');
  const warningBox = document.getElementById('no-slot-warning');
  const slotInfoBox = document.getElementById('slot-info-box');

  if (!slotId || !slotNumber) {
    // No slot pre-selected
    form.style.display = 'none';
    warningBox.style.display = 'block';
    return;
  }

  // Pre-fill slot display
  document.getElementById('slot-display').value = `Slot P${slotNumber}`;
  document.getElementById('slot-info-number').textContent = `P${slotNumber}`;
  slotInfoBox.style.display = 'flex';

  // Live fare update
  document.getElementById('duration').addEventListener('input', updateFare);

  // Auto-uppercase vehicle number
  document.getElementById('vehicle-number').addEventListener('input', function () {
    this.value = this.value.toUpperCase();
  });

  // Form submit
  form.addEventListener('submit', handleSubmit);

  // Focus first field
  document.getElementById('user-name').focus();
});
