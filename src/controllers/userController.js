import { queryOne } from "../lib/database.js";
import {
  updateUserProfile,
  changeUserPassword,
} from "../services/userService.js";
import {
  isValidEmail,
  isValidPhone,
  isStrongEnoughPassword,
} from "../lib/validators.js";

const getIdentifier = (userId) => {
  const row = queryOne(`SELECT username FROM users WHERE userId = ? LIMIT 1`, [
    userId,
  ]);
  return row?.username || null;
};

export const updateMyProfile = (req, res) => {
  const identifier = getIdentifier(req.auth.userId);
  if (!identifier) {
    return res.status(404).json({ ok: false, message: "Profil tidak ditemukan" });
  }

  const { name, nama, email, phone } = req.body || {};

  if (email !== undefined && String(email).trim() !== "" && !isValidEmail(email)) {
    return res.status(400).json({ ok: false, message: "Format email tidak valid" });
  }
  if (phone !== undefined && String(phone).trim() !== "" && !isValidPhone(phone)) {
    return res
      .status(400)
      .json({ ok: false, message: "Format nomor HP tidak valid" });
  }

  const result = updateUserProfile(identifier, { name, nama, email, phone });
  if (!result.ok) {
    return res.status(400).json(result);
  }
  return res.json(result);
};

export const changeMyPassword = (req, res) => {
  const identifier = getIdentifier(req.auth.userId);
  if (!identifier) {
    return res.status(404).json({ ok: false, message: "Profil tidak ditemukan" });
  }

  const { currentPassword, newPassword } = req.body || {};
  if (!isStrongEnoughPassword(newPassword)) {
    return res
      .status(400)
      .json({ ok: false, message: "Kata sandi baru minimal 6 karakter" });
  }

  const result = changeUserPassword(identifier, currentPassword, newPassword);
  if (!result.ok) {
    return res.status(400).json(result);
  }
  return res.json(result);
};
