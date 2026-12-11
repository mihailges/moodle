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
    useEffect,
    useRef,
    useState,
    type MouseEvent,
    type ReactNode,
} from 'react';
import {
    useForm,
    FormProvider,
    type DefaultValues,
    type FieldValues,
    type Path,
} from 'react-hook-form';
import {Button} from '@moodlehq/design-system';
import {FieldRegistry} from './FieldRegistry';
import {FieldRegistryContext} from './formContext';
import {isFormValidationError} from './FormValidationError';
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

/** The language strings the form shows. */
type Strings = {
    save: string;
    cancel: string;
    loading: string;
    saved: string;
    unknownerror: string;
    accessdenied: string;
};

/**
 * The message to show for a failed request: a 403 is a permission problem, anything else shows the error's message.
 *
 * @param error The caught value.
 * @param strings The language strings.
 * @returns The message.
 */
const describeFailure = (error: unknown, strings: Strings): string => {
    if ((error as {status?: number} | null)?.status === 403) {
        return strings.accessdenied;
    }

    return error instanceof Error && error.message !== '' ? error.message : strings.unknownerror;
};

/**
 * The default mapErrorPath: the server's path is the field's path.
 *
 * @param path The dotted path of the error.
 * @returns The same path.
 */
const keepPath = (path: string): string => path;

/**
 * Applies an optional conversion, or passes the value through when the two shapes are the same.
 *
 * @param convert The conversion, if the shapes differ.
 * @param value The value to convert.
 * @returns The converted value.
 */
const asValue = <A, B>(convert: ((value: A) => B) | undefined, value: A): B =>
    (convert === undefined ? value as unknown as B : convert(value));

/**
 * Renders a form from its fields (children) and owns the shared work: loading, saving and showing server errors.
 *
 * This is experimental: it is internal and has no backwards compatibility promise.
 *
 * @param props The load, submit and cancel behaviour, the value mappers, and the fields of the form.
 * @returns The form, or its loading or load failure state.
 */
