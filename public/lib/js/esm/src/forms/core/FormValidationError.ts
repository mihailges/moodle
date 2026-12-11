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
 * The error a form's save action throws when the server rejects the submitted data.
 *
 * @module     core/forms/core/FormValidationError
 * @copyright  2026 Mihail Geshoski <mihailgesoski@gmail.com>
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

/**
 * Thrown by a form's save action when the server rejects the data. MoodleForm shows the messages against the fields.
 *
 * This is experimental: it is internal and has no backwards compatibility promise.
 */
export class FormValidationError extends Error {
    /** The messages of each field, keyed by field path, such as `name` or `redirectUris.1`. */
    public readonly fieldErrors: Record<string, string[]>;

    /** The messages which do not belong to a field. */
    public readonly formErrors: string[];

    /**
     * Creates the error from the messages of a rejected save.
     *
     * @param fieldErrors The messages of each field, keyed by field path.
     * @param formErrors The messages which do not belong to a field.
     */
    public constructor(fieldErrors: Record<string, string[]>, formErrors: string[] = []) {
        super('Validation failed');
        this.name = 'FormValidationError';
        this.fieldErrors = fieldErrors;
        this.formErrors = formErrors;
    }
}

/**
 * Whether an error is a FormValidationError.
 *
 * The name is checked as well as the class, because `instanceof` fails when the module is loaded under two URLs.
 *
 * @param error The caught value.
 * @returns True if the error is a FormValidationError.
 */
export const isFormValidationError = (error: unknown): error is FormValidationError =>
    error instanceof FormValidationError
    || (error instanceof Error && error.name === 'FormValidationError' && 'fieldErrors' in error);
