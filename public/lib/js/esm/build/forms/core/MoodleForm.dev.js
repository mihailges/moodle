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
import { getString } from "@moodle/lms/core/stringUtils";
const describeFailure = /* @__PURE__ */ __name((error, strings) => {
  if (error?.status === 403) {
    return strings.accessdenied;
  }
  return error instanceof Error && error.message !== "" ? error.message : strings.unknownerror;
}, "describeFailure");
const keepPath = /* @__PURE__ */ __name((path) => path, "keepPath");
const asValue = /* @__PURE__ */ __name((convert, value) => convert === void 0 ? value : convert(value), "asValue");
function MoodleForm(props) {
  const { load, submit, cancel, toForm, toPayload, mapErrorPath = keepPath, children } = props;
  const form = useForm({ mode: "onTouched", shouldFocusError: false });
  const { reset, setError, handleSubmit, formState: { isSubmitting, isDirty } } = form;
  const registry = useRef(new FieldRegistry()).current;
  const [status, setStatus] = useState(load === void 0 ? "ready" : "loading");
  const [formErrors, setFormErrors] = useState([]);
  const [failure, setFailure] = useState(null);
  const [saved, setSaved] = useState(false);
  const saving = useRef(false);
  const [strings, setStrings] = useState(null);
  useEffect(() => {
    const fetchString = /* @__PURE__ */ __name(async (identifier, component = "core") => getString(identifier, component).catch(() => `[[${identifier},${component}]]`), "fetchString");
    void Promise.all([
      fetchString("save"),
      fetchString("cancel"),
      fetchString("loading"),
      fetchString("changessaved"),
      fetchString("unknownerror"),
      fetchString("accessdenied", "admin")
    ]).then(([save, cancelLabel, loading, savedLabel, unknownerror, accessdenied]) => {
      setStrings({
        save,
        cancel: cancelLabel,
        loading,
        saved: savedLabel,
        unknownerror,
        accessdenied
      });
    });
  }, []);
  const asForm = /* @__PURE__ */ __name((payload) => asValue(toForm, payload), "asForm");
  const asPayload = /* @__PURE__ */ __name((values) => asValue(toPayload, values), "asPayload");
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
      reset(asForm(record));
      setStatus("ready");
    }).catch((error) => {
      if (cancelled) {
        return;
      }
      setFailure({ error });
      setStatus("loadfailed");
    });
    return () => {
      cancelled = true;
    };
  }, []);
  const formElement = useRef(null);
  const focusPending = useRef(false);
  const focusTimer = useRef(void 0);
  const focusFirstInvalid = /* @__PURE__ */ __name(() => {
    focusPending.current = true;
    clearTimeout(focusTimer.current);
    focusTimer.current = setTimeout(() => {
      focusPending.current = false;
    }, 500);
  }, "focusFirstInvalid");
  useEffect(() => () => {
    clearTimeout(focusTimer.current);
  }, []);
  useEffect(() => {
    if (isDirty) {
      setSaved(false);
    }
  }, [isDirty]);
  useEffect(() => {
    if (!focusPending.current) {
      return;
    }
    const invalid = formElement.current?.querySelector('[aria-invalid="true"], [data-invalid]');
    if (invalid) {
      focusPending.current = false;
      invalid.focus();
    }
  });
  if (strings === null) {
    return null;
  }
  if (status === "loading") {
    return /* @__PURE__ */ jsxDEV("p", { role: "status", children: strings.loading }, void 0, false, {
      fileName: "public/lib/js/esm/src/forms/core/MoodleForm.tsx",
      lineNumber: 241,
      columnNumber: 16
    }, this);
  }
  if (status === "loadfailed") {
    return /* @__PURE__ */ jsxDEV("div", { role: "alert", className: "alert alert-danger", children: describeFailure(failure?.error, strings) }, void 0, false, {
      fileName: "public/lib/js/esm/src/forms/core/MoodleForm.tsx",
      lineNumber: 245,
      columnNumber: 16
    }, this);
  }
  const onSubmit = /* @__PURE__ */ __name(async (values) => {
    if (!submit || saving.current) {
      return;
    }
    saving.current = true;
    setFormErrors([]);
    setFailure(null);
    setSaved(false);
    try {
      const result = await submit.action(asPayload(values));
      if (load !== void 0) {
        reset(result === void 0 || result === null ? values : asForm(result));
      }
      setSaved(true);
      submit.onSuccess?.(result);
    } catch (error) {
      if (!isFormValidationError(error)) {
        setFailure({ error });
        return;
      }
      const unmatched = [...error.formErrors];
      for (const [path, messages] of Object.entries(error.fieldErrors)) {
        const field = registry.resolve(mapErrorPath(path));
        if (field === null) {
          unmatched.push(...messages);
        } else {
          setError(field, { type: "server", message: messages.join(" ") });
        }
      }
      setFormErrors(unmatched);
      focusFirstInvalid();
    } finally {
      saving.current = false;
    }
  }, "onSubmit");
  const alerts = failure ? [describeFailure(failure.error, strings), ...formErrors] : formErrors;
  return /* @__PURE__ */ jsxDEV(FormProvider, { ...form, children: /* @__PURE__ */ jsxDEV(FieldRegistryContext.Provider, { value: registry, children: /* @__PURE__ */ jsxDEV(
    "form",
    {
      ref: formElement,
      className: "mform",
      noValidate: true,
      onSubmit: (event) => {
        void handleSubmit(onSubmit, focusFirstInvalid)(event);
      },
      children: [
        alerts.length > 0 && /* @__PURE__ */ jsxDEV("div", { role: "alert", className: "alert alert-danger", children: alerts.map((message, index) => /* @__PURE__ */ jsxDEV("p", { className: "mb-0", children: message }, index, false, {
          fileName: "public/lib/js/esm/src/forms/core/MoodleForm.tsx",
          lineNumber: 307,
          columnNumber: 61
        }, this)) }, void 0, false, {
          fileName: "public/lib/js/esm/src/forms/core/MoodleForm.tsx",
          lineNumber: 306,
          columnNumber: 25
        }, this),
        children,
        /* @__PURE__ */ jsxDEV("div", { role: "status", className: "visually-hidden", children: saved ? strings.saved : "" }, void 0, false, {
          fileName: "public/lib/js/esm/src/forms/core/MoodleForm.tsx",
          lineNumber: 311,
          columnNumber: 21
        }, this),
        (submit !== void 0 || cancel !== void 0) && /* @__PURE__ */ jsxDEV("div", { className: "d-flex gap-2 mt-4", children: [
          submit && /* @__PURE__ */ jsxDEV(
            Button,
            {
              type: "submit",
              label: submit.label ?? strings.save,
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
              lineNumber: 315,
              columnNumber: 33
            },
            this
          ),
          cancel && /* @__PURE__ */ jsxDEV(Button, { type: "button", label: cancel.label ?? strings.cancel, onClick: cancel.action }, void 0, false, {
            fileName: "public/lib/js/esm/src/forms/core/MoodleForm.tsx",
            lineNumber: 329,
            columnNumber: 33
          }, this)
        ] }, void 0, true, {
          fileName: "public/lib/js/esm/src/forms/core/MoodleForm.tsx",
          lineNumber: 313,
          columnNumber: 25
        }, this)
      ]
    },
    void 0,
    true,
    {
      fileName: "public/lib/js/esm/src/forms/core/MoodleForm.tsx",
      lineNumber: 297,
      columnNumber: 17
    },
    this
  ) }, void 0, false, {
    fileName: "public/lib/js/esm/src/forms/core/MoodleForm.tsx",
    lineNumber: 296,
    columnNumber: 13
  }, this) }, void 0, false, {
    fileName: "public/lib/js/esm/src/forms/core/MoodleForm.tsx",
    lineNumber: 295,
    columnNumber: 9
  }, this);
}
__name(MoodleForm, "MoodleForm");
export {
  MoodleForm
};
//# sourceMappingURL=MoodleForm.dev.js.map
