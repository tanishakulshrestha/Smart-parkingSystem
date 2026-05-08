const express = require('express');
const router = express.Router();

// GET /api/slots — all slots
router.get('/', (req, res) => {
  try {
    const db = req.app.locals.db;
    const slots = db.all('SELECT * FROM slots ORDER BY slot_number');
    res.json({ success: true, data: slots });
  } catch (err) {
    console.error('Error fetching slots:', err);
    res.status(500).json({ success: false, error: 'Failed to fetch slots' });
  }
});

// GET /api/slots/:id — single slot
router.get('/:id', (req, res) => {
  try {
    const db = req.app.locals.db;
    const slot = db.get('SELECT * FROM slots WHERE id = ?', [req.params.id]);
    if (!slot) return res.status(404).json({ success: false, error: 'Slot not found' });
    res.json({ success: true, data: slot });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Failed to fetch slot' });
  }
});

// PATCH /api/slots/:id — update slot status
router.patch('/:id', (req, res) => {
  const { status } = req.body;
  if (!status || !['free', 'occupied'].includes(status)) {
    return res.status(400).json({
      success: false,
      error: 'Invalid status. Must be "free" or "occupied"',
    });
  }
  try {
    const db = req.app.locals.db;
    const slot = db.get('SELECT * FROM slots WHERE id = ?', [req.params.id]);
    if (!slot) return res.status(404).json({ success: false, error: 'Slot not found' });

    db.run('UPDATE slots SET status = ? WHERE id = ?', [status, req.params.id]);
    const updated = db.get('SELECT * FROM slots WHERE id = ?', [req.params.id]);
    res.json({ success: true, data: updated });
  } catch (err) {
    console.error('Error updating slot:', err);
    res.status(500).json({ success: false, error: 'Failed to update slot' });
  }
});

module.exports = router;
