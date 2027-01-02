const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const VALID_ROLES = ["business_admin", "manager", "staff", "read_only"];
const VALID_DAYS = [
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday",
];

export function validateBusiness(input) {
  const errors = [];
  const name = input.name?.trim();
  const timezone = input.timezone?.trim();

  if (!name) {
    errors.push({ field: "name", message: "Business name is required." });
  }
  if (timezone && !isValidTimezone(timezone)) {
    errors.push({
      field: "timezone",
      message: "A valid IANA timezone is required.",
    });
  }

  return {
    errors,
    value: {
      name,
      timezone: timezone || "America/New_York",
      address: input.address,
      serviceAreas: input.serviceAreas,
      operatingHours: input.operatingHours,
    },
  };
}

export function validateBusinessUpdate(input) {
  const errors = [];
  const name = input.name?.trim();
  const timezone = input.timezone?.trim();

  if (input.name !== undefined && !name) {
    errors.push({ field: "name", message: "Business name is required." });
  }

  if (timezone && !isValidTimezone(timezone)) {
    errors.push({
      field: "timezone",
      message: "A valid IANA timezone is required.",
    });
  }
  if (input.serviceAreas !== undefined && !Array.isArray(input.serviceAreas)) {
    errors.push({
      field: "serviceAreas",
      message: "Service areas must be an array.",
    });
  }

  return {
    errors,
    value: {
      name,
      timezone,
      address: input.address,
      serviceAreas: input.serviceAreas,
      operatingHours: input.operatingHours,
    },
  };
}

export function validateOnboardingStep(step, input) {
  const errors = [];
  const value = input?.[step];

  if (!value || typeof value !== "object" || Array.isArray(value)) {
    errors.push({
      field: step,
      message: "A valid onboarding step object is required.",
    });
    return { errors, value: null };
  }

  if (step === "businessProfile") {
    if (!value.name?.trim()) {
      errors.push({
        field: "businessProfile.name",
        message: "Business name is required.",
      });
    }
    if (value.timezone && !isValidTimezone(value.timezone)) {
      errors.push({
        field: "businessProfile.timezone",
        message: "A valid IANA timezone is required.",
      });
    }
  }

  if (step === "hours") {
    const hoursValidation = validateHours({ hours: value.operatingHours });
    errors.push(...hoursValidation.errors);
    if (
      value.holidays !== undefined &&
      (!Array.isArray(value.holidays) ||
        value.holidays.some(
          (holiday) => !holiday?.date || typeof holiday.date !== "string",
        ))
    ) {
      errors.push({
        field: "hours.holidays",
        message: "Holidays must contain valid date values.",
      });
    }
  }

  if (step === "knowledge") {
    if (!Array.isArray(value.services)) {
      errors.push({
        field: "knowledge.services",
        message: "Services must be an array.",
      });
    }
    if (
      !Array.isArray(value.faqs) ||
      value.faqs.some((faq) => !faq?.question || !faq?.answer)
    ) {
      errors.push({
        field: "knowledge.faqs",
        message: "FAQs require a question and answer.",
      });
    }
    if (
      !Array.isArray(value.policies) ||
      value.policies.some((policy) => !policy?.name || !policy?.content)
    ) {
      errors.push({
        field: "knowledge.policies",
        message: "Policies require a name and content.",
      });
    }
    if (
      !Array.isArray(value.prices) ||
      value.prices.some(
        (price) =>
          !price?.service ||
          !Number.isFinite(Number(price.amount)) ||
          Number(price.amount) < 0,
      )
    ) {
      errors.push({
        field: "knowledge.prices",
        message: "Prices require a service and non-negative amount.",
      });
    }
  }

  if (step === "receptionist") {
    if (!value.identity?.trim()) {
      errors.push({
        field: "receptionist.identity",
        message: "Receptionist identity is required.",
      });
    }
    if (!value.greeting?.trim()) {
      errors.push({
        field: "receptionist.greeting",
        message: "Receptionist greeting is required.",
      });
    }
  }

  if (
    step === "phone" &&
    !["new_number", "forward_existing", "port_existing"].includes(value.path)
  ) {
    errors.push({
      field: "phone.path",
      message: "A valid phone setup path is required.",
    });
  }

  if (step === "jobber" && !["connect", "skip"].includes(value.choice)) {
    errors.push({
      field: "jobber.choice",
      message: "Choose to connect Jobber or skip for now.",
    });
  }

  if (step === "testCall" && !["pending", "blocked"].includes(value.status)) {
    errors.push({
      field: "testCall.status",
      message: "Test call status must be pending or blocked.",
    });
  }

  return { errors, value };
}

export function validateHours(input) {
  const errors = [];
  const hours = input.hours;

  if (!Array.isArray(hours)) {
    errors.push({ field: "hours", message: "Hours must be an array." });
  } else {
    hours.forEach((entry, index) => {
      if (!VALID_DAYS.includes(entry.day)) {
        errors.push({
          field: `hours.${index}.day`,
          message: "A valid weekday is required.",
        });
      }
      if (!entry.closed && (!entry.open || !entry.close)) {
        errors.push({
          field: `hours.${index}`,
          message: "Open and close times are required when not closed.",
        });
      }
    });
  }

  return { errors, value: { hours } };
}

export function validateInvitation(input) {
  const errors = [];
  const email = input.email?.trim().toLowerCase();
  const role = input.role;

  if (!EMAIL_PATTERN.test(email || "")) {
    errors.push({ field: "email", message: "A valid email is required." });
  }
  if (!VALID_ROLES.includes(role)) {
    errors.push({ field: "role", message: "A valid member role is required." });
  }

  return { errors, value: { email, role } };
}

export function validateMemberUpdate(input) {
  const errors = [];
  const role = input.role;
  const status = input.status;

  if (role && !VALID_ROLES.includes(role)) {
    errors.push({ field: "role", message: "A valid member role is required." });
  }
  if (status && !["active", "suspended"].includes(status)) {
    errors.push({
      field: "status",
      message: "Status must be active or suspended.",
    });
  }
  if (!role && !status) {
    errors.push({
      field: "membership",
      message: "A role or status update is required.",
    });
  }

  return { errors, value: { role, status } };
}

function isValidTimezone(timezone) {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: timezone }).format();
    return true;
  } catch {
    return false;
  }
}
