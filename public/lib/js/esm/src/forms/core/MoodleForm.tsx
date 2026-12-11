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
 * The form container of the Moodle forms system.
 *
 * @module     core/forms/core/MoodleForm
 * @copyright  2026 Mihail Geshoski <mihailgesoski@gmail.com>
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {
    Suspense,
    use,
    useEffect,
    useRef,
    useState,
    type MouseEvent,
    type ReactNode,
} from 'react';
import {
    useForm,
    FormProvider,
    type FieldValues,
    type Path,
} from 'react-hook-form';
import {Button} from '@moodlehq/design-system';
import {FieldRegistry} from './FieldRegistry';
import {FieldRegistryContext} from './formContext';
import {isFormValidationError} from './FormValidationError';
import String from '@moodle/lms/core/String';
import {getString} from '@moodle/lms/core/stringUtils';

/** What happens when the form is submitted. */
export type FormSubmit<P, S> = {
    /** Saves the payload. Throw a FormValidationError when the server rejects the data. */
    action: (payload: P) => Promise<S>;
    /** Called with the saved record once the save succeeded. */
    onSuccess?: (saved: S) => void;
    /** The text of the button. Defaults to the Save string. */
    label?: string;
};

/**
 * The props of MoodleForm.
 *
 * V is the shape of the form values, P of the payload which is loaded and saved, and S of the saved record.
 */
export type MoodleFormProps<V extends FieldValues, P, S> = {
    /** Loads the record a form edits. The form shows loading, then starts from the record. */
    load?: () => Promise<P>;
    /** The submit button. Without it the form has no submit button. */
    submit?: FormSubmit<P, S>;
    /** The cancel button, with the text it shows (defaults to the Cancel string). */
    cancel?: {action: () => void; label?: string};
    /** Converts a loaded or saved payload to form values. Only needed when their shape differs. */
    toForm?: (payload: P) => V;
    /** Converts the form values to the payload to save. Only needed when their shape differs. */
    toPayload?: (values: V) => P;
    /** Renames a server error path. By default it is matched to the field with that name, or the closest one. */
    mapErrorPath?: (path: string) => string;
    /** The fields of the form. */
    children: ReactNode;
};

/** Whether the record is still loading, the form can be used, or the load failed. */
type Status = 'loading' | 'ready' | 'loadfailed';

/**
 * The message of a failed request: a 403 is a permission problem, anything else shows the error's message.
 *
 * @param error The error thrown by the failed request.
 * @returns The translated message.
 */
const describeFailure = async (error: unknown): Promise<string> => {
    if ((error as {status?: number} | null)?.status === 403) {
        return getString('accessdenied', 'admin');
    }

    return error instanceof Error && error.message !== '' ? error.message : getString('unknownerror');
};

/** The props of FormButton. */
type ButtonProps = {
    type: 'submit' | 'button';
    identifier: string;
    label?: string;
    variant?: string;
    'aria-disabled'?: boolean;
    onClick?: (event: MouseEvent) => void;
};

/**
 * A button whose text is the given label, or else a language string which is only fetched then.
 * It suspends until the string is known, so it needs a Suspense boundary.
 *
 * @param props The component props.
 * @param props.label The text of the button, if the form defines it.
 * @param props.identifier The language string used when the form defines no label.
 * @param props.rest The remaining props of the button.
 * @returns The button with its text.
 */
function FormButton({label, identifier, ...rest}: ButtonProps) {
    // Only a button without a label suspends to fetch its string.
    return <Button label={label ?? use(getString(identifier))} {...rest} />;
}

/**
 * The default for mapErrorPath, toForm and toPayload: the value is used as it is.
 *
 * @param value Any value.
 * @returns The same value.
 */
function identity<T>(value: T): T {
    return value;
}

/**
 * Renders a form from its fields (children) and owns the shared work: loading, saving and showing server errors.
 *
 * This is experimental: it is internal and has no backwards compatibility promise.
 *
 * @param props The load, submit and cancel behaviour, the value mappers, and the fields of the form.
 * @returns The form, or its loading or load failure state.
 */
