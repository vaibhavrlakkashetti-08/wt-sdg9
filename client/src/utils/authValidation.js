const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateRegistrationInput({ name, email, password, confirmPassword }) {
  const errors = {};
  const trimmedName = name.trim();
  const trimmedEmail = email.trim();

  if (trimmedName.length < 2 || trimmedName.length > 80) {
    errors.name = "Name must be between 2 and 80 characters.";
  }
  if (!EMAIL_PATTERN.test(trimmedEmail) || trimmedEmail.length > 254) {
    errors.email = "Enter a valid email address.";
  }

  const passwordBytes = new TextEncoder().encode(password).length;
  if (password.length < 12 || password.trim().length === 0) {
    errors.password = "Use at least 12 characters.";
  } else if (passwordBytes > 72) {
    errors.password = "Password must be no more than 72 UTF-8 bytes.";
  }
  if (password !== confirmPassword) {
    errors.confirmPassword = "Passwords do not match.";
  }

  return errors;
}

export function getServerFieldErrors(error) {
  const details = error?.response?.data?.error?.details ?? [];
  return Object.fromEntries(
    details
      .filter((detail) => detail.location === "body")
      .map((detail) => [detail.field, detail.message]),
  );
}
