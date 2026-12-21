var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
/**
 * The registry of the fields on a form.
 *
 * @module     core/forms/core/FieldRegistry
 * @copyright  2026 Mihail Geshoski <mihailgesoski@gmail.com>
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class FieldRegistry {
  static {
    __name(this, "FieldRegistry");
  }
  /** How many fields are registered under each name. */
  names = /* @__PURE__ */ new Map();
  /** The resolvers of the fields which place the errors below their name themselves. */
  resolvers = /* @__PURE__ */ new Map();
  /**
   * Registers a field.
   *
   * @param name The dotted path of the field in the form values.
   * @param resolver How the field places the server errors below its name. Without one, they are shown on the field.
   */
  add(name, resolver) {
    this.names.set(name, (this.names.get(name) ?? 0) + 1);
    if (resolver !== void 0) {
      this.resolvers.set(name, resolver);
    }
  }
  /**
   * Unregisters a field. The name stays known while another field is registered under it.
   *
   * @param name The dotted path of the field in the form values.
   * @param resolver The resolver the field was registered with.
   */
  remove(name, resolver) {
    if (resolver !== void 0 && this.resolvers.get(name) === resolver) {
      this.resolvers.delete(name);
    }
    const count = (this.names.get(name) ?? 0) - 1;
    if (count > 0) {
      this.names.set(name, count);
    } else {
      this.names.delete(name);
    }
  }
  /**
   * The field a server error path belongs to: the field itself or the nearest enclosing field,
   * such as `scopes.read` on the `scopes` field. Null if the path is on no field.
   * A field with a resolver says itself which field the errors below its name belong to.
   *
   * @param path The dotted path of the error.
   * @returns The name of the field, or null.
   */
  resolve(path) {
    const parts = path.split(".");
    for (let end = 1; end < parts.length; end++) {
      const resolver = this.resolvers.get(parts.slice(0, end).join("."));
      if (resolver !== void 0) {
        return resolver.resolve(path);
      }
    }
    for (let end = parts.length; end > 0; end--) {
      const candidate = parts.slice(0, end).join(".");
      if (this.names.has(candidate)) {
        return candidate;
      }
    }
    return null;
  }
  /** Tells the fields with a resolver that a submit has started. */
  submitted() {
    for (const resolver of this.resolvers.values()) {
      resolver.submitted?.();
    }
  }
}
export {
  FieldRegistry
};
//# sourceMappingURL=FieldRegistry.dev.js.map
