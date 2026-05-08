/**
 * =============================================
 *   UTILS - LOGGER
 * =============================================
 * Logging sederhana dengan level dan timestamp.
 */

const pino = require('pino');

const logger = pino({
  transport: {
    target: 'pino-pretty',
    options: {
      colorize: true,
      translateTime: 'SYS:dd-mm-yyyy HH:MM:ss',
      ignore: 'pid,hostname',
    },
  },
  level: process.env.LOG_LEVEL || 'info',
});

/**
 * Logger khusus untuk bot (dibungkus pino)
 */
const botLogger = {
  info: (msg, ...args) => logger.info(msg, ...args),
  warn: (msg, ...args) => logger.warn(msg, ...args),
  error: (msg, ...args) => logger.error(msg, ...args),
  debug: (msg, ...args) => logger.debug(msg, ...args),
  success: (msg, ...args) => logger.info({ type: 'success' }, `✅ ${msg}`, ...args),
  command: (sender, cmd, group) => {
    logger.info(`📨 [${group || 'PM'}] ${sender} → ${cmd}`);
  },
};

module.exports = { logger, botLogger };
