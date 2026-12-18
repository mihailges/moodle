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
 * The hook which connects a field to its form.
 *
 * @module     core/forms/core/formField
 * @copyright  2026 Mihail Geshoski <mihailgesoski@gmail.com>
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {useContext, useEffect} from 'react';
import {useFormContext} from 'react-hook-form';
import {FormContext} from './formContext';

/** The options of useFormField. */
export type FormFieldOptions = {
    /** The value the field starts with. A value the form already has for it, such as one loaded, takes precedence. */
    defaultValue?: unknown;
    /** The ID of an element, such as a hint, which describes the input. It is kept when an error is added. */
    describedBy?: string;
};

/**
 * The building block for form fields: registers the field with the form and reports its error state,
 * so a field only has to render its element with the result.
 *
 * @param name The dotted path of the field in the form values.
 * @param options The default value of the field, and the element which describes it.
 * @returns The registration to spread on the input, and the error state with its ARIA props.
 */
export const useFormField = (name: string, {defaultValue, describedBy}: FormFieldOptions = {}) => {
    const form = useContext(FormContext);
    if (form === null) {
        throw new Error('useFormField must be used inside a MoodleForm');
    }

    const {register, unregister, getFieldState, formState} = useFormContext();
    const {registry, id} = form;
    useEffect(() => {
        registry.add(name);
        return () => {
            registry.remove(name);
            // A field which is removed from the form must not be submitted.
            unregister(name);
        };
    }, [registry, unregister, name]);

    const {error} = getFieldState(name, formState);
    const errorId = `${id}_field_${name.replaceAll(/\W+/gu, '_')}_error`;
    const describedByIds = [describedBy, error ? errorId : undefined].filter(Boolean).join(' ');

    return {
        registration: register(name, {value: defaultValue as never}),
        invalid: error !== undefined,
        message: error?.message,
        // For fields which draw their own input and message: `inputProps` goes on the input and `errorProps` on the
        // message, so assistive technology knows the input is invalid and reads the message with it.
        inputProps: {
            'aria-invalid': error ? true as const : undefined,
            'aria-describedby': describedByIds === '' ? undefined : describedByIds,
        },
        errorProps: {id: errorId, role: 'alert' as const},
    };
};
