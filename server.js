import express from "express";
import expressLayouts from "express-ejs-layouts";

import { PORT, demoMode } from "./src/lib/config.js";
import { demoUsers } from "./src/lib/demoCredentials.js";
import { registerAppRoutes } from "./src/routes/index.js";
import {
  securityHeaders,
  sameOriginRequired,
  requestLogger,
} from "./src/middleware/securityMiddleware.js";
import {
  notFoundHandler,
  errorHandler,
} from "./src/middleware/errorMiddleware.js";

const app = express();

app.disable("x-powered-by");
app.set("trust proxy", 1);

app.use(requestLogger);
app.use(securityHeaders);

app.use(express.json({ limit: "100kb" }));
app.use(express.urlencoded({ extended: true, limit: "100kb" }));

app.use(expressLayouts);
app.set("view engine", "ejs");
app.set("views", "src/views");

// Escape JSON before embedding it in script elements.
const safeJson = (value) =>
  JSON.stringify(value === undefined ? null : value)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");

// Expose demo account metadata without passwords.
const demoUsersPublic = demoMode
  ? demoUsers.map(({ password, ...rest }) => rest)
  : [];

app.use((req, res, next) => {
  res.locals.safeJson = safeJson;
  res.locals.demoMode = demoMode;
  res.locals.demoUsers = demoUsersPublic;
  next();
});

// Health endpoint.
app.get("/healthz", (req, res) => {
  res.json({ ok: true, status: "healthy", timestamp: new Date().toISOString() });
});

// Validate the origin of cookie-authenticated mutations.
app.use(sameOriginRequired);

registerAppRoutes(app);

app.use(notFoundHandler);
app.use(errorHandler);

const server = app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});

const shutdown = (signal) => {
  console.log(`${signal} received, shutting down gracefully...`);
  server.close(() => {
    console.log("HTTP server closed.");
    process.exit(0);
  });
  // Stop the process if connections remain open.
  setTimeout(() => process.exit(1), 10000).unref();
};

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));

export { app, server };
