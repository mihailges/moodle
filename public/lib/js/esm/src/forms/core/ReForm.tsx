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
 * @module     core/forms/core/ReForm
 * @copyright  2026 Mihail Geshoski <mihailgesoski@gmail.com>
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {
    Suspense,
    use,
    useCallback,
    useEffect,
    useId,
    useMemo,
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
import {ActionGroup} from './ActionGroup';
import {FieldRegistry} from './FieldRegistry';
import {FormContext, type ActionRequest} from './formContext';
import {isFormValidationError} from './FormValidationError';
import String from '@moodle/lms/core/String';
import {getString} from '@moodle/lms/core/stringUtils';

/** What happens when the form is submitted. */
export type FormSubmit<P, S> = {
    /** Saves the payload. Throw a FormValidationError when the server rejects the data. */
    action: (payload: P) => Promise<S>;
    /** Called with the saved record once the save succeeded, and the name of the button which saved it, if it has one. */
    onSuccess?: (saved: S, used?: string) => void;
    /** The text of the button. Defaults to the Save string. */
    label?: string;
};

/**
 * The props of ReForm.
 *
 * V is the shape of the form values, P of the payload which is loaded and saved, and S of the saved record.
 */
export type ReFormProps<V extends FieldValues, P, S> = {
    /** Loads the record a form edits. The form shows loading, then starts from the record. */
    load?: () => Promise<P>;
    /** What the submit button does, and what the form's ActionButtons do unless they bring their own action. */
    submit?: FormSubmit<P, S>;
    /** Called when the form becomes dirty (the user changed it) or clean again (it was saved or cancelled). */
    onDirtyChange?: (dirty: boolean) => void;
    /** The cancel button, with the text it shows (defaults to the Cancel string). It first resets the form to its loaded record. */
    cancel?: {action: () => void; label?: string};
    /** Converts a loaded or saved payload to form values. Only needed when their shape differs. */
    toForm?: (payload: P) => V;
    /** Converts the form values to the payload to save. Only needed when their shape differs. */
    toPayload?: (values: V) => P;
    /** Renames a server error path. By default it is matched to the field with that name, or the closest one. */
    mapErrorPath?: (path: string) => string;
    /**
     * The id of the form element. A button outside the form, such as the footer of a modal which the page owns,
     * submits the form with `form="<id>"`. It must be unique on the page. Defaults to a generated one.
     */
    id?: string;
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
 * Whether the value is an object with named properties, not an array or a class instance.
 *
 * @param value Any value.
 * @returns True for a plain object.
 */
const isPlainObject = (value: unknown): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null && Object.getPrototypeOf(value) === Object.prototype;

/**
 * Lays what a save returned over the values which were saved. A save which returns only part of the record,
 * such as its ID, keeps the other values.
 *
 * @param base The values which were saved.
 * @param patch The values which the save returned. Properties which are undefined are ignored.
 * @returns The merged values.
 */
const mergeValues = (base: unknown, patch: unknown): unknown => {
    if (!isPlainObject(base) || !isPlainObject(patch)) {
        return patch ?? base;
    }

    const merged: Record<string, unknown> = {...base};
    for (const [key, value] of Object.entries(patch)) {
        if (value !== undefined) {
            merged[key] = mergeValues(base[key], value);
        }
    }

    return merged;
};

/**
 * Renders a form from its fields (children) and owns the shared work: loading, saving and showing server errors.
 *
 * This is experimental: it is internal and has no backwards compatibility promise.
 *
 * @param props The load, submit and cancel behaviour, the value mappers, and the fields of the form.
 * @returns The form, or its loading or load failure state.
 */
export function ReForm<V extends FieldValues, P = V, S = P>(props: ReFormProps<V, P, S>) {
    const {load, submit, cancel, onDirtyChange, mapErrorPath = identity, children} = props;
    // Without converters the form values and the payload have the same shape, which the types cannot express.
    const toForm = props.toForm ?? identity as unknown as (payload: P) => V;
    const toPayload = props.toPayload ?? identity as unknown as (values: V) => P;
    const form = useForm<V>({mode: 'onTouched'});
    const {reset, setError, setFocus, handleSubmit, watch, formState: {isSubmitting, isDirty}} = form;
    const generatedId = useId();
    const formId = props.id ?? generatedId;
    const formElement = useRef<HTMLFormElement>(null);

    const registry = useRef(new FieldRegistry()).current;
    const [status, setStatus] = useState<Status>(load === undefined ? 'ready' : 'loading');
    // The messages of a failed load or save which belong to no field.
    const [errors, setErrors] = useState<string[]>([]);
    const [saved, setSaved] = useState(false);
    const saving = useRef(false);
    // Which button the running submit comes from. A button sets it when it is pressed, and the submit takes it.
    const pending = useRef<ActionRequest>(undefined);
    const [active, setActive] = useState<string>();
    // How many ActionButtons the form has: with any, the default buttons are not shown.
    const [customActions, setCustomActions] = useState(0);
    const prepare = useCallback((request: ActionRequest) => {
        pending.current = request;
    }, []);
    const register = useCallback(() => {
        setCustomActions(count => count + 1);
        return () => {
            setCustomActions(count => count - 1);
        };
    }, []);
    const actions = useMemo(
        () => ({
            busy: isSubmitting,
            active,
            prepare,
            register,
        }),
        [isSubmitting, active, prepare, register],
    );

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

    const reportedDirty = useRef(false);
    useEffect(() => {
        if (reportedDirty.current === isDirty) {
            return;
        }

        reportedDirty.current = isDirty;
        onDirtyChange?.(isDirty);
    }, [isDirty, onDirtyChange]);

    // The message of a saved form no longer applies once the user changes it again.
    // A form which creates a record is dirty from its first edit, so only a change made by the user counts.
    useEffect(() => {
        const subscription = watch((_values, {type}) => {
            if (type === 'change') {
                setSaved(false);
            }
        });
        return () => {
            subscription.unsubscribe();
        };
    }, [watch]);

    if (status === 'loading') {
        return <p role='status'><String identifier='loading' /></p>;
    }

    if (status === 'loadfailed') {
        return <div role='alert' className='alert alert-danger'>{errors[0]}</div>;
    }

    const onSubmit = async (values: V) => {
        const request = pending.current;
        pending.current = undefined;
        const action = (request?.action ?? submit?.action) as ((payload: P) => Promise<S>) | undefined;
        // Pressing Enter in a field submits again while a save is running, even though the button is inert.
        if (!action || saving.current) {
            return;
        }

        saving.current = true;
        setActive(request?.name);
        setErrors([]);
        setSaved(false);
        registry.submitted();
        try {
            const result = await action(toPayload(values));
            // The saved record becomes the clean baseline of a form which edits one.
            // A form which creates one keeps what was entered, so saving again does not look like an edit.
            if (load !== undefined) {
                reset(result === undefined || result === null ? values : mergeValues(values, toForm(result as unknown as P)) as V);
            }

            setSaved(true);
            const onSuccess = (request?.onSuccess ?? submit?.onSuccess) as ((saved: S, used?: string) => void) | undefined;
            onSuccess?.(result, request?.name);
        } catch (error) {
            if (!isFormValidationError(error)) {
                setErrors([await describeFailure(error)]);
                return;
            }

            // An error on no registered field must not be lost, so it is listed with the form's errors.
            const unmatched = [...error.formErrors];
            const invalidFields = new Set<string>();
            for (const [path, messages] of Object.entries(error.fieldErrors)) {
                const field = registry.resolve(mapErrorPath(path)) as Path<V> | null;
                if (field === null) {
                    unmatched.push(...messages);
                } else {
                    setError(field, {type: 'server', message: messages.join(' ')});
                    invalidFields.add(field);
                }
            }

            setErrors(unmatched);
            // The first invalid field of the form gets the focus, whatever the order of the server's errors.
            const firstInDocument = [...formElement.current?.elements ?? []]
                .find(element => invalidFields.has((element as HTMLInputElement).name));
            if (firstInDocument instanceof HTMLElement) {
                firstInDocument.focus();
            } else if (invalidFields.size > 0) {
                setFocus([...invalidFields][0] as Path<V>);
            }
        } finally {
            saving.current = false;
            setActive(undefined);
        }
    };

    return (
        <FormProvider {...form}>
            <FormContext.Provider value={{registry, id: formId, actions}}>
                <form
                    ref={formElement}
                    id={formId}
                    className='mform'
                    noValidate
                    onSubmit={event => {
                        // A submit which fails validation never reaches onSubmit, so the button it came from is forgotten here.
                        void handleSubmit(onSubmit, () => {
                            pending.current = undefined;
                        })(event);
                    }}
                >
                    {errors.length > 0 && (
                        <div role='alert' className='alert alert-danger'>
                            {errors.map((message, index) => <p key={index} className='mb-0'>{message}</p>)}
                        </div>
                    )}
                    {children}
                    <div role='status' className='visually-hidden'>
                        {isSubmitting && <String identifier='saving' component='form' />}
                        {saved && !isSubmitting && <String identifier='changessaved' />}
                    </div>
                    {customActions === 0 && (submit !== undefined || cancel !== undefined) && (
                        <Suspense fallback={null}>
                            <ActionGroup>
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
                                    <FormButton type='button' identifier='cancel' label={cancel.label} onClick={() => {
                                        // Back to the loaded record, so the form is clean again if the host keeps it open.
                                        reset();
                                        cancel.action();
                                    }} />
                                )}
                            </ActionGroup>
                        </Suspense>
                    )}
                </form>
            </FormContext.Provider>
        </FormProvider>
    );
}
