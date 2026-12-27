const express = require('express');
const mongoose = require('mongoose');

const router = express.Router();

const getHealthPayload = () => {
  const readyState = mongoose.connection.readyState;
  return {
    success: true,
    status: 'OK',
    service: 'Library Management System REST API',
    database: readyState === 1 ? 'Connected' : 'Disconnected',
    uptimeSeconds: Math.floor(process.uptime()),
    time: new Date().toISOString()
  };
};

// Support both GET and HEAD requests for external cron/uptime monitors (e.g., cron-job.org, Render)
router.get('/', (req, res) => {
  res.status(200).json(getHealthPayload());
});

router.head('/', (req, res) => {
  res.status(200).end();
});

module.exports = router;
module.exports.getHealthPayload = getHealthPayload;
