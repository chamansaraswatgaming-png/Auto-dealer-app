const express = require('express');
const pool = require('../db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

router.get('/', async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT
         (SELECT COUNT(*)::int FROM vehicles WHERE user_id=$1) AS total_vehicles,
         (SELECT COUNT(*)::int FROM bookings WHERE user_id=$1) AS total_bookings,
         (SELECT COUNT(*)::int FROM bookings WHERE user_id=$1 AND status='pending') AS pending_bookings,
         (SELECT COUNT(*)::int FROM bookings WHERE user_id=$1 AND status='completed') AS completed_bookings,
         (SELECT COUNT(*)::int FROM service_history WHERE user_id=$1) AS service_records`,
      [req.user.id]
    );
    return res.json({ summary: result.rows[0] });
  } catch (error) { return next(error); }
});

module.exports = router;
