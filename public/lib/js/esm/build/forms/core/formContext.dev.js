/**
 * The state MoodleForm shares with the fields inside it.
 *
 * @module     core/forms/core/formContext
 * @copyright  2026 Mihail Geshoski <mihailgesoski@gmail.com>
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import { createContext } from "react";
import { FieldRegistry } from "./FieldRegistry";
const FieldRegistryContext = createContext(new FieldRegistry());
export {
  FieldRegistryContext
};
//# sourceMappingURL=formContext.dev.js.map
