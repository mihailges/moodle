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
 * The core of the Moodle forms system. This is experimental: it is internal and has no backwards compatibility promise.
 *
 * @module     core/forms
 * @copyright  2026 Mihail Geshoski <mihailgesoski@gmail.com>
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

export {ReForm, type ReFormProps, type FormSubmit} from './forms/core/ReForm';
export {useFormDirty} from './forms/core/formDirty';
export {ActionGroup} from './forms/core/ActionGroup';
export {ActionButton, type ActionButtonProps} from './forms/core/ActionButton';
export {
    useFormField,
    useControlledFormField,
    useFieldErrorResolver,
    type FormFieldOptions,
} from './forms/core/formField';
export {FormValidationError, isFormValidationError} from './forms/core/FormValidationError';
export type {FieldErrorResolver} from './forms/core/FieldRegistry';
export {FormRequestError} from './forms/core/FormRequestError';
export {sendFormEndpointRequest, type SaveMethod} from './forms/core/formEndpointRequest';
