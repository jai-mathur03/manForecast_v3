const express = require('express');
const { 
  getConsolidatedReport,
  getDepartmentReport,
  exportReport 
} = require('../controllers/reportController');
const { auth, authorize } = require('../middleware/auth');

const router = express.Router();

// Get consolidated report (Finance and Admin only)
router.get('/consolidated', auth, authorize('finance', 'admin'), getConsolidatedReport);

// Get department-specific report
router.get('/department/:id', auth, getDepartmentReport);

// Export report to CSV/Excel (Finance and Admin only)
router.get('/export', auth, authorize('finance', 'admin'), exportReport);

module.exports = router;

