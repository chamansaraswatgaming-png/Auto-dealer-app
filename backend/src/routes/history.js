const express = require('express');
const pool = require('../db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

router.get('/', async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT h.id, h.service_type, h.serviced_at, h.notes,
              v.make, v.model, v.registration_number
       FROM service_history h JOIN vehicles v ON v.id=h.vehicle_id
       WHERE h.user_id=$1 ORDER BY h.serviced_at DESC`,
      [req.user.id]
    );
    return res.json({ history: result.rows });
  } catch (error) { return next(error); }
});

module.exports = router;
