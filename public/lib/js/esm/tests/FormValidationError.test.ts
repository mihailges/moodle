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
 * Tests for the core/forms FormValidationError.
 *
 * @copyright  2026 Mihail Geshoski <mihailgesoski@gmail.com>
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {FormValidationError, isFormValidationError} from '../src/forms/core/FormValidationError';

describe('core/forms FormValidationError', () => {
    it('carries the field errors and the errors of the form as a whole', () => {
        const error = new FormValidationError({name: ['Taken']}, ['Try again']);

        expect(error).toBeInstanceOf(Error);
        expect(error.fieldErrors).toEqual({name: ['Taken']});
        expect(error.formErrors).toEqual(['Try again']);
    });

    it('has no errors of the form as a whole by default', () => {
        expect(new FormValidationError({}).formErrors).toEqual([]);
    });

    it('is recognised by its name when the class was loaded twice', () => {
        const other = Object.assign(new Error('Validation failed'), {name: 'FormValidationError', fieldErrors: {}});

        expect(isFormValidationError(new FormValidationError({}))).toBe(true);
        expect(isFormValidationError(other)).toBe(true);
        expect(isFormValidationError(new Error('Other'))).toBe(false);
        expect(isFormValidationError('Validation failed')).toBe(false);
    });
});
