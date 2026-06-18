import { queryOne } from "../lib/database.js";
import { signToken } from "../lib/auth.js";
import {
  isProduction,
  AUTH_COOKIE_NAME,
  AUTH_COOKIE_MAX_AGE_SECONDS,
} from "../lib/config.js";
import { authenticateUser, registerAccount } from "../services/authService.js";
import { getPublicUser } from "../services/userService.js";

const buildCookie = (value, maxAgeSeconds) => {
  const parts = [
    `${AUTH_COOKIE_NAME}=${encodeURIComponent(value)}`,
    "HttpOnly",
    "Path=/",
    "SameSite=Lax",
    `Max-Age=${maxAgeSeconds}`,
  ];
  // Use secure cookies in production and allow HTTP during local development.
  if (isProduction) {
    parts.push("Secure");
  }
  return parts.join("; ");
};

const setAuthCookie = (res, token) => {
  res.setHeader("Set-Cookie", buildCookie(token, AUTH_COOKIE_MAX_AGE_SECONDS));
};

const clearAuthCookie = (res) => {
  res.setHeader("Set-Cookie", buildCookie("", 0));
};

export const login = (req, res) => {
  const { identifier, password } = req.body || {};
  const result = authenticateUser(identifier, password);

  if (!result.ok) {
    return res.status(401).json(result);
  }

  const token = signToken(result.user);
  setAuthCookie(res, token);

  // Return account data while keeping the token in the HttpOnly cookie.
  return res.json({ ok: true, user: result.user });
};

export const register = (req, res) => {
  const result = registerAccount(req.body);
  if (!result.ok) {
    return res.status(400).json(result);
  }

  const token = signToken(result.user);
  setAuthCookie(res, token);

  return res.status(201).json({ ok: true, user: result.user });
};

export const me = (req, res) => {
  const user = queryOne(`SELECT * FROM users WHERE userId = ? LIMIT 1`, [
    req.auth.userId,
  ]);
  res.json({ ok: true, auth: user ? getPublicUser(user) : req.auth });
};

export const logout = (req, res) => {
  clearAuthCookie(res);
  return res.json({ ok: true });
};
