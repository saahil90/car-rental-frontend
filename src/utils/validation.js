// Small, dependency-free validation helpers used across the Add/Edit forms.

export const isRequired = (value) =>
  value !== null && value !== undefined && String(value).trim() !== "";

export const isEmail = (value) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value).trim());

export const isPhone = (value) =>
  /^[0-9+\-\s()]{7,15}$/.test(String(value).trim());

export const isNumeric = (value) =>
  value !== "" && value !== null && !isNaN(Number(value));

export const isPositiveNumber = (value) => isNumeric(value) && Number(value) > 0;

/**
 * Generic form validator.
 * rules: { fieldName: [{ test: fn, message: string }, ...] }
 * values: { fieldName: value }
 * Returns: { fieldName: "error message" } for the first failing rule per field.
 */
export function validateForm(values, rules) {
  const errors = {};
  Object.keys(rules).forEach((field) => {
    for (const rule of rules[field]) {
      if (!rule.test(values[field])) {
        errors[field] = rule.message;
        break;
      }
    }
  });
  return errors;
}

export const hasErrors = (errors) => Object.keys(errors).length > 0;
