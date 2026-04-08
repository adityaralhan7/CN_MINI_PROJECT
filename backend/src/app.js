const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const monitoringRoutes = require('./routes/monitoringRoutes');

const app = express();

app.use(cors());
app.use(express.json({ limit: '1mb' }));
app.use(morgan('dev'));

app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', service: 'Smart Secure Exam Monitoring API' });
});

app.use('/', monitoringRoutes);

app.use((req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

module.exports = app;
