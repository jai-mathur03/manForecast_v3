const Forecast = require('../models/Forecast');
const Department = require('../models/Department');
const { sendEmail } = require('../utils/emailService');

const createForecast = async (req, res) => {
  try {
    const { period, items } = req.body;
    
    // Check if forecast already exists for this period and department
    const existingForecast = await Forecast.findOne({
      department: req.user.role === 'hod' ? req.user.department : req.body.department,
      'period.year': period.year,
      'period.quarter': period.quarter
    });

    if (existingForecast) {
      return res.status(400).json({ 
        message: 'Forecast already exists for this period' 
      });
    }

    const forecast = new Forecast({
      department: req.user.role === 'hod' ? req.user.department : req.body.department,
      submittedBy: req.user.id,
      period,
      items,
      status: 'draft'
    });

    await forecast.save();
    await forecast.populate(['department', 'submittedBy']);

    res.status(201).json(forecast);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

const getForecasts = async (req, res) => {
  try {
    let query = {};
    
    if (req.user.role === 'hod') {
      query.department = req.user.department;
    }

    const forecasts = await Forecast.find(query)
      .populate('department')
      .populate('submittedBy', 'name email')
      .populate('reviewedBy', 'name email')
      .sort({ createdAt: -1 });

    res.json(forecasts);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

const getForecastById = async (req, res) => {
  try {
    const forecast = await Forecast.findById(req.params.id)
      .populate('department')
      .populate('submittedBy', 'name email')
      .populate('reviewedBy', 'name email')
      .populate('comments.author', 'name email');

    if (!forecast) {
      return res.status(404).json({ message: 'Forecast not found' });
    }

    // Check access permissions
    if (req.user.role === 'hod' && 
        forecast.department._id.toString() !== req.user.department.toString()) {
      return res.status(403).json({ message: 'Access denied' });
    }

    res.json(forecast);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

const updateForecast = async (req, res) => {
  try {
    const { items, status, comments } = req.body;
    
    const forecast = await Forecast.findById(req.params.id);
    if (!forecast) {
      return res.status(404).json({ message: 'Forecast not found' });
    }

    // Check permissions
    if (req.user.role === 'hod' && 
        forecast.department.toString() !== req.user.department.toString()) {
      return res.status(403).json({ message: 'Access denied' });
    }

    if (forecast.status === 'submitted' && req.user.role === 'hod') {
      return res.status(400).json({ 
        message: 'Cannot edit submitted forecast' 
      });
    }

    if (items) forecast.items = items;

    if (status) {
      forecast.status = status;
      if (status === 'submitted') {
        forecast.submittedAt = new Date();
        // Send notification to finance team
        await sendSubmissionNotification(forecast);
      }
      if (status === 'reviewed' || status === 'approved' || status === 'rejected') {
        forecast.reviewedAt = new Date();
        forecast.reviewedBy = req.user.id;
      }
    }

    if (comments) {
      forecast.comments.push({
        author: req.user.id,
        message: comments,
        timestamp: new Date()
      });
    }

    await forecast.save();
    await forecast.populate(['department', 'submittedBy', 'reviewedBy']);

    res.json(forecast);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

const deleteForecast = async (req, res) => {
  try {
    const forecast = await Forecast.findById(req.params.id);
    if (!forecast) {
      return res.status(404).json({ message: 'Forecast not found' });
    }

    if (forecast.status === 'submitted') {
      return res.status(400).json({ 
        message: 'Cannot delete submitted forecast' 
      });
    }

    await forecast.deleteOne();
    res.json({ message: 'Forecast deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

const sendSubmissionNotification = async (forecast) => {
  try {
    // This would send email to finance team
    console.log(`Forecast submitted for ${forecast.department.name}`);
  } catch (error) {
    console.error('Failed to send notification:', error);
  }
};

module.exports = {
  createForecast,
  getForecasts,
  getForecastById,
  updateForecast,
  deleteForecast
};
