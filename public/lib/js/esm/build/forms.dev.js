/**
 * The core of the Moodle forms system. This is experimental: it is internal and has no backwards compatibility promise.
 *
 * @module     core/forms
 * @copyright  2026 Mihail Geshoski <mihailgesoski@gmail.com>
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import { ReForm } from "./forms/core/ReForm";
import { useFormDirty } from "./forms/core/formDirty";
import { ActionGroup } from "./forms/core/ActionGroup";
import { ActionButton } from "./forms/core/ActionButton";
import {
  useFormField,
  useControlledFormField,
  useFieldErrorResolver
} from "./forms/core/formField";
import { FormValidationError, isFormValidationError } from "./forms/core/FormValidationError";
import { FormRequestError } from "./forms/core/FormRequestError";
import { sendFormEndpointRequest } from "./forms/core/formEndpointRequest";
export {
  ActionButton,
  ActionGroup,
  FormRequestError,
  FormValidationError,
  ReForm,
  isFormValidationError,
  sendFormEndpointRequest,
  useControlledFormField,
  useFieldErrorResolver,
  useFormDirty,
  useFormField
};
//# sourceMappingURL=forms.dev.js.map
