var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
/**
 * The hook which connects a field to its form.
 *
 * @module     core/forms/core/formField
 * @copyright  2026 Mihail Geshoski <mihailgesoski@gmail.com>
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import { useContext, useEffect, useRef } from "react";
import { useController, useFormContext } from "react-hook-form";
import { FormContext } from "./formContext";
const useFieldForm = /* @__PURE__ */ __name(() => {
  const form = useContext(FormContext);
  if (form === null) {
    throw new Error("A form field must be used inside a ReForm");
  }
  return form;
}, "useFieldForm");
const useRegistered = /* @__PURE__ */ __name((form, name, unregister) => {
  const { registry } = form;
  useEffect(() => {
    registry.add(name);
    return () => {
      registry.remove(name);
      unregister?.(name);
    };
  }, [registry, name, unregister]);
}, "useRegistered");
const describeError = /* @__PURE__ */ __name((form, name, hasError, describedBy) => {
  const id = `${form.id}_field_${name.replaceAll(/\W+/gu, "_")}`;
  const errorId = `${id}_error`;
  const describedByIds = [describedBy, hasError ? errorId : void 0].filter(Boolean).join(" ");
  const inputProps = {};
  if (hasError) {
    inputProps["aria-invalid"] = true;
  }
  if (describedByIds !== "") {
    inputProps["aria-describedby"] = describedByIds;
  }
  return {
    // For fields which draw their own input and message: `inputProps` goes on the input and `errorProps` on the
    // message, so assistive technology knows the input is invalid and reads the message with it.
    // `id` is for the input and the `htmlFor` of its label: unlike the field name, it is unique on a page with several forms.
    id,
    inputProps,
    errorProps: { id: errorId }
  };
}, "describeError");
const useFormField = /* @__PURE__ */ __name((name, { defaultValue, describedBy } = {}) => {
  const form = useFieldForm();
  const { register, unregister, getFieldState, formState } = useFormContext();
  useRegistered(form, name, unregister);
  const { error } = getFieldState(name, formState);
  return {
    registration: register(name, { value: defaultValue }),
    invalid: error !== void 0,
    message: error?.message,
    ...describeError(form, name, error !== void 0, describedBy)
  };
}, "useFormField");
const useControlledFormField = /* @__PURE__ */ __name((name, { defaultValue, describedBy } = {}) => {
  const form = useFieldForm();
  const { field, fieldState } = useController({ name, defaultValue, shouldUnregister: true });
  useRegistered(form, name);
  return {
    value: field.value,
    onChange(value) {
      field.onChange(value);
    },
    onBlur: field.onBlur,
    // Spread `name` and `ref` on the field's focusable element, so the form can focus it after a failed submit.
    name: field.name,
    ref: field.ref,
    invalid: fieldState.error !== void 0,
    message: fieldState.error?.message,
    ...describeError(form, name, fieldState.error !== void 0, describedBy)
  };
}, "useControlledFormField");
const useFieldErrorResolver = /* @__PURE__ */ __name((name, resolver) => {
  const { registry } = useFieldForm();
  const latest = useRef(resolver);
  latest.current = resolver;
  useEffect(() => {
    const stable = {
      submitted() {
        latest.current.submitted?.();
      },
      resolve: /* @__PURE__ */ __name((path) => latest.current.resolve(path), "resolve")
    };
    registry.add(name, stable);
    return () => {
      registry.remove(name, stable);
    };
  }, [registry, name]);
}, "useFieldErrorResolver");
export {
  useControlledFormField,
  useFieldErrorResolver,
  useFormField
};
//# sourceMappingURL=formField.dev.js.map
