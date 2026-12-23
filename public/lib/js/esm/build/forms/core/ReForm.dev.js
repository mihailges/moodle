var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import { jsxDEV } from "react/jsx-dev-runtime";
/**
 * The form container of the Moodle forms system.
 *
 * @module     core/forms/core/ReForm
 * @copyright  2026 Mihail Geshoski <mihailgesoski@gmail.com>
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import {
  Suspense,
  use,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState
} from "react";
import {
  useForm,
  FormProvider
} from "react-hook-form";
import { Button } from "@moodlehq/design-system";
import { ActionGroup } from "./ActionGroup";
import { FieldRegistry } from "./FieldRegistry";
import { FormContext } from "./formContext";
import { isFormValidationError } from "./FormValidationError";
import String from "@moodle/lms/core/String";
import { getString } from "@moodle/lms/core/stringUtils";
const describeFailure = /* @__PURE__ */ __name(async (error) => {
  if (error?.status === 403) {
    return getString("accessdenied", "admin");
  }
  return error instanceof Error && error.message !== "" ? error.message : getString("unknownerror");
}, "describeFailure");
function FormButton({ label, identifier, ...rest }) {
  return /* @__PURE__ */ jsxDEV(Button, { label: label ?? use(getString(identifier)), ...rest }, void 0, false, {
    fileName: "public/lib/js/esm/src/forms/core/ReForm.tsx",
    lineNumber: 128,
    columnNumber: 12
  }, this);
}
__name(FormButton, "FormButton");
function identity(value) {
  return value;
}
__name(identity, "identity");
const isPlainObject = /* @__PURE__ */ __name((value) => typeof value === "object" && value !== null && Object.getPrototypeOf(value) === Object.prototype, "isPlainObject");
const mergeValues = /* @__PURE__ */ __name((base, patch) => {
  if (!isPlainObject(base) || !isPlainObject(patch)) {
    return patch ?? base;
  }
  const merged = { ...base };
  for (const [key, value] of Object.entries(patch)) {
    if (value !== void 0) {
      merged[key] = mergeValues(base[key], value);
    }
  }
  return merged;
}, "mergeValues");
function ReForm(props) {
  const { load, submit, cancel, onDirtyChange, mapErrorPath = identity, children } = props;
  const toForm = props.toForm ?? identity;
  const toPayload = props.toPayload ?? identity;
  const form = useForm({ mode: "onTouched" });
  const { reset, setError, setFocus, handleSubmit, watch, formState: { isSubmitting, isDirty } } = form;
  const generatedId = useId();
  const formId = props.id ?? generatedId;
  const formElement = useRef(null);
  const registry = useRef(new FieldRegistry()).current;
  const [status, setStatus] = useState(load === void 0 ? "ready" : "loading");
  const [errors, setErrors] = useState([]);
  const [saved, setSaved] = useState(false);
  const saving = useRef(false);
  const pending = useRef(void 0);
  const [active, setActive] = useState();
  const [customActions, setCustomActions] = useState(0);
  const prepare = useCallback((request) => {
    pending.current = request;
  }, []);
  const register = useCallback(() => {
    setCustomActions((count) => count + 1);
    return () => {
      setCustomActions((count) => count - 1);
    };
  }, []);
  const actions = useMemo(
    () => ({
      busy: isSubmitting,
      active,
      prepare,
      register
    }),
    [isSubmitting, active, prepare, register]
  );
  useEffect(() => {
    if (load === void 0) {
      return;
    }
    let cancelled = false;
    setStatus("loading");
    load().then((record) => {
      if (cancelled) {
        return;
      }
      reset(toForm(record));
      setStatus("ready");
    }).catch(async (error) => {
      if (cancelled) {
        return;
      }
      const message = await describeFailure(error);
      if (cancelled) {
        return;
      }
      setErrors([message]);
      setStatus("loadfailed");
    });
    return () => {
      cancelled = true;
    };
  }, []);
  const reportedDirty = useRef(false);
  useEffect(() => {
    if (reportedDirty.current === isDirty) {
      return;
    }
    reportedDirty.current = isDirty;
    onDirtyChange?.(isDirty);
  }, [isDirty, onDirtyChange]);
  useEffect(() => {
    const subscription = watch((_values, { type }) => {
      if (type === "change") {
        setSaved(false);
      }
    });
    return () => {
      subscription.unsubscribe();
    };
  }, [watch]);
  if (status === "loading") {
    return /* @__PURE__ */ jsxDEV("p", { role: "status", children: /* @__PURE__ */ jsxDEV(String, { identifier: "loading" }, void 0, false, {
      fileName: "public/lib/js/esm/src/forms/core/ReForm.tsx",
      lineNumber: 283,
      columnNumber: 33
    }, this) }, void 0, false, {
      fileName: "public/lib/js/esm/src/forms/core/ReForm.tsx",
      lineNumber: 283,
      columnNumber: 16
    }, this);
  }
  if (status === "loadfailed") {
    return /* @__PURE__ */ jsxDEV("div", { role: "alert", className: "alert alert-danger", children: errors[0] }, void 0, false, {
      fileName: "public/lib/js/esm/src/forms/core/ReForm.tsx",
      lineNumber: 287,
      columnNumber: 16
    }, this);
  }
  const onSubmit = /* @__PURE__ */ __name(async (values) => {
    const request = pending.current;
    pending.current = void 0;
    const action = request?.action ?? submit?.action;
    if (!action || saving.current) {
      return;
    }
    saving.current = true;
    setActive(request?.name);
    setErrors([]);
    setSaved(false);
    registry.submitted();
    try {
      const result = await action(toPayload(values));
      if (load !== void 0) {
        reset(result === void 0 || result === null ? values : mergeValues(values, toForm(result)));
      }
      setSaved(true);
      const onSuccess = request?.onSuccess ?? submit?.onSuccess;
      onSuccess?.(result, request?.name);
    } catch (error) {
      if (!isFormValidationError(error)) {
        setErrors([await describeFailure(error)]);
        return;
      }
      const unmatched = [...error.formErrors];
      const invalidFields = /* @__PURE__ */ new Set();
      for (const [path, messages] of Object.entries(error.fieldErrors)) {
        const field = registry.resolve(mapErrorPath(path));
        if (field === null) {
          unmatched.push(...messages);
        } else {
          setError(field, { type: "server", message: messages.join(" ") });
          invalidFields.add(field);
        }
      }
      setErrors(unmatched);
      const firstInDocument = [...formElement.current?.elements ?? []].find((element) => invalidFields.has(element.name));
      if (firstInDocument instanceof HTMLElement) {
        firstInDocument.focus();
      } else if (invalidFields.size > 0) {
        setFocus([...invalidFields][0]);
      }
    } finally {
      saving.current = false;
      setActive(void 0);
    }
  }, "onSubmit");
  return /* @__PURE__ */ jsxDEV(FormProvider, { ...form, children: /* @__PURE__ */ jsxDEV(FormContext.Provider, { value: { registry, id: formId, actions }, children: /* @__PURE__ */ jsxDEV(
    "form",
    {
      ref: formElement,
      id: formId,
      className: "mform",
      noValidate: true,
      onSubmit: (event) => {
        void handleSubmit(onSubmit, () => {
          pending.current = void 0;
        })(event);
      },
      children: [
        errors.length > 0 && /* @__PURE__ */ jsxDEV("div", { role: "alert", className: "alert alert-danger", children: errors.map((message, index) => /* @__PURE__ */ jsxDEV("p", { className: "mb-0", children: message }, index, false, {
          fileName: "public/lib/js/esm/src/forms/core/ReForm.tsx",
          lineNumber: 366,
          columnNumber: 61
        }, this)) }, void 0, false, {
          fileName: "public/lib/js/esm/src/forms/core/ReForm.tsx",
          lineNumber: 365,
          columnNumber: 25
        }, this),
        children,
        /* @__PURE__ */ jsxDEV("div", { role: "status", className: "visually-hidden", children: [
          isSubmitting && /* @__PURE__ */ jsxDEV(String, { identifier: "saving", component: "form" }, void 0, false, {
            fileName: "public/lib/js/esm/src/forms/core/ReForm.tsx",
            lineNumber: 371,
            columnNumber: 42
          }, this),
          saved && !isSubmitting && /* @__PURE__ */ jsxDEV(String, { identifier: "changessaved" }, void 0, false, {
            fileName: "public/lib/js/esm/src/forms/core/ReForm.tsx",
            lineNumber: 372,
            columnNumber: 52
          }, this)
        ] }, void 0, true, {
          fileName: "public/lib/js/esm/src/forms/core/ReForm.tsx",
          lineNumber: 370,
          columnNumber: 21
        }, this),
        customActions === 0 && (submit !== void 0 || cancel !== void 0) && /* @__PURE__ */ jsxDEV(Suspense, { fallback: null, children: /* @__PURE__ */ jsxDEV(ActionGroup, { children: [
          submit && /* @__PURE__ */ jsxDEV(
            FormButton,
            {
              type: "submit",
              identifier: "save",
              label: submit.label,
              variant: "primary",
              "aria-disabled": isSubmitting ? true : void 0,
              onClick: (event) => {
                if (isSubmitting) {
                  event.preventDefault();
                }
              }
            },
            void 0,
            false,
            {
              fileName: "public/lib/js/esm/src/forms/core/ReForm.tsx",
              lineNumber: 378,
              columnNumber: 37
            },
            this
          ),
          cancel && // Without a label, FormButton shows the Cancel string.
          /* @__PURE__ */ jsxDEV(FormButton, { type: "button", identifier: "cancel", label: cancel.label, onClick: () => {
            reset();
            cancel.action();
          } }, void 0, false, {
            fileName: "public/lib/js/esm/src/forms/core/ReForm.tsx",
            lineNumber: 395,
            columnNumber: 37
          }, this)
        ] }, void 0, true, {
          fileName: "public/lib/js/esm/src/forms/core/ReForm.tsx",
          lineNumber: 376,
          columnNumber: 29
        }, this) }, void 0, false, {
          fileName: "public/lib/js/esm/src/forms/core/ReForm.tsx",
          lineNumber: 375,
          columnNumber: 25
        }, this)
      ]
    },
    void 0,
    true,
    {
      fileName: "public/lib/js/esm/src/forms/core/ReForm.tsx",
      lineNumber: 352,
      columnNumber: 17
    },
    this
  ) }, void 0, false, {
    fileName: "public/lib/js/esm/src/forms/core/ReForm.tsx",
    lineNumber: 351,
    columnNumber: 13
  }, this) }, void 0, false, {
    fileName: "public/lib/js/esm/src/forms/core/ReForm.tsx",
    lineNumber: 350,
    columnNumber: 9
  }, this);
}
__name(ReForm, "ReForm");
export {
  ReForm
};
//# sourceMappingURL=ReForm.dev.js.map
