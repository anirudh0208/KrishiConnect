const STATE_CHANGING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

function getRequestOrigin(req) {
  const host = req.get('host');
  if (!host) return null;
  return `${req.protocol}://${host}`;
}

function createCsrfOriginMiddleware(allowedOrigins = []) {
  const allowedSet = new Set(allowedOrigins);

  return function verifyCsrfOrigin(req, res, next) {
    if (!STATE_CHANGING_METHODS.has(req.method)) {
      return next();
    }

    const fetchSite = req.get('sec-fetch-site');
    if (fetchSite && fetchSite.toLowerCase() === 'cross-site') {
      return res.status(403).json({
        error: 'Cross-site state-changing request blocked.',
        code: 'CSRF_ORIGIN_MISMATCH',
      });
    }

    const requestOrigin = getRequestOrigin(req);
    const originHeader = req.get('origin');
    if (originHeader !== undefined) {
      if (originHeader === 'null') {
        return res.status(403).json({
          error: 'Invalid request origin.',
          code: 'CSRF_ORIGIN_MISMATCH',
        });
      }
      if (!allowedSet.has(originHeader) && originHeader !== requestOrigin) {
        return res.status(403).json({
          error: 'Cross-origin state-changing request blocked.',
          code: 'CSRF_ORIGIN_MISMATCH',
        });
      }
      return next();
    }

    const refererHeader = req.get('referer');
    if (refererHeader !== undefined) {
      let refererOrigin = null;
      try {
        refererOrigin = new URL(refererHeader).origin;
      } catch {
        refererOrigin = null;
      }
      if (!refererOrigin || (!allowedSet.has(refererOrigin) && refererOrigin !== requestOrigin)) {
        return res.status(403).json({
          error: 'Cross-origin referer blocked.',
          code: 'CSRF_ORIGIN_MISMATCH',
        });
      }
    }

    return next();
  };
}

module.exports = {
  createCsrfOriginMiddleware,
};
