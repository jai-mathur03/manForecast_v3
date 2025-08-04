const express = require('express');
const { 
  createForecast, 
  getForecasts, 
  getForecastById, 
  updateForecast, 
  deleteForecast 
} = require('../controllers/forecastController');
const { auth, authorize } = require('../middleware/auth');

const router = express.Router();

router.post('/', auth, authorize('hod', 'admin'), createForecast);
router.get('/', auth, getForecasts);
router.get('/:id', auth, getForecastById);
router.put('/:id', auth, updateForecast);
router.delete('/:id', auth, authorize('hod', 'admin'), deleteForecast);

module.exports = router;
