import { isProduction } from "../lib/config.js";

const wantsJson = (req) =>
  req.is("json") ||
  req.xhr ||
  (req.path && req.path.startsWith("/api/")) ||
  (req.headers.accept || "").includes("application/json");

const notFoundHandler = (req, res) => {
  if (wantsJson(req)) {
    return res.status(404).json({ ok: false, message: "Not Found" });
  }
  return res.status(404).render("error", {
    layout: false,
    status: 404,
    title: "Halaman tidak ditemukan",
    message: "Halaman yang Anda cari tidak ditemukan.",
  });
};

// Express identifies error middleware by its four-argument signature.
// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  const status = Number(err.status || err.statusCode) || 500;
  // Log the complete server-side error.
  console.error(`[error] ${req.method} ${req.originalUrl}`, err);

  const message =
    status < 500
      ? err.message || "Bad Request"
      : isProduction
        ? "Terjadi kesalahan pada server."
        : err.message || "Internal Server Error";

  if (res.headersSent) {
    return next(err);
  }

  if (wantsJson(req)) {
    return res.status(status).json({ ok: false, message });
  }

  return res.status(status).render("error", {
    layout: false,
    status,
    title: status >= 500 ? "Terjadi kesalahan" : "Permintaan bermasalah",
    message,
  });
};

export { notFoundHandler, errorHandler };
