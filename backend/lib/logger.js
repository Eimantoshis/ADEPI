import winston from 'winston';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const levels = {
  error: 0,
  warn: 1,
  info: 2,
  http: 3,
  debug: 4,
};

const colors = {
  error: 'red',
  warn: 'yellow',
  info: 'green',
  http: 'magenta',
  debug: 'white',
};

winston.addColors(colors);

// Custom format to ensure consistent field order
const customJsonFormat = winston.format((info) => {
  const { timestamp, level, message, ...meta } = info;
  return {
    level,
    message,
    timestamp,
    ...meta
  };
})();

const format = winston.format.combine(
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.errors({ stack: true }),
  winston.format.splat(),
  customJsonFormat,
  winston.format.json()
);

// Define which transports (where to write logs)
const transports = [
  // Write all logs with level 'error' to error.log
  new winston.transports.File({
    filename: path.join(__dirname, '../logs/error.log'),
    level: 'error',
    maxsize: 5242880, // 5MB
    maxFiles: 5,
  }),
  
  // Write all logs with level 'warn' and below to combined.log
  new winston.transports.File({
    filename: path.join(__dirname, '../logs/combined.log'),
    maxsize: 5242880, // 5MB
    maxFiles: 5,
  }),
];

// If we're not in production, log to console with colors
if (process.env.NODE_ENV !== 'production') {
  transports.push(
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize({ all: true }),
        winston.format.printf(
          (info) => `${info.timestamp} ${info.level}: ${info.message}${info.stack ? '\n' + info.stack : ''}`
        )
      ),
    })
  );
}

const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'debug',
  levels,
  format,
  transports,
});

const sanitizeEmail = (email) => {
  if (!email || typeof email !== 'string') return email;

  const atIndex = email.indexOf('@');
  if (atIndex === -1) return email; // Not a valid email

  const local = email.slice(0, atIndex);
  const domain = email.slice(atIndex + 1);

  if (local.length <= 4) {
    return (
      local.charAt(0) +
      '*'.repeat(Math.max(local.length - 1, 1)) +
      '@' +
      domain
    );
  }

  return (
    local.slice(0, local.length - 4) +
    '****' +
    '@' +
    domain
  );
};

// Helper to sanitize sensitive data in metadata
const sanitizeMetadata = (meta) => {
  if (!meta || typeof meta !== 'object') return meta;
  
  const sanitized = { ...meta };
  
  // Sanitize ALL email-related fields
  if (sanitized.email) {
    sanitized.email = sanitizeEmail(sanitized.email);
  }
  if (sanitized.userEmail) {
    sanitized.userEmail = sanitizeEmail(sanitized.userEmail);
  }
  if (sanitized.targetEmail) {
    sanitized.targetEmail = sanitizeEmail(sanitized.targetEmail);
  }
  if (sanitized.deletedUserEmail) {
    sanitized.deletedUserEmail = sanitizeEmail(sanitized.deletedUserEmail);
  }
  
  // Remove sensitive fields completely
  delete sanitized.password;
  delete sanitized.token;
  delete sanitized.jwt;
  
  return sanitized;
};

export const logInfo = (message, meta = {}) => {
  logger.info(message, sanitizeMetadata(meta));
};

export const logWarn = (message, meta = {}) => {
  logger.warn(message, sanitizeMetadata(meta));
};

export const logError = (message, error = null, meta = {}) => {
  const sanitized = sanitizeMetadata(meta);
  
  if (error instanceof Error) {
    logger.error(message, { ...sanitized, error: error.message, stack: error.stack });
  } else {
    logger.error(message, sanitized);
  }
};

export const logHttp = (message, meta = {}) => {
  logger.http(message, sanitizeMetadata(meta));
};

export const logDebug = (message, meta = {}) => {
  logger.debug(message, sanitizeMetadata(meta));
};

export default logger;