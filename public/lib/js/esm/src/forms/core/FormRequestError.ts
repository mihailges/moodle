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
 * The error a form request rejects with when it fails for a reason other than invalid data.
 *
 * @module     core/forms/core/FormRequestError
 * @copyright  2026 Mihail Geshoski <mihailgesoski@gmail.com>
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

/**
 * A failed form request, such as a 400, 403 or 500 response, or a network failure. MoodleForm shows it as a message for the
 * form as a whole.
 *
 * This is experimental: it is internal and has no backwards compatibility promise.
 */
export class FormRequestError extends Error {
    /** The HTTP status of the response, or 0 when no response was received. */
    public readonly status: number;

    /**
     * Creates the error from a failed request.
     *
     * @param status The HTTP status of the response, or 0 when no response was received.
     * @param reason The explanation of the failure, which is empty when there is none.
     */
    public constructor(status: number, reason: string) {
        super(reason);
        this.name = 'FormRequestError';
        this.status = status;
    }
}
