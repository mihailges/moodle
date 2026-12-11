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
 * Remembers which fields are on the form, so server errors can be placed on the right field
 * without each form describing it.
 */
export class FieldRegistry {
    /** How many fields are registered under each name. */
    private readonly names = new Map<string, number>();

    /**
     * Registers a field.
     *
     * @param name The dotted path of the field in the form values.
     */
    public add(name: string): void {
        this.names.set(name, (this.names.get(name) ?? 0) + 1);
    }

    /**
     * Unregisters a field. The name stays known while another field is registered under it.
     *
     * @param name The dotted path of the field in the form values.
     */
    public remove(name: string): void {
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
     *
     * @param path The dotted path of the error.
     * @returns The name of the field, or null.
     */
    public resolve(path: string): string | null {
        const parts = path.split('.');
        for (let end = parts.length; end > 0; end--) {
            const candidate = parts.slice(0, end).join('.');
            if (this.names.has(candidate)) {
                return candidate;
            }
        }

        return null;
    }
}
