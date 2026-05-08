const express = require('express');
const router = express.Router();

// GET /api/bookings — all bookings with slot info + total revenue
router.get('/', (req, res) => {
  try {
    const db = req.app.locals.db;
    const bookings = db.all(`
      SELECT
        b.id,
        b.slot_id,
        s.slot_number,
        b.user_name,
        b.vehicle_number,
        b.duration_hours,
        b.fare,
        b.booked_at,
        s.status AS slot_status
      FROM bookings b
      JOIN slots s ON b.slot_id = s.id
      ORDER BY b.booked_at DESC
    `);

    const totalRevenue = bookings.reduce((sum, b) => sum + (b.fare || 0), 0);
    res.json({ success: true, data: bookings, totalRevenue });
  } catch (err) {
    console.error('Error fetching bookings:', err);
    res.status(500).json({ success: false, error: 'Failed to fetch bookings' });
  }
});

// POST /api/bookings — create new booking
router.post('/', (req, res) => {
  const { slot_id, user_name, vehicle_number, duration_hours } = req.body;

  // Validation
  if (!slot_id || !user_name || !vehicle_number || !duration_hours) {
    return res.status(400).json({ success: false, error: 'All fields are required' });
  }
  const dur = parseInt(duration_hours, 10);
  if (isNaN(dur) || dur < 1 || dur > 24) {
    return res.status(400).json({ success: false, error: 'Duration must be between 1 and 24 hours' });
  }

  try {
    const db = req.app.locals.db;

    // Check slot exists and is free
    const slot = db.get('SELECT * FROM slots WHERE id = ?', [slot_id]);
    if (!slot) return res.status(404).json({ success: false, error: 'Slot not found' });
    if (slot.status === 'occupied') {
      return res.status(409).json({ success: false, error: 'Slot is already occupied' });
    }

    const fare = dur * 10; // ₹10 per hour

    // Atomic transaction: insert booking + mark slot occupied
    const now = new Date().toLocaleString('sv-SE', { timeZone: 'Asia/Kolkata' })
      .replace('T', ' ').slice(0, 19);

    const bookingId = db.runInTx((tx) => {
      const { lastInsertRowid } = tx.run(
        `INSERT INTO bookings (slot_id, user_name, vehicle_number, duration_hours, fare, booked_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [slot_id, user_name.trim(), vehicle_number.trim().toUpperCase(), dur, fare, now]
      );
      tx.run("UPDATE slots SET status = 'occupied' WHERE id = ?", [slot_id]);
      return lastInsertRowid;
    });

    const booking = db.get(`
      SELECT b.*, s.slot_number
      FROM bookings b
      JOIN slots s ON b.slot_id = s.id
      WHERE b.id = ?
    `, [bookingId]);

    res.status(201).json({ success: true, data: booking });
  } catch (err) {
    console.error('Error creating booking:', err);
    res.status(500).json({ success: false, error: 'Failed to create booking' });
  }
});

// DELETE /api/bookings/:id/free — admin: free a slot
router.delete('/:id/free', (req, res) => {
  try {
    const db = req.app.locals.db;
    const booking = db.get('SELECT * FROM bookings WHERE id = ?', [req.params.id]);
    if (!booking) return res.status(404).json({ success: false, error: 'Booking not found' });

    db.run("UPDATE slots SET status = 'free' WHERE id = ?", [booking.slot_id]);

    res.json({ success: true, message: 'Slot freed successfully', slotId: booking.slot_id });
  } catch (err) {
    console.error('Error freeing slot:', err);
    res.status(500).json({ success: false, error: 'Failed to free slot' });
  }
});

module.exports = router;
