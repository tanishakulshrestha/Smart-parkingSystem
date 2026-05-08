const express = require('express');
const path = require('path');
const { initDb } = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, '..', 'public')));

// Bootstrap: initialize DB, then mount routes and start server
initDb().then((db) => {

  // Inject db into routes via app.locals
  app.locals.db = db;

  // API Routes
  const slotsRouter = require('./routes/slots');
  const bookingsRouter = require('./routes/bookings');
  app.use('/api/slots', slotsRouter);
  app.use('/api/bookings', bookingsRouter);

  // Serve HTML pages
  app.get('/', (req, res) =>
    res.sendFile(path.join(__dirname, '..', 'public', 'index.html'))
  );
  app.get('/booking', (req, res) =>
    res.sendFile(path.join(__dirname, '..', 'public', 'booking.html'))
  );
  app.get('/admin', (req, res) =>
    res.sendFile(path.join(__dirname, '..', 'public', 'admin.html'))
  );

  // 404 handler
  app.use((req, res) => {
    res.status(404).json({ success: false, error: 'Route not found' });
  });

  // Global error handler
  app.use((err, req, res, next) => {
    console.error(err);
    res.status(500).json({ success: false, error: 'Internal server error' });
  });

  app.listen(PORT, () => {
    console.log('');
    console.log('🚗  Smart Parking System is running!');
    console.log(`🌐  Open:  http://localhost:${PORT}`);
    console.log(`🔧  Admin: http://localhost:${PORT}/admin`);
    console.log('');
  });

}).catch((err) => {
  console.error('❌ Failed to initialize database:', err);
  process.exit(1);
});
