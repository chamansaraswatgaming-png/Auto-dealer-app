const express = require('express');
const pool = require('../db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);
const allowedStatuses = new Set(['pending', 'confirmed', 'in_progress', 'completed', 'cancelled']);

router.get('/', async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT b.id, b.vehicle_id, b.service_type, b.scheduled_date, b.notes, b.status, b.created_at,
              v.make, v.model, v.registration_number
       FROM bookings b JOIN vehicles v ON v.id = b.vehicle_id
       WHERE b.user_id = $1 ORDER BY b.scheduled_date DESC, b.created_at DESC`,
      [req.user.id]
    );
    return res.json({ bookings: result.rows });
  } catch (error) { return next(error); }
});

router.post('/', async (req, res, next) => {
  try {
    const vehicleId = Number(req.body.vehicle_id);
    const serviceType = String(req.body.service_type || '').trim();
    const scheduledDate = String(req.body.scheduled_date || '').trim();
    const notes = String(req.body.notes || '').trim();
    if (!Number.isInteger(vehicleId) || !serviceType || !scheduledDate) return res.status(400).json({ message: 'Vehicle, service type, and scheduled date are required.' });
    const vehicle = await pool.query('SELECT id FROM vehicles WHERE id=$1 AND user_id=$2', [vehicleId, req.user.id]);
    if (!vehicle.rowCount) return res.status(400).json({ message: 'Select a vehicle from your account.' });
    const result = await pool.query(
      'INSERT INTO bookings (user_id, vehicle_id, service_type, scheduled_date, notes) VALUES ($1,$2,$3,$4,$5) RETURNING *',
      [req.user.id, vehicleId, serviceType, scheduledDate, notes || null]
    );
    return res.status(201).json({ booking: result.rows[0] });
  } catch (error) {
    if (error.code === '22007' || error.code === '22008') return res.status(400).json({ message: 'Enter a valid service date.' });
    return next(error);
  }
});

router.patch('/:id', async (req, res, next) => {
  const client = await pool.connect();
  try {
    const id = Number(req.params.id);
    const status = String(req.body.status || '').trim();
    if (!Number.isInteger(id) || !allowedStatuses.has(status)) return res.status(400).json({ message: 'Choose a valid booking status.' });
    await client.query('BEGIN');
    const before = await client.query('SELECT * FROM bookings WHERE id=$1 AND user_id=$2 FOR UPDATE', [id, req.user.id]);
    if (!before.rowCount) {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'Booking not found.' });
    }
    const oldBooking = before.rows[0];
    const updated = await client.query(
      'UPDATE bookings SET status=$1, updated_at=NOW() WHERE id=$2 AND user_id=$3 RETURNING *',
      [status, id, req.user.id]
    );
    if (status === 'completed' && oldBooking.status !== 'completed') {
      await client.query(
        `INSERT INTO service_history (user_id, vehicle_id, booking_id, service_type, notes)
         VALUES ($1,$2,$3,$4,$5) ON CONFLICT (booking_id) DO NOTHING`,
        [req.user.id, oldBooking.vehicle_id, oldBooking.id, oldBooking.service_type, oldBooking.notes]
      );
    }
    await client.query('COMMIT');
    return res.json({ booking: updated.rows[0] });
  } catch (error) {
    await client.query('ROLLBACK');
    return next(error);
  } finally {
    client.release();
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const result = await pool.query('DELETE FROM bookings WHERE id=$1 AND user_id=$2 RETURNING id', [Number(req.params.id), req.user.id]);
    if (!result.rowCount) return res.status(404).json({ message: 'Booking not found.' });
    return res.json({ message: 'Booking deleted.' });
  } catch (error) { return next(error); }
});

module.exports = router;
