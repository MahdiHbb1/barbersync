import "dotenv/config";

const NODE_ENV = process.env.NODE_ENV || "development";
const isProduction = NODE_ENV === "production";

const PORT = Number(process.env.PORT) || 3000;

// Show demo account information outside production unless explicitly configured.
const demoModeEnv = (process.env.BARBERSYNC_DEMO_MODE || "").toLowerCase();
const demoMode =
  demoModeEnv === "true" ? true : demoModeEnv === "false" ? false : !isProduction;

// Authentication cookie settings.
const AUTH_COOKIE_NAME = "barbersync-token";
const AUTH_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days

const config = {
  NODE_ENV,
  isProduction,
  PORT,
  demoMode,
  AUTH_COOKIE_NAME,
  AUTH_COOKIE_MAX_AGE_SECONDS,
};

export {
  config,
  NODE_ENV,
  isProduction,
  PORT,
  demoMode,
  AUTH_COOKIE_NAME,
  AUTH_COOKIE_MAX_AGE_SECONDS,
};
