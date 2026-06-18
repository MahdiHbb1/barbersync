import { isProduction } from "../lib/config.js";

// Apply baseline response security headers. CSP remains disabled because the UI uses CDN and inline scripts.
const securityHeaders = (req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "SAMEORIGIN");
  res.setHeader("Referrer-Policy", "same-origin");
  res.setHeader("X-DNS-Prefetch-Control", "off");
  res.setHeader("X-Permitted-Cross-Domain-Policies", "none");
  res.setHeader(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=(), payment=()",
  );
  if (isProduction) {
    res.setHeader(
      "Strict-Transport-Security",
      "max-age=15552000; includeSubDomains",
    );
  }
  next();
};

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

const getHost = (req) => req.headers["x-forwarded-host"] || req.headers.host;

const hostFromUrl = (value) => {
  try {
    return new URL(value).host;
  } catch {
    return null;
  }
};

// Require same-origin mutation requests when authentication relies on cookies.
const sameOriginRequired = (req, res, next) => {
  if (SAFE_METHODS.has(req.method)) {
    return next();
  }

  // Authentication endpoints are excluded from the origin check.
  if (req.path.startsWith("/api/auth/")) {
    return next();
  }

  const authHeader = req.headers.authorization || "";
  if (authHeader.startsWith("Bearer ")) {
    return next();
  }

  const host = getHost(req);
  const origin = req.headers.origin;
  const referer = req.headers.referer || req.headers.referrer;
  const sourceHost = origin
    ? hostFromUrl(origin)
    : referer
      ? hostFromUrl(referer)
      : null;

  if (sourceHost && host && sourceHost === host) {
    return next();
  }

  return res
    .status(403)
    .json({ ok: false, message: "Permintaan ditolak (origin tidak valid)" });
};

const requestLogger = (req, res, next) => {
  const start = process.hrtime.bigint();
  res.on("finish", () => {
    const ms = Number(process.hrtime.bigint() - start) / 1e6;
    console.log(
      `${new Date().toISOString()} ${req.method} ${req.originalUrl} ${res.statusCode} ${ms.toFixed(1)}ms`,
    );
  });
  next();
};

export { securityHeaders, sameOriginRequired, requestLogger };
