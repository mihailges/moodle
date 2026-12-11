var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
/**
 * The error a form's save action throws when the server rejects the submitted data.
 *
 * @module     core/forms/core/FormValidationError
 * @copyright  2026 Mihail Geshoski <mihailgesoski@gmail.com>
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class FormValidationError extends Error {
  static {
    __name(this, "FormValidationError");
  }
  /** The messages of each field, keyed by field path, such as `name` or `redirectUris.1`. */
  fieldErrors;
  /** The messages which do not belong to a field. */
  formErrors;
  /**
   * Creates the error from the messages of a rejected save.
   *
   * @param fieldErrors The messages of each field, keyed by field path.
   * @param formErrors The messages which do not belong to a field.
   */
  constructor(fieldErrors, formErrors = []) {
    super("Validation failed");
    this.name = "FormValidationError";
    this.fieldErrors = fieldErrors;
    this.formErrors = formErrors;
  }
}
const isFormValidationError = /* @__PURE__ */ __name((error) => error instanceof FormValidationError || error instanceof Error && error.name === "FormValidationError" && "fieldErrors" in error, "isFormValidationError");
export {
  FormValidationError,
  isFormValidationError
};
//# sourceMappingURL=FormValidationError.dev.js.map
