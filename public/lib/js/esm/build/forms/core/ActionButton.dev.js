var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import { jsxDEV } from "react/jsx-dev-runtime";
/**
 * The submit button of a form, which can bring its own action.
 *
 * @module     core/forms/core/ActionButton
 * @copyright  2026 Mihail Geshoski <mihailgesoski@gmail.com>
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import { useContext, useLayoutEffect } from "react";
import { Button } from "@moodlehq/design-system";
import { FormContext } from "./formContext";
function ActionButton(props) {
  const { name, label, variant = "primary", disabled, action, onSuccess } = props;
  const form = useContext(FormContext);
  if (form === null) {
    throw new Error("ActionButton must be used inside a ReForm.");
  }
  const { busy, active, prepare, register } = form.actions;
  useLayoutEffect(register, [register]);
  return /* @__PURE__ */ jsxDEV(
    Button,
    {
      type: "submit",
      form: form.id,
      label,
      variant,
      "aria-disabled": busy || disabled ? true : void 0,
      "aria-busy": busy && active === name ? true : void 0,
      onClick: (event) => {
        if (busy || disabled) {
          event.preventDefault();
          return;
        }
        prepare({ name, action, onSuccess });
      }
    },
    void 0,
    false,
    {
      fileName: "public/lib/js/esm/src/forms/core/ActionButton.tsx",
      lineNumber: 64,
      columnNumber: 9
    },
    this
  );
}
__name(ActionButton, "ActionButton");
export {
  ActionButton
};
//# sourceMappingURL=ActionButton.dev.js.map
