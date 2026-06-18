// Request input validators.

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

// Validate an actual YYYY-MM-DD calendar date.
const isValidDateString = (value) => {
  if (typeof value !== "string" || !DATE_RE.test(value)) {
    return false;
  }
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime())) {
    return false;
  }
  // Reject dates that JavaScript would normalize.
  return date.toISOString().slice(0, 10) === value;
};

const isPositiveInteger = (value) => {
  const n = Number(value);
  return Number.isInteger(n) && n > 0;
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const isValidEmail = (value) =>
  typeof value === "string" && EMAIL_RE.test(value.trim());

// Accept an optional plus sign and 8 to 15 digits.
const PHONE_RE = /^\+?\d{8,15}$/;
const isValidPhone = (value) =>
  typeof value === "string" && PHONE_RE.test(value.trim());

const isStrongEnoughPassword = (value) =>
  typeof value === "string" && value.length >= 6 && value.length <= 128;

export {
  isValidDateString,
  isPositiveInteger,
  isValidEmail,
  isValidPhone,
  isStrongEnoughPassword,
};
