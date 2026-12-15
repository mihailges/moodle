/**
 * The core of the Moodle forms system. This is experimental: it is internal and has no backwards compatibility promise.
 *
 * @module     core/forms
 * @copyright  2026 Mihail Geshoski <mihailgesoski@gmail.com>
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import { MoodleForm } from "./forms/core/MoodleForm";
import { useFormField } from "./forms/core/formField";
import { FormValidationError, isFormValidationError } from "./forms/core/FormValidationError";
import { FormRequestError } from "./forms/core/FormRequestError";
export {
  FormRequestError,
  FormValidationError,
  MoodleForm,
  isFormValidationError,
  useFormField
};
//# sourceMappingURL=forms.dev.js.map
