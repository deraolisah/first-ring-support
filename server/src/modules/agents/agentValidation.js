const VALID_STYLES = ["professional", "friendly", "concise"];
const VALID_ITEM_TYPES = ["service", "faq", "policy", "price", "hours", "area"];
const VALID_ITEM_STATUSES = ["draft", "approved"];

export function validateAgentCreate(input) {
  const errors = [];
  const name = input.name?.trim();
  if (!name) {
    errors.push({ field: "name", message: "Agent name is required." });
  }
  return { errors, value: { name } };
}

export function validateAgentConfiguration(input) {
  const errors = [];
  const configuration = input.configuration;
  if (
    !configuration ||
    typeof configuration !== "object" ||
    Array.isArray(configuration)
  ) {
    errors.push({
      field: "configuration",
      message: "Agent configuration is required.",
    });
    return { errors, value: null };
  }

  const identity = configuration.identity || {};
  const style = identity.style || "professional";
  if (!VALID_STYLES.includes(style)) {
    errors.push({
      field: "configuration.identity.style",
      message: "A valid communication style is required.",
    });
  }
  if (
    configuration.requiredFields !== undefined &&
    !Array.isArray(configuration.requiredFields)
  ) {
    errors.push({
      field: "configuration.requiredFields",
      message: "Required fields must be an array.",
    });
  }
  if (
    configuration.prohibitedActions !== undefined &&
    !Array.isArray(configuration.prohibitedActions)
  ) {
    errors.push({
      field: "configuration.prohibitedActions",
      message: "Prohibited actions must be an array.",
    });
  }

  return { errors, value: configuration };
}

export function validateKnowledge(input) {
  const errors = [];
  const items = input.items;
  if (!Array.isArray(items)) {
    errors.push({
      field: "items",
      message: "Knowledge items must be an array.",
    });
    return { errors, value: null };
  }

  items.forEach((item, index) => {
    if (!VALID_ITEM_TYPES.includes(item.type)) {
      errors.push({
        field: `items.${index}.type`,
        message: "A valid knowledge item type is required.",
      });
    }
    if (!item.title?.trim()) {
      errors.push({
        field: `items.${index}.title`,
        message: "Knowledge item title is required.",
      });
    }
    if (!item.content?.trim()) {
      errors.push({
        field: `items.${index}.content`,
        message: "Knowledge item content is required.",
      });
    }
    if (!VALID_ITEM_STATUSES.includes(item.status)) {
      errors.push({
        field: `items.${index}.status`,
        message: "Knowledge item status must be draft or approved.",
      });
    }
    if (
      item.type === "price" &&
      (!Number.isInteger(item.amountMinor) || item.amountMinor < 0)
    ) {
      errors.push({
        field: `items.${index}.amountMinor`,
        message: "Price amount must be a non-negative integer.",
      });
    }
  });

  return { errors, value: { items } };
}
