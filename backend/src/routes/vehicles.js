const express = require('express');
const pool = require('../db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

router.get('/', async (req, res, next) => {
  try {
    const result = await pool.query(
      'SELECT id, make, model, registration_number, manufacturing_year, created_at FROM vehicles WHERE user_id = $1 ORDER BY created_at DESC',
      [req.user.id]
    );
    return res.json({ vehicles: result.rows });
  } catch (error) { return next(error); }
});

router.post('/', async (req, res, next) => {
  try {
    const make = String(req.body.make || '').trim();
    const model = String(req.body.model || '').trim();
    const registration = String(req.body.registration_number || '').trim().toUpperCase();
    const year = req.body.manufacturing_year ? Number(req.body.manufacturing_year) : null;
    if (!make || !model || !registration) return res.status(400).json({ message: 'Make, model, and registration number are required.' });
    if (year !== null && (!Number.isInteger(year) || year < 1950 || year > 2100)) return res.status(400).json({ message: 'Enter a valid manufacturing year.' });

    const result = await pool.query(
      'INSERT INTO vehicles (user_id, make, model, registration_number, manufacturing_year) VALUES ($1, $2, $3, $4, $5) RETURNING *',
      [req.user.id, make, model, registration, year]
    );
    return res.status(201).json({ vehicle: result.rows[0] });
  } catch (error) {
    if (error.code === '23505') return res.status(409).json({ message: 'That registration number is already saved in your account.' });
    return next(error);
  }
});

router.patch('/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) return res.status(400).json({ message: 'Invalid vehicle ID.' });
    const current = await pool.query('SELECT * FROM vehicles WHERE id = $1 AND user_id = $2', [id, req.user.id]);
    if (!current.rowCount) return res.status(404).json({ message: 'Vehicle not found.' });
    const old = current.rows[0];
    const make = String(req.body.make ?? old.make).trim();
    const model = String(req.body.model ?? old.model).trim();
    const registration = String(req.body.registration_number ?? old.registration_number).trim().toUpperCase();
    const year = req.body.manufacturing_year === undefined ? old.manufacturing_year : (req.body.manufacturing_year ? Number(req.body.manufacturing_year) : null);
    if (!make || !model || !registration) return res.status(400).json({ message: 'Make, model, and registration number are required.' });
    if (year !== null && (!Number.isInteger(year) || year < 1950 || year > 2100)) return res.status(400).json({ message: 'Enter a valid manufacturing year.' });
    const result = await pool.query(
      'UPDATE vehicles SET make=$1, model=$2, registration_number=$3, manufacturing_year=$4 WHERE id=$5 AND user_id=$6 RETURNING *',
      [make, model, registration, year, id, req.user.id]
    );
    return res.json({ vehicle: result.rows[0] });
  } catch (error) {
    if (error.code === '23505') return res.status(409).json({ message: 'That registration number is already saved in your account.' });
    return next(error);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const result = await pool.query('DELETE FROM vehicles WHERE id = $1 AND user_id = $2 RETURNING id', [Number(req.params.id), req.user.id]);
    if (!result.rowCount) return res.status(404).json({ message: 'Vehicle not found.' });
    return res.json({ message: 'Vehicle deleted.' });
  } catch (error) { return next(error); }
});

module.exports = router;
