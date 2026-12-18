var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
/**
 * The hook which connects a field to its form.
 *
 * @module     core/forms/core/formField
 * @copyright  2026 Mihail Geshoski <mihailgesoski@gmail.com>
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import { useContext, useEffect } from "react";
import { useFormContext } from "react-hook-form";
import { FormContext } from "./formContext";
const useFormField = /* @__PURE__ */ __name((name, { defaultValue, describedBy } = {}) => {
  const form = useContext(FormContext);
  if (form === null) {
    throw new Error("useFormField must be used inside a MoodleForm");
  }
  const { register, unregister, getFieldState, formState } = useFormContext();
  const { registry, id } = form;
  useEffect(() => {
    registry.add(name);
    return () => {
      registry.remove(name);
      unregister(name);
    };
  }, [registry, unregister, name]);
  const { error } = getFieldState(name, formState);
  const errorId = `${id}_field_${name.replaceAll(/\W+/gu, "_")}_error`;
  const describedByIds = [describedBy, error ? errorId : void 0].filter(Boolean).join(" ");
  return {
    registration: register(name, { value: defaultValue }),
    invalid: error !== void 0,
    message: error?.message,
    // For fields which draw their own input and message: `inputProps` goes on the input and `errorProps` on the
    // message, so assistive technology knows the input is invalid and reads the message with it.
    inputProps: {
      "aria-invalid": error ? true : void 0,
      "aria-describedby": describedByIds === "" ? void 0 : describedByIds
    },
    errorProps: { id: errorId, role: "alert" }
  };
}, "useFormField");
export {
  useFormField
};
//# sourceMappingURL=formField.dev.js.map
