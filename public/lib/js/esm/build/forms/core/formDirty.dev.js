var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
/**
 * Whether the user has unsaved changes in a form.
 *
 * @module     core/forms/core/formDirty
 * @copyright  2026 Mihail Geshoski <mihailgesoski@gmail.com>
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import { useContext } from "react";
import { useFormState } from "react-hook-form";
import { FormContext } from "./formContext";
const useFormDirty = /* @__PURE__ */ __name(() => {
  if (useContext(FormContext) === null) {
    throw new Error("useFormDirty must be used inside a ReForm.");
  }
  return useFormState().isDirty;
}, "useFormDirty");
export {
  useFormDirty
};
//# sourceMappingURL=formDirty.dev.js.map
