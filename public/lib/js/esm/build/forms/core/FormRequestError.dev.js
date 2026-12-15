var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
/**
 * The error a form request rejects with when it fails for a reason other than invalid data.
 *
 * @module     core/forms/core/FormRequestError
 * @copyright  2026 Mihail Geshoski <mihailgesoski@gmail.com>
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class FormRequestError extends Error {
  static {
    __name(this, "FormRequestError");
  }
  /** The HTTP status of the response, or 0 when no response was received. */
  status;
  /**
   * Creates the error from a failed request.
   *
   * @param status The HTTP status of the response, or 0 when no response was received.
   * @param reason The explanation of the failure, which is empty when there is none.
   */
  constructor(status, reason) {
    super(reason);
    this.name = "FormRequestError";
    this.status = status;
  }
}
export {
  FormRequestError
};
//# sourceMappingURL=FormRequestError.dev.js.map
