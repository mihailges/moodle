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
import { FieldRegistryContext } from "./formContext";
const useFormField = /* @__PURE__ */ __name((name, { defaultValue } = {}) => {
  const { register, getFieldState, formState } = useFormContext();
  const registry = useContext(FieldRegistryContext);
  useEffect(() => {
    registry.add(name);
    return () => {
      registry.remove(name);
    };
  }, [registry, name]);
  const { error } = getFieldState(name, formState);
  const errorId = `field_${name.replaceAll(/\W+/gu, "_")}_error`;
  return {
    registration: register(name, { value: defaultValue }),
    invalid: error !== void 0,
    message: error?.message,
    // For fields which draw their own input and message: `inputProps` goes on the input and `errorProps` on the
    // message, so assistive technology knows the input is invalid and reads the message with it.
    inputProps: error ? { "aria-invalid": true, "aria-describedby": errorId } : {},
    errorProps: { id: errorId, role: "alert" }
  };
}, "useFormField");
export {
  useFormField
};
//# sourceMappingURL=formField.dev.js.map
