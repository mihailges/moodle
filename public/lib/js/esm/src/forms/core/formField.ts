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

import {useContext, useEffect, useRef} from 'react';
import {useController, useFormContext} from 'react-hook-form';
import {FormContext, type FormContextValue} from './formContext';
import type {FieldErrorResolver} from './FieldRegistry';

/** The options of useFormField and useControlledFormField. */
export type FormFieldOptions = {
    /** The value the field starts with. A value the form already has for it, such as one loaded, takes precedence. */
    defaultValue?: unknown;
    /** The ID of an element, such as a hint, which describes the input. It is kept when an error is added. */
    describedBy?: string;
};

/**
 * The form a field is in.
 *
 * @returns What the form gives its fields.
 */
const useFieldForm = (): FormContextValue => {
    const form = useContext(FormContext);
    if (form === null) {
        throw new Error('A form field must be used inside a ReForm');
    }

    return form;
};

/**
 * Lists the field in the registry of its form while it is rendered.
 *
 * @param form What the form gives its fields.
 * @param name The dotted path of the field in the form values.
 * @param unregister Removes the field's value from the form, when the field is removed from it.
 */
const useRegistered = (form: FormContextValue, name: string, unregister?: (name: string) => void) => {
    const {registry} = form;
    useEffect(() => {
        registry.add(name);
        return () => {
            registry.remove(name);
            unregister?.(name);
        };
    }, [registry, name, unregister]);
};

/**
 * The ARIA props which tie an input to its error message.
 *
 * The message has no live region of its own: with several errors at once, each would be announced over the others.
 * The form moves focus to the first invalid field, where the input is read with the message it is described by,
 * and the form shows the errors which belong to no field.
 *
 * @param form What the form gives its fields.
 * @param name The dotted path of the field in the form values.
 * @param hasError Whether the field is invalid.
 * @param describedBy The ID of an element which describes the input.
 * @returns The ID for the input, and the props for the input and for the message.
 */
const describeError = (form: FormContextValue, name: string, hasError: boolean, describedBy?: string) => {
    const id = `${form.id}_field_${name.replaceAll(/\W+/gu, '_')}`;
    const errorId = `${id}_error`;
    const describedByIds = [describedBy, hasError ? errorId : undefined].filter(Boolean).join(' ');
    // Left out when there is nothing to say, so an attribute which the field sets itself is not overwritten by the spread.
    const inputProps: {'aria-invalid'?: true; 'aria-describedby'?: string} = {};
    if (hasError) {
        inputProps['aria-invalid'] = true;
    }

    if (describedByIds !== '') {
        inputProps['aria-describedby'] = describedByIds;
    }

    return {
        // For fields which draw their own input and message: `inputProps` goes on the input and `errorProps` on the
        // message, so assistive technology knows the input is invalid and reads the message with it.
        // `id` is for the input and the `htmlFor` of its label: unlike the field name, it is unique on a page with several forms.
        id,
        inputProps,
        errorProps: {id: errorId},
    };
};

/**
 * The building block for form fields which render a native input: registers the field with the form and reports
 * its error state, so a field only has to render its element with the result.
 *
 * @param name The dotted path of the field in the form values.
 * @param options The default value of the field, and the element which describes it.
 * @returns The registration to spread on the input, and the error state with its ARIA props.
 */
export const useFormField = (name: string, {defaultValue, describedBy}: FormFieldOptions = {}) => {
    const form = useFieldForm();
    const {register, unregister, getFieldState, formState} = useFormContext();
    // A field which is removed from the form must not be submitted.
    useRegistered(form, name, unregister);

    const {error} = getFieldState(name, formState);
    return {
        registration: register(name, {value: defaultValue as never}),
        invalid: error !== undefined,
        message: error?.message,
        ...describeError(form, name, error !== undefined, describedBy),
    };
};

/**
 * The building block for form fields which are not a native input, such as a number with an "Unlimited" checkbox
 * or a list of tags. The field renders its own controls from `value` and calls `onChange` with the new value,
 * whatever its shape.
 *
 * @param name The dotted path of the field in the form values.
 * @param options The default value of the field, and the element which describes it.
 * @returns The value and the handlers of the field, and the error state with its ARIA props.
 */
export const useControlledFormField = <T = unknown>(name: string, {defaultValue, describedBy}: FormFieldOptions = {}) => {
    const form = useFieldForm();
    const {field, fieldState} = useController({name, defaultValue: defaultValue as never, shouldUnregister: true});
    useRegistered(form, name);

    return {
        value: field.value as T,
        onChange(value: T) {
            field.onChange(value);
        },
        onBlur: field.onBlur,
        // Spread `name` and `ref` on the field's focusable element, so the form can focus it after a failed submit.
        name: field.name,
        ref: field.ref,
        invalid: fieldState.error !== undefined,
        message: fieldState.error?.message,
        ...describeError(form, name, fieldState.error !== undefined, describedBy),
    };
};

/**
 * For fields which place the server errors below their own name, such as a list which shows the error of
 * `redirecturis.1` on one of its rows: registers the field with the form with a resolver.
 * The form tells the resolver when a submit starts, for the field to note the rows it had then,
 * and asks it where an error below the field's name goes when the response arrives.
 *
 * @param name The dotted path of the field in the form values.
 * @param resolver How the field places the errors below its name. It may change between renders.
 */
export const useFieldErrorResolver = (name: string, resolver: FieldErrorResolver) => {
    const {registry} = useFieldForm();
    const latest = useRef(resolver);
    latest.current = resolver;

    useEffect(() => {
        const stable: FieldErrorResolver = {
            submitted() {
                latest.current.submitted?.();
            },
            resolve: path => latest.current.resolve(path),
        };
        registry.add(name, stable);
        return () => {
            registry.remove(name, stable);
        };
    }, [registry, name]);
};
