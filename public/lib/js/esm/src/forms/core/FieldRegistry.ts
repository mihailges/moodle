// This file is part of Moodle - http://moodle.org/
//
// Moodle is free software: you can redistribute it and/or modify
// it under the terms of the GNU General Public License as published by
// the Free Software Foundation, either version 3 of the License, or
// (at your option) any later version.
//
// Moodle is distributed in the hope that it will be useful,
// but WITHOUT ANY WARRANTY; without even the implied warranty of
// MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
// GNU General Public License for more details.
//
// You should have received a copy of the GNU General Public License
// along with Moodle.  If not, see <http://www.gnu.org/licenses/>.

/**
 * The registry of the fields on a form.
 *
 * @module     core/forms/core/FieldRegistry
 * @copyright  2026 Mihail Geshoski <mihailgesoski@gmail.com>
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

/**
 * How a field places the server errors on the paths below its own name, such as the rows of a list.
 */
export type FieldErrorResolver = {
    /** Called when a submit starts, for the field to note what the form looked like then. */
    submitted?(): void;
    /**
     * The field a server error path belongs to.
     *
     * @param path The dotted path of the error, below the name of the field.
     * @returns The name of the field which shows the error, or null if there is none: the error is then listed with the form's.
     */
    resolve(path: string): string | null;
};

/**
 * Remembers which fields are on the form, so server errors can be placed on the right field
 * without each form describing it.
 */
export class FieldRegistry {
    /** How many fields are registered under each name. */
    private readonly names = new Map<string, number>();

    /** The resolvers of the fields which place the errors below their name themselves. */
    private readonly resolvers = new Map<string, FieldErrorResolver>();

    /**
     * Registers a field.
     *
     * @param name The dotted path of the field in the form values.
     * @param resolver How the field places the server errors below its name. Without one, they are shown on the field.
     */
    public add(name: string, resolver?: FieldErrorResolver): void {
        this.names.set(name, (this.names.get(name) ?? 0) + 1);
        if (resolver !== undefined) {
            this.resolvers.set(name, resolver);
        }
    }

    /**
     * Unregisters a field. The name stays known while another field is registered under it.
     *
     * @param name The dotted path of the field in the form values.
     * @param resolver The resolver the field was registered with.
     */
    public remove(name: string, resolver?: FieldErrorResolver): void {
        if (resolver !== undefined && this.resolvers.get(name) === resolver) {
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
    public resolve(path: string): string | null {
        const parts = path.split('.');
        // A field which places the errors below its name itself decides, even for paths of fields registered below it.
        for (let end = 1; end < parts.length; end++) {
            const resolver = this.resolvers.get(parts.slice(0, end).join('.'));
            if (resolver !== undefined) {
                return resolver.resolve(path);
            }
        }

        for (let end = parts.length; end > 0; end--) {
            const candidate = parts.slice(0, end).join('.');
            if (this.names.has(candidate)) {
                return candidate;
            }
        }

        return null;
    }

    /** Tells the fields with a resolver that a submit has started. */
    public submitted(): void {
        for (const resolver of this.resolvers.values()) {
            resolver.submitted?.();
        }
    }
}