export function MoodleForm<V extends FieldValues, P = V, S = P>(props: MoodleFormProps<V, P, S>) {
    const {load, submit, cancel, mapErrorPath = identity, children} = props;
    // Without converters the form values and the payload have the same shape, which the types cannot express.
    const toForm = props.toForm ?? identity as unknown as (payload: P) => V;
    const toPayload = props.toPayload ?? identity as unknown as (values: V) => P;
    const form = useForm<V>({mode: 'onTouched'});
    const {reset, setError, setFocus, handleSubmit, formState: {isSubmitting, isDirty}} = form;

    const registry = useRef(new FieldRegistry()).current;
    const [status, setStatus] = useState<Status>(load === undefined ? 'ready' : 'loading');
    // The messages of a failed load or save which belong to no field.
    const [errors, setErrors] = useState<string[]>([]);
    const [saved, setSaved] = useState(false);
    const saving = useRef(false);

    useEffect(() => {
        if (load === undefined) {
            return;
        }

        let cancelled = false;
        setStatus('loading');
        load()
            .then(record => {
                if (cancelled) {
                    return;
                }

                // Fields the record lacks take their own defaultValue when they render.
                reset(toForm(record));
                setStatus('ready');
            })
            .catch(async (error: unknown) => {
                if (cancelled) {
                    return;
                }

                const message = await describeFailure(error);
                if (cancelled) {
                    return;
                }

                setErrors([message]);
                setStatus('loadfailed');
            });
        return () => {
            cancelled = true;
        };
    // Load once: later changes of the props must not discard what the user typed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // The message of a saved form no longer applies once the user changes it again.
    useEffect(() => {
        if (isDirty) {
            setSaved(false);
        }
    }, [isDirty]);

    if (status === 'loading') {
        return <p role='status'><String identifier='loading' /></p>;
    }

    if (status === 'loadfailed') {
        return <div role='alert' className='alert alert-danger'>{errors[0]}</div>;
    }

    const onSubmit = async (values: V) => {
        // Pressing Enter in a field submits again while a save is running, even though the button is inert.
        if (!submit || saving.current) {
            return;
        }

        saving.current = true;
        setErrors([]);
        setSaved(false);
        try {
            const result = await submit.action(toPayload(values));
            // The saved record becomes the clean baseline of a form which edits one.
            // A form which creates one keeps what was entered, so saving again does not look like an edit.
            if (load !== undefined) {
                reset(result === undefined || result === null ? values : toForm(result as unknown as P));
            }

            setSaved(true);
            submit.onSuccess?.(result);
        } catch (error) {
            if (!isFormValidationError(error)) {
                setErrors([await describeFailure(error)]);
                return;
            }

            // An error on no registered field must not be lost, so it is listed with the form's errors.
            const unmatched = [...error.formErrors];
            let firstField: Path<V> | undefined;
            for (const [path, messages] of Object.entries(error.fieldErrors)) {
                const field = registry.resolve(mapErrorPath(path)) as Path<V> | null;
                if (field === null) {
                    unmatched.push(...messages);
                } else {
                    setError(field, {type: 'server', message: messages.join(' ')});
                    firstField ??= field;
                }
            }

            setErrors(unmatched);
            if (firstField !== undefined) {
                setFocus(firstField);
            }
        } finally {
            saving.current = false;
        }
    };

    return (
        <FormProvider {...form}>
            <FieldRegistryContext.Provider value={registry}>
                <form
                    className='mform'
                    noValidate
                    onSubmit={event => {
                        void handleSubmit(onSubmit)(event);
                    }}
                >
                    {errors.length > 0 && (
                        <div role='alert' className='alert alert-danger'>
                            {errors.map((message, index) => <p key={index} className='mb-0'>{message}</p>)}
                        </div>
                    )}
                    {children}
                    <div role='status' className='visually-hidden'>{saved && <String identifier='changessaved' />}</div>
                    {(submit !== undefined || cancel !== undefined) && (
                        <Suspense fallback={null}>
                            <div className='d-flex gap-2 mt-4'>
                                {submit && (
                                    <FormButton
                                        type='submit'
                                        identifier='save'
                                        // Without a label, FormButton shows the Save string.
                                        label={submit.label}
                                        variant='primary'
                                        // Not `disabled`, so a keyboard user's focus stays on the button while the form saves.
                                        aria-disabled={isSubmitting ? true : undefined}
                                        onClick={(event: MouseEvent) => {
                                            if (isSubmitting) {
                                                event.preventDefault();
                                            }
                                        }}
                                    />
                                )}
                                {cancel && (
                                    // Without a label, FormButton shows the Cancel string.
                                    <FormButton type='button' identifier='cancel' label={cancel.label} onClick={cancel.action} />
                                )}
                            </div>
                        </Suspense>
                    )}
                </form>
            </FieldRegistryContext.Provider>
        </FormProvider>
    );
}
