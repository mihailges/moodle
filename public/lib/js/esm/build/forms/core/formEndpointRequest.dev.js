var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
/**
 * The transport a form uses to load from and save to a REST endpoint.
 *
 * @module     core/forms/core/formEndpointRequest
 * @copyright  2026 Mihail Geshoski <mihailgesoski@gmail.com>
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import { FormRequestError } from "./FormRequestError";
import { FormValidationError } from "./FormValidationError";
import Fetch from "@moodle/lms/core/fetch";
import { getString } from "@moodle/lms/core/stringUtils";
const toText = /* @__PURE__ */ __name((value) => typeof value === "string" ? value : "", "toText");
const readProblem = /* @__PURE__ */ __name(async (response) => {
  try {
    const body = await response.json();
    return typeof body === "object" && body !== null ? body : {};
  } catch {
    return {};
  }
}, "readProblem");
const toFieldPath = /* @__PURE__ */ __name((pointer) => {
  if (typeof pointer !== "string" || !pointer.startsWith("#")) {
    return null;
  }
  if (pointer === "#" || pointer === "#/") {
    return "";
  }
  if (!pointer.startsWith("#/")) {
    return null;
  }
  return pointer.slice(2).split("/").map((token) => {
    try {
      return decodeURIComponent(token).replaceAll("~1", "/").replaceAll("~0", "~");
    } catch {
      return token;
    }
  }).join(".");
}, "toFieldPath");
const readFieldErrors = /* @__PURE__ */ __name((errors) => {
  const fieldErrors = /* @__PURE__ */ new Map();
  const formErrors = [];
  for (const error of Array.isArray(errors) ? errors : []) {
    const entry = typeof error === "object" && error !== null ? error : {};
    const message = toText(entry.detail);
    if (message === "") {
      continue;
    }
    const path = toFieldPath(entry.pointer);
    if (path === null || path === "") {
      formErrors.push(message);
    } else {
      fieldErrors.set(path, [...fieldErrors.get(path) ?? [], message]);
    }
  }
  return { fieldErrors: Object.fromEntries(fieldErrors), formErrors };
}, "readFieldErrors");
const toError = /* @__PURE__ */ __name(async (error) => {
  if (error instanceof Response) {
    const problem = await readProblem(error);
    const reason = [toText(problem.detail), toText(problem.title), error.statusText].find((text) => text !== "") ?? "";
    if (error.status === 422 || error.status === 409) {
      const { fieldErrors, formErrors } = readFieldErrors(problem.errors);
      const hasFieldErrors = Object.keys(fieldErrors).length > 0;
      const messages = [...new Set(hasFieldErrors ? formErrors : [reason, ...formErrors])].filter((message) => message !== "");
      if (hasFieldErrors || error.status === 422 && messages.length > 0) {
        return new FormValidationError(fieldErrors, messages);
      }
      if (formErrors.length > 0) {
        return new FormRequestError(error.status, formErrors.join(" "));
      }
    }
    return new FormRequestError(error.status, reason);
  }
  return error instanceof TypeError ? new FormRequestError(0, error.message) : error;
}, "toError");
const readRecord = /* @__PURE__ */ __name(async (response) => {
  try {
    return await response.json();
  } catch {
    throw new FormRequestError(response.status, await getString("unreadableresponse", "error"));
  }
}, "readRecord");
const send = /* @__PURE__ */ __name(async (method, endpoint, payload) => {
  try {
    return await Fetch.request("", endpoint, {
      method,
      body: payload
    });
  } catch (error) {
    throw await toError(error);
  }
}, "send");
const sendFormEndpointRequest = /* @__PURE__ */ __name((endpoint, method = "POST") => ({
  /**
   * Loads the record.
   *
   * @returns The record.
   */
  async get() {
    const response = await send("GET", endpoint);
    return readRecord(response);
  },
  /**
   * Sends the record.
   *
   * @param payload The record to send.
   * @returns The saved record, or null when the endpoint sends no content (204).
   */
  async save(payload) {
    const response = await send(method, endpoint, payload);
    return response.status === 204 ? null : readRecord(response);
  }
}), "sendFormEndpointRequest");
export {
  sendFormEndpointRequest
};
//# sourceMappingURL=formEndpointRequest.dev.js.map
