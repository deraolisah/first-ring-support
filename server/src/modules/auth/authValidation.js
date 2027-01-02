const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateRegistration(input) {
  const errors = [];
  const email = input.email?.trim().toLowerCase();
  const firstName = input.firstName?.trim();
  const lastName = input.lastName?.trim();
  const password = input.password;

  if (!EMAIL_PATTERN.test(email || "")) {
    errors.push({ field: "email", message: "A valid email is required." });
  }
  if (!firstName) {
    errors.push({ field: "firstName", message: "First name is required." });
  }
  if (!lastName) {
    errors.push({ field: "lastName", message: "Last name is required." });
  }
  if (!isStrongPassword(password)) {
    errors.push({
      field: "password",
      message:
        "Password must be at least 8 characters and include uppercase, lowercase, and a number.",
    });
  }

  return {
    errors,
    value: { email, firstName, lastName, password },
  };
}

export function validateLogin(input) {
  const errors = [];
  const email = input.email?.trim().toLowerCase();
  const password = input.password;

  if (!EMAIL_PATTERN.test(email || "")) {
    errors.push({ field: "email", message: "A valid email is required." });
  }
  if (!password) {
    errors.push({ field: "password", message: "Password is required." });
  }

  return { errors, value: { email, password } };
}

export function validatePassword(input) {
  const password = input.password;
  const errors = isStrongPassword(password)
    ? []
    : [
        {
          field: "password",
          message:
            "Password must be at least 8 characters and include uppercase, lowercase, and a number.",
        },
      ];

  return { errors, value: { password } };
}

export function isStrongPassword(password) {
  return (
    typeof password === "string" &&
    password.length >= 8 &&
    /[a-z]/.test(password) &&
    /[A-Z]/.test(password) &&
    /\d/.test(password)
  );
}
