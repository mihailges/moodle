var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import { jsxDEV } from "react/jsx-dev-runtime";
/**
 * The form container of the Moodle forms system.
 *
 * @module     core/forms/core/MoodleForm
 * @copyright  2026 Mihail Geshoski <mihailgesoski@gmail.com>
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import {
  Suspense,
  use,
  useEffect,
  useRef,
  useState
} from "react";
import {
  useForm,
  FormProvider
} from "react-hook-form";
import { Button } from "@moodlehq/design-system";
import { FieldRegistry } from "./FieldRegistry";
import { FieldRegistryContext } from "./formContext";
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
    fileName: "public/lib/js/esm/src/forms/core/MoodleForm.tsx",
    lineNumber: 117,
    columnNumber: 12
  }, this);
}
__name(FormButton, "FormButton");
function identity(value) {
  return value;
}
__name(identity, "identity");
function MoodleForm(props) {
  const { load, submit, cancel, mapErrorPath = identity, children } = props;
  const toForm = props.toForm ?? identity;
  const toPayload = props.toPayload ?? identity;
  const form = useForm({ mode: "onTouched" });
  const { reset, setError, setFocus, handleSubmit, formState: { isSubmitting, isDirty } } = form;
  const registry = useRef(new FieldRegistry()).current;
  const [status, setStatus] = useState(load === void 0 ? "ready" : "loading");
  const [errors, setErrors] = useState([]);
  const [saved, setSaved] = useState(false);
  const saving = useRef(false);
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
  useEffect(() => {
    if (isDirty) {
      setSaved(false);
    }
  }, [isDirty]);
  if (status === "loading") {
    return /* @__PURE__ */ jsxDEV("p", { role: "status", children: /* @__PURE__ */ jsxDEV(String, { identifier: "loading" }, void 0, false, {
      fileName: "public/lib/js/esm/src/forms/core/MoodleForm.tsx",
      lineNumber: 198,
      columnNumber: 33
    }, this) }, void 0, false, {
      fileName: "public/lib/js/esm/src/forms/core/MoodleForm.tsx",
      lineNumber: 198,
      columnNumber: 16
    }, this);
  }
  if (status === "loadfailed") {
    return /* @__PURE__ */ jsxDEV("div", { role: "alert", className: "alert alert-danger", children: errors[0] }, void 0, false, {
      fileName: "public/lib/js/esm/src/forms/core/MoodleForm.tsx",
      lineNumber: 202,
      columnNumber: 16
    }, this);
  }
  const onSubmit = /* @__PURE__ */ __name(async (values) => {
    if (!submit || saving.current) {
      return;
    }
    saving.current = true;
    setErrors([]);
    setSaved(false);
    try {
      const result = await submit.action(toPayload(values));
      if (load !== void 0) {
        reset(result === void 0 || result === null ? values : toForm(result));
      }
      setSaved(true);
      submit.onSuccess?.(result);
    } catch (error) {
      if (!isFormValidationError(error)) {
        setErrors([await describeFailure(error)]);
        return;
      }
      const unmatched = [...error.formErrors];
      let firstField;
      for (const [path, messages] of Object.entries(error.fieldErrors)) {
        const field = registry.resolve(mapErrorPath(path));
        if (field === null) {
          unmatched.push(...messages);
        } else {
          setError(field, { type: "server", message: messages.join(" ") });
          firstField ??= field;
        }
      }
      setErrors(unmatched);
      if (firstField !== void 0) {
        setFocus(firstField);
      }
    } finally {
      saving.current = false;
    }
  }, "onSubmit");
  return /* @__PURE__ */ jsxDEV(FormProvider, { ...form, children: /* @__PURE__ */ jsxDEV(FieldRegistryContext.Provider, { value: registry, children: /* @__PURE__ */ jsxDEV(
    "form",
    {
      className: "mform",
      noValidate: true,
      onSubmit: (event) => {
        void handleSubmit(onSubmit)(event);
      },
      children: [
        errors.length > 0 && /* @__PURE__ */ jsxDEV("div", { role: "alert", className: "alert alert-danger", children: errors.map((message, index) => /* @__PURE__ */ jsxDEV("p", { className: "mb-0", children: message }, index, false, {
          fileName: "public/lib/js/esm/src/forms/core/MoodleForm.tsx",
          lineNumber: 264,
          columnNumber: 61
        }, this)) }, void 0, false, {
          fileName: "public/lib/js/esm/src/forms/core/MoodleForm.tsx",
          lineNumber: 263,
          columnNumber: 25
        }, this),
        children,
        /* @__PURE__ */ jsxDEV("div", { role: "status", className: "visually-hidden", children: saved && /* @__PURE__ */ jsxDEV(String, { identifier: "changessaved" }, void 0, false, {
          fileName: "public/lib/js/esm/src/forms/core/MoodleForm.tsx",
          lineNumber: 268,
          columnNumber: 78
        }, this) }, void 0, false, {
          fileName: "public/lib/js/esm/src/forms/core/MoodleForm.tsx",
          lineNumber: 268,
          columnNumber: 21
        }, this),
        (submit !== void 0 || cancel !== void 0) && /* @__PURE__ */ jsxDEV(Suspense, { fallback: null, children: /* @__PURE__ */ jsxDEV("div", { className: "d-flex gap-2 mt-4", children: [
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
              fileName: "public/lib/js/esm/src/forms/core/MoodleForm.tsx",
              lineNumber: 273,
              columnNumber: 37
            },
            this
          ),
          cancel && // Without a label, FormButton shows the Cancel string.
          /* @__PURE__ */ jsxDEV(FormButton, { type: "button", identifier: "cancel", label: cancel.label, onClick: cancel.action }, void 0, false, {
            fileName: "public/lib/js/esm/src/forms/core/MoodleForm.tsx",
            lineNumber: 290,
            columnNumber: 37
          }, this)
        ] }, void 0, true, {
          fileName: "public/lib/js/esm/src/forms/core/MoodleForm.tsx",
          lineNumber: 271,
          columnNumber: 29
        }, this) }, void 0, false, {
          fileName: "public/lib/js/esm/src/forms/core/MoodleForm.tsx",
          lineNumber: 270,
          columnNumber: 25
        }, this)
      ]
    },
    void 0,
    true,
    {
      fileName: "public/lib/js/esm/src/forms/core/MoodleForm.tsx",
      lineNumber: 255,
      columnNumber: 17
    },
    this
  ) }, void 0, false, {
    fileName: "public/lib/js/esm/src/forms/core/MoodleForm.tsx",
    lineNumber: 254,
    columnNumber: 13
  }, this) }, void 0, false, {
    fileName: "public/lib/js/esm/src/forms/core/MoodleForm.tsx",
    lineNumber: 253,
    columnNumber: 9
  }, this);
}
__name(MoodleForm, "MoodleForm");
export {
  MoodleForm
};
//# sourceMappingURL=MoodleForm.dev.js.map