export function MoodleForm<V extends FieldValues, P = V, S = P>(props: MoodleFormProps<V, P, S>) {
    const {load, submit, cancel, toForm, toPayload, mapErrorPath = keepPath, children} = props;
    const form = useForm<V>({mode: 'onTouched', shouldFocusError: false});
    const {reset, setError, handleSubmit, formState: {isSubmitting, isDirty}} = form;

    const registry = useRef(new FieldRegistry()).current;
    const [status, setStatus] = useState<Status>(load === undefined ? 'ready' : 'loading');
    // The messages of a rejected save which belong to no field.
    const [formErrors, setFormErrors] = useState<string[]>([]);
    // A failed request, described when rendering so the message uses the language strings once they have loaded.
    const [failure, setFailure] = useState<{error: unknown} | null>(null);
    const [saved, setSaved] = useState(false);
    const saving = useRef(false);
    // Null until the language strings have loaded: the form shows nothing rather than text in the wrong language.
    const [strings, setStrings] = useState<Strings | null>(null);

    useEffect(() => {
        // A string which cannot be fetched shows as Moodle's `[[identifier,component]]`, without affecting the others.
        const fetchString = async (identifier: string, component = 'core') =>
            getString(identifier, component).catch(() => `[[${identifier},${component}]]`);

        void Promise.all([
            fetchString('save'),
            fetchString('cancel'),
            fetchString('loading'),
            fetchString('changessaved'),
            fetchString('unknownerror'),
            fetchString('accessdenied', 'admin'),
        ])
            .then(([save, cancelLabel, loading, savedLabel, unknownerror, accessdenied]) => {
                setStrings({
                    save, cancel: cancelLabel, loading, saved: savedLabel, unknownerror, accessdenied,
                });
            });
    }, []);

    const asForm = (payload: P) => asValue<P, V>(toForm, payload);
    const asPayload = (values: V) => asValue<V, P>(toPayload, values);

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
                reset(asForm(record));
                setStatus('ready');
            })
            .catch((error: unknown) => {
                if (cancelled) {
                    return;
                }

                setFailure({error});
                setStatus('loadfailed');
            });
        return () => {
            cancelled = true;
        };
    // Load once: later changes of the props must not discard what the user typed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // After a failed save the first invalid field gets the focus. The errors render over a few updates,
    // so this keeps looking after each render until it finds one.
    const formElement = useRef<HTMLFormElement>(null);
    const focusPending = useRef(false);
    const focusTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
    const focusFirstInvalid = () => {
        focusPending.current = true;
        clearTimeout(focusTimer.current);
        focusTimer.current = setTimeout(() => {
            focusPending.current = false;
        }, 500);
    };

    useEffect(() => () => {
        clearTimeout(focusTimer.current);
    }, []);

    // The message of a saved form no longer applies once the user changes it again.
    useEffect(() => {
        if (isDirty) {
            setSaved(false);
        }
    }, [isDirty]);
    useEffect(() => {
        if (!focusPending.current) {
            return;
        }

        const invalid = formElement.current?.querySelector<HTMLElement>('[aria-invalid="true"], [data-invalid]');
        if (invalid) {
            focusPending.current = false;
            invalid.focus();
        }
    });

    if (strings === null) {
        return null;
    }

    if (status === 'loading') {
        return <p role='status'>{strings.loading}</p>;
    }

    if (status === 'loadfailed') {
        return <div role='alert' className='alert alert-danger'>{describeFailure(failure?.error, strings)}</div>;
    }

    const onSubmit = async (values: V) => {
        // Pressing Enter in a field submits again while a save is running, even though the button is inert.
        if (!submit || saving.current) {
            return;
        }

        saving.current = true;
        setFormErrors([]);
        setFailure(null);
        setSaved(false);
        try {
            const result = await submit.action(asPayload(values));
            // The saved record becomes the clean baseline of a form which edits one.
            // A form which creates one keeps what was entered, so saving again does not look like an edit.
            if (load !== undefined) {
                reset(result === undefined || result === null ? values : asForm(result as unknown as P));
            }

            setSaved(true);
            submit.onSuccess?.(result);
        } catch (error) {
            if (!isFormValidationError(error)) {
                setFailure({error});
                return;
            }

            // An error on no registered field must not be lost, so it is listed with the form's errors.
            const unmatched = [...error.formErrors];
            for (const [path, messages] of Object.entries(error.fieldErrors)) {
                const field = registry.resolve(mapErrorPath(path));
                if (field === null) {
                    unmatched.push(...messages);
                } else {
                    setError(field as Path<V>, {type: 'server', message: messages.join(' ')});
                }
            }

            setFormErrors(unmatched);
            focusFirstInvalid();
        } finally {
            saving.current = false;
        }
    };

    const alerts = failure ? [describeFailure(failure.error, strings), ...formErrors] : formErrors;

    return (
        <FormProvider {...form}>
            <FieldRegistryContext.Provider value={registry}>
                <form
                    ref={formElement}
                    className='mform'
                    noValidate
                    onSubmit={event => {
                        void handleSubmit(onSubmit, focusFirstInvalid)(event);
                    }}
                >
                    {alerts.length > 0 && (
                        <div role='alert' className='alert alert-danger'>
                            {alerts.map((message, index) => <p key={index} className='mb-0'>{message}</p>)}
                        </div>
                    )}
                    {children}
                    <div role='status' className='visually-hidden'>{saved ? strings.saved : ''}</div>
                    {(submit !== undefined || cancel !== undefined) && (
                        <div className='d-flex gap-2 mt-4'>
                            {submit && (
                                <Button
                                    type='submit'
                                    label={submit.label ?? strings.save}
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
                                <Button type='button' label={cancel.label ?? strings.cancel} onClick={cancel.action} />
                            )}
                        </div>
                    )}
                </form>
            </FieldRegistryContext.Provider>
        </FormProvider>
    );
}
