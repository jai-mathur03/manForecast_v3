const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');

dotenv.config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Connect to MongoDB
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/manpower-forecast', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
.then(() => {
  console.log('Connected to MongoDB');
  // Start cron jobs after DB connection
  try {
    const { startCronJobs } = require('./utils/cronJobs');
    startCronJobs();
  } catch (error) {
    console.log('Cron jobs not started:', error.message);
  }
})
.catch((error) => console.error('MongoDB connection error:', error));

// Basic route for testing
app.get('/', (req, res) => {
  res.json({ message: 'Manpower Forecast API is running!' });
});

// Routes
try {
  app.use('/api/auth', require('./routes/auth'));
  app.use('/api/users', require('./routes/users'));
  app.use('/api/departments', require('./routes/departments'));
  app.use('/api/forecasts', require('./routes/forecasts'));
  app.use('/api/reports', require('./routes/reports'));
} catch (error) {
  console.error('Error loading routes:', error.message);
}

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ message: 'Something went wrong!' });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
