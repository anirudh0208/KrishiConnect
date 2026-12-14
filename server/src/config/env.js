function parseTrustProxy(rawValue) {
  if (rawValue === undefined || rawValue.trim() === '') {
    return undefined;
  }
  const trimmed = rawValue.trim();
  if (trimmed === 'true') return true;
  if (trimmed === 'false') return false;
  if (/^\d+$/.test(trimmed)) return Number(trimmed);
  if (['loopback', 'linklocal', 'uniquelocal'].includes(trimmed)) return trimmed;
  // Allow IP / CIDR or comma-separated subnets
  if (/^[a-fA-F0-9.:,/\s-]+$/.test(trimmed)) return trimmed;
  throw new Error(`Invalid TRUST_PROXY value: "${trimmed}"`);
}

function parseAllowedOrigins(rawValue, nodeEnv) {
  const defaultOrigins = nodeEnv === 'production' ? '' : 'http://localhost:5173';
  const raw = rawValue !== undefined ? rawValue : defaultOrigins;
  const list = raw
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  for (const origin of list) {
    if (origin === '*') {
      throw new Error('Invalid ALLOWED_ORIGINS: wildcard "*" is not allowed with credentialed requests.');
    }
    let parsed;
    try {
      parsed = new URL(origin);
    } catch {
      throw new Error(`Invalid ALLOWED_ORIGINS entry: "${origin}"`);
    }
    if (!['http:', 'https:'].includes(parsed.protocol) || parsed.origin !== origin) {
      throw new Error(`Invalid ALLOWED_ORIGINS entry (must be scheme + host[:port] without path): "${origin}"`);
    }
  }

  return list;
}

function validateEnv(env = process.env) {
  const nodeEnv = env.NODE_ENV || 'development';
  const rawPort = env.PORT !== undefined && env.PORT.trim() !== '' ? env.PORT.trim() : '5000';
  if (!/^\d+$/.test(rawPort)) {
    throw new Error(`Invalid PORT: "${rawPort}" must be an integer between 0 and 65535.`);
  }
  const port = Number(rawPort);
  if (port < 0 || port > 65535) {
    throw new Error(`Invalid PORT: "${rawPort}" must be between 0 and 65535.`);
  }

  const jwtSecret = env.JWT_SECRET;
  if (nodeEnv !== 'test') {
    if (!jwtSecret || jwtSecret.length < 32 || jwtSecret.includes('replace-with')) {
      throw new Error(
        'Invalid JWT_SECRET: JWT_SECRET must be set, at least 32 characters long, and must not contain "replace-with".'
      );
    }
  }

  if (env.STALE_HIDE_DAYS !== undefined && env.STALE_HIDE_DAYS.trim() !== '') {
    const staleDays = Number(env.STALE_HIDE_DAYS);
    if (!Number.isFinite(staleDays) || staleDays < 0) {
      throw new Error(`Invalid STALE_HIDE_DAYS: "${env.STALE_HIDE_DAYS}" must be a non-negative number.`);
    }
  }

  const rawOrigins = env.ALLOWED_ORIGINS !== undefined ? env.ALLOWED_ORIGINS : env.CORS_ORIGIN;
  const allowedOrigins = parseAllowedOrigins(rawOrigins, nodeEnv);
  const trustProxy = parseTrustProxy(env.TRUST_PROXY);

  return {
    nodeEnv,
    port,
    jwtSecret,
    allowedOrigins,
    trustProxy,
  };
}

module.exports = {
  validateEnv,
  parseAllowedOrigins,
  parseTrustProxy,
};
