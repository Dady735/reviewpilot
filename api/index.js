/**
 * Vercel serverless entry point.
 * Wraps the ReviewPilot http server as a Vercel function handler.
 */
const server = require('../server.js');

module.exports = (req, res) => {
  server.emit('request', req, res);
};
