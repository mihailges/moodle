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
 * Tests for core/forms ReForm: loading, saving and the display of server errors.
 *
 * @copyright  2026 Mihail Geshoski <mihailgesoski@gmail.com>
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {useRef, useState} from 'react';
import {createPortal} from 'react-dom';
import {render as renderUi, screen, waitFor, fireEvent, act} from '@testing-library/react';
import {ReForm, ActionButton, ActionGroup, useFormDirty, FormValidationError, useFormField, useControlledFormField, useFieldErrorResolver} from '@moodle/lms/core/forms';

// @moodlehq/design-system is ESM only; stand in minimal markup for the Button.
jest.mock('@moodlehq/design-system', () => ({
    Button: ({label, variant, ...rest}: any) => <button {...rest}>{label}</button>,
}), {virtual: true});

// The only field of these tests: the real fields are not part of the container.
const TestField = ({name, label}: {name: string; label: string}) => {
    const {id, registration, invalid, message, inputProps, errorProps} = useFormField(name, {defaultValue: ''});
    return (
        <div>
            <label htmlFor={id}>{label}</label>
            <input id={id} {...registration} {...inputProps} />
            {invalid && <span {...errorProps}>{message}</span>}
        </div>
    );
};

type Values = {name: string; email: string};

const render = async(ui: React.ReactElement) => {
    await act(async() => {
        renderUi(ui);
    });
};
const type = (el: HTMLElement, value: string) => fireEvent.change(el, {target: {value}});
const save = async() => {
    await act(async() => {
        fireEvent.click(screen.getByRole('button', {name: 'Save'}));
    });
};

const renderForm = async(props: Record<string, unknown> = {}) => {
    await render(
        <ReForm<Values> {...(props as any)}>
            <TestField name="name" label="Name" />
            <TestField name="email" label="Email" />
        </ReForm>,
    );
};

const httpError = (status: number, message: string) => Object.assign(new Error(message), {status});

describe('core/forms ReForm', () => {
    beforeEach(() => {
        mockString('save', 'core', 'Save');
        mockString('cancel', 'core', 'Cancel');
        mockString('loading', 'core', 'Loading');
        mockString('changessaved', 'core', 'Changes saved');
        mockString('unknownerror', 'core', 'Unknown error');
        mockString('accessdenied', 'admin', 'Access denied');
    });

    it('does not fetch the strings of the buttons when the form gives their labels', async() => {
        mockPendingString('save', 'core');
        mockPendingString('cancel', 'core');
        await renderForm({submit: {action: jest.fn(), label: 'Go'}, cancel: {action: jest.fn(), label: 'Stop'}});
        expect(screen.getByRole('button', {name: 'Go'})).not.toBeNull();
        expect(screen.getByRole('button', {name: 'Stop'})).not.toBeNull();
    });

    it('shows an announced loading state, then the loaded record', async() => {
        let resolve: (value: unknown) => void = () => undefined;
        const load = jest.fn(async() => new Promise((r) => {
            resolve = r;
        }));
        await renderForm({load});
        expect(screen.getByRole('status').textContent).toBe('Loading');

        await act(async() => resolve({name: 'loaded', email: ''}));
        expect((screen.getByLabelText('Name') as HTMLInputElement).value).toBe('loaded');
    });

    it('shows an alert when the record cannot be loaded', async() => {
        await renderForm({load: async() => Promise.reject(httpError(403, 'No'))});
        expect(screen.getByRole('alert').textContent).toBe('Access denied');

        await renderForm({load: async() => Promise.reject(new Error('Gone'))});
        expect(screen.getAllByRole('alert').map((a) => a.textContent)).toContain('Gone');
    });

    it('submits the whole form, converted by toPayload, and reports success', async() => {
        const action = jest.fn(async() => Promise.resolve({name: 'new', email: 'b'}));
        const onSuccess = jest.fn();
        await renderForm({
            load: async() => ({name: 'a', email: 'b'}),
            submit: {action, onSuccess},
            toForm: (p: Values) => p,
            toPayload: ({name}: Values) => ({name}),
        });
        type(screen.getByLabelText('Name'), 'new');
        await save();

        expect(action).toHaveBeenCalledWith({name: 'new'});
        expect(onSuccess).toHaveBeenCalledWith({name: 'new', email: 'b'}, undefined);
        expect(screen.getByRole('status').textContent).toBe('Changes saved');
    });

    it('starts the next change from the saved record of an edit form only', async() => {
        const action = jest.fn(async() => Promise.resolve({name: 'saved', email: ''}));
        await renderForm({load: async() => ({name: 'a', email: ''}), submit: {action}});
        await save();
        expect((screen.getByLabelText('Name') as HTMLInputElement).value).toBe('saved');
    });

    it('keeps what was entered after a create form is saved', async() => {
        const action = jest.fn(async() => Promise.resolve({name: 'server', email: ''}));
        await renderForm({submit: {action}});
        type(screen.getByLabelText('Name'), 'typed');
        await save();

        expect((screen.getByLabelText('Name') as HTMLInputElement).value).toBe('typed');
    });

    it('converts the loaded record with toForm', async() => {
        await renderForm({
            load: async() => ({fullname: 'Ada', mail: 'ada@example.com'}),
            toForm: (p: {fullname: string; mail: string}) => ({name: p.fullname, email: p.mail}),
        });

        expect((screen.getByLabelText('Name') as HTMLInputElement).value).toBe('Ada');
        expect((screen.getByLabelText('Email') as HTMLInputElement).value).toBe('ada@example.com');
    });

    it('announces the save until the form is changed again', async() => {
        await renderForm({submit: {action: jest.fn(async() => Promise.resolve({}))}, load: async() => ({name: '', email: ''})});
        await save();
        expect(screen.getByRole('status').textContent).toBe('Changes saved');

        type(screen.getByLabelText('Name'), 'more');
        await waitFor(() => expect(screen.getByRole('status').textContent).toBe(''));
    });

    it('does not save again while a save is running', async() => {
        let resolve: (value: unknown) => void = () => undefined;
        const action = jest.fn(async() => new Promise((r) => {
            resolve = r;
        }));
        await renderForm({submit: {action}});
        await save();
        await save();
        expect(action).toHaveBeenCalledTimes(1);
        expect(screen.getByRole('button', {name: 'Save'}).getAttribute('aria-disabled')).toBe('true');

        await act(async() => resolve({}));
    });

    it('places a 422 on its field, mapping the path, and focuses the field', async() => {
        const action = jest.fn(async() => Promise.reject(new FormValidationError({'user.mail': ['Invalid email']})));
        await renderForm({submit: {action}, mapErrorPath: (path: string) => path.replace('user.mail', 'email')});
        await save();

        const input = screen.getByLabelText('Email');
        const message = screen.getByText('Invalid email');
        expect(input.getAttribute('aria-invalid')).toBe('true');
        expect(input.getAttribute('aria-describedby')).toBe(message.id);
        await waitFor(() => expect(document.activeElement).toBe(input));
    });

    it('does not announce each field error, which is read when its field is focused', async() => {
        const action = jest.fn(async() => Promise.reject(new FormValidationError({name: ['Bad name'], email: ['Bad email']})));
        await renderForm({submit: {action}});
        await save();

        expect(screen.getByText('Bad name').getAttribute('role')).toBeNull();
        expect(screen.getByText('Bad email').getAttribute('role')).toBeNull();
        expect(screen.queryByRole('alert')).toBeNull();
        expect(screen.getByLabelText('Name').getAttribute('aria-describedby')).toBe(screen.getByText('Bad name').id);
    });

    it('lists every error which is on no field, and the errors of the form', async() => {
        const action = jest.fn(async() => Promise.reject(new FormValidationError(
            {unknown: ['First'], other: ['Second']},
            ['Whole form'],
        )));
        await renderForm({submit: {action}});
        await save();

        const text = screen.getByRole('alert').textContent;
        expect(text).toContain('Whole form');
        expect(text).toContain('First');
        expect(text).toContain('Second');
    });

    it('shows the message of other failures, and a permission message for a 403', async() => {
        const action = jest.fn()
            .mockRejectedValueOnce(httpError(500, 'Server broke'))
            .mockRejectedValueOnce(httpError(400, 'Bad request'))
            .mockRejectedValueOnce(new TypeError('Failed to fetch'))
            .mockRejectedValueOnce('not an error')
            .mockRejectedValueOnce(httpError(403, 'Forbidden'));
        await renderForm({submit: {action}});

        await save();
        expect(screen.getByRole('alert').textContent).toBe('Server broke');
        await save();
        expect(screen.getByRole('alert').textContent).toBe('Bad request');
        await save();
        expect(screen.getByRole('alert').textContent).toBe('Failed to fetch');
        await save();
        expect(screen.getByRole('alert').textContent).toBe('Unknown error');
        await save();
        expect(screen.getByRole('alert').textContent).toBe('Access denied');
    });

    it('clears the errors of a previous attempt on the next save', async() => {
        const action = jest.fn()
            .mockRejectedValueOnce(httpError(500, 'Server broke'))
            .mockResolvedValueOnce({});
        await renderForm({submit: {action}});

        await save();
        await save();
        expect(screen.queryByText('Server broke')).toBeNull();
    });

    it('calls the cancel action', async() => {
        const cancel = jest.fn();
        await renderForm({submit: {action: jest.fn()}, cancel: {action: cancel}});
        fireEvent.click(screen.getByRole('button', {name: 'Cancel'}));

        expect(cancel).toHaveBeenCalledTimes(1);
    });

    it('stops announcing the save of a create form when the user changes it', async() => {
        await renderForm({submit: {action: jest.fn(async() => Promise.resolve({}))}});
        type(screen.getByLabelText('Name'), 'first');
        await save();
        expect(screen.getByRole('status').textContent).toBe('Changes saved');

        type(screen.getByLabelText('Name'), 'second');
        await waitFor(() => expect(screen.getByRole('status').textContent).toBe(''));
    });

    it('focuses the first invalid field of the form, not the first the server lists', async() => {
        const action = jest.fn(async() => Promise.reject(new FormValidationError({email: ['Bad'], name: ['Bad']})));
        await renderForm({submit: {action}});
        await save();

        await waitFor(() => expect(document.activeElement).toBe(screen.getByLabelText('Name')));
    });

    it('gives the fields of two forms with the same names different ids', async() => {
        const action = jest.fn(async() => Promise.reject(new FormValidationError({name: ['Bad']})));
        await render(
            <>
                <ReForm<Values> submit={{action, label: 'First'}}><TestField name="name" label="Name" /></ReForm>
                <ReForm<Values> submit={{action, label: 'Second'}}><TestField name="name" label="Name" /></ReForm>
            </>,
        );
        await act(async() => {
            fireEvent.click(screen.getByRole('button', {name: 'First'}));
        });
        await act(async() => {
            fireEvent.click(screen.getByRole('button', {name: 'Second'}));
        });

        const [first, second] = screen.getAllByText('Bad');
        expect(first.id).not.toBe(second.id);
    });

    it('does not submit a field which was removed from the form', async() => {
        const action = jest.fn(async() => Promise.resolve({}));
        const Conditional = () => {
            const [shown, setShown] = useState(true);
            return (
                <>
                    {shown && <TestField name="email" label="Email" />}
                    <button type="button" onClick={() => setShown(false)}>Remove</button>
                </>
            );
        };
        await render(<ReForm<Values> submit={{action}}><TestField name="name" label="Name" /><Conditional /></ReForm>);
        type(screen.getByLabelText('Email'), 'gone@example.com');
        fireEvent.click(screen.getByRole('button', {name: 'Remove'}));
        await save();

        expect(action).toHaveBeenCalledWith({name: ''});
    });

    it('keeps the values of an edit form when the save returns only part of the record', async() => {
        const action = jest.fn(async() => Promise.resolve({id: 12}));
        await renderForm({load: async() => ({name: 'Ada', email: 'ada@example.com'}), submit: {action}});
        await save();

        expect((screen.getByLabelText('Name') as HTMLInputElement).value).toBe('Ada');
        expect((screen.getByLabelText('Email') as HTMLInputElement).value).toBe('ada@example.com');
    });

    it('keeps the hint of a field when its error is shown', async() => {
        const Hinted = () => {
            const {registration, invalid, message, inputProps, errorProps} = useFormField('name', {describedBy: 'hint'});
            return (
                <>
                    <input aria-label="Name" {...registration} {...inputProps} />
                    <span id="hint">Hint</span>
                    {invalid && <span {...errorProps}>{message}</span>}
                </>
            );
        };
        const action = jest.fn(async() => Promise.reject(new FormValidationError({name: ['Bad']})));
        await render(<ReForm<Values> submit={{action}}><Hinted /></ReForm>);
        expect(screen.getByLabelText('Name').getAttribute('aria-describedby')).toBe('hint');

        await save();
        expect(screen.getByLabelText('Name').getAttribute('aria-describedby')).toBe(`hint ${screen.getByText('Bad').id}`);
    });

    it('does not overwrite an aria-describedby set by the field while there is nothing to add', async() => {
        const Own = () => {
            const {registration, inputProps} = useFormField('name');
            return <input aria-label="Name" aria-describedby="own" {...registration} {...inputProps} />;
        };
        await render(<ReForm<Values> submit={{action: jest.fn()}}><Own /></ReForm>);
        expect(screen.getByLabelText('Name').getAttribute('aria-describedby')).toBe('own');
    });

    it('gives the fields of two forms on one page different input IDs', async() => {
        await render(
            <>
                <ReForm<Values> submit={{action: jest.fn()}}><TestField name="name" label="First" /></ReForm>
                <ReForm<Values> submit={{action: jest.fn()}}><TestField name="name" label="Second" /></ReForm>
            </>
        );
        expect(screen.getByLabelText('First').id).not.toBe(screen.getByLabelText('Second').id);
    });

    it('lets a field which is not a native input read and change its value without react-hook-form', async() => {
        // A number with an "Unlimited" checkbox, which is stored as null.
        const Limit = () => {
            const {value, onChange, onBlur, name, ref, invalid, message, inputProps, errorProps} =
                useControlledFormField<number | null>('limit', {defaultValue: 5});
            return (
                <>
                    <input
                        aria-label="Limit" type="number" name={name} ref={ref} onBlur={onBlur}
                        disabled={value === null} value={value ?? ''} {...inputProps}
                        onChange={event => onChange(Number(event.target.value))}
                    />
                    <input
                        type="checkbox" aria-label="Unlimited" checked={value === null}
                        onChange={event => onChange(event.target.checked ? null : 5)}
                    />
                    {invalid && <span {...errorProps}>{message}</span>}
                </>
            );
        };
        const action = jest.fn()
            .mockRejectedValueOnce(new FormValidationError({limit: ['Too high']}))
            .mockResolvedValue({});
        await render(<ReForm submit={{action}}><Limit /></ReForm>);

        fireEvent.change(screen.getByLabelText('Limit'), {target: {value: '500'}});
        await save();
        expect(action).toHaveBeenLastCalledWith({limit: 500});
        expect(screen.getByLabelText('Limit').getAttribute('aria-describedby')).toBe(screen.getByText('Too high').id);
        await waitFor(() => expect(document.activeElement).toBe(screen.getByLabelText('Limit')));

        fireEvent.click(screen.getByLabelText('Unlimited'));
        await save();
        expect(action).toHaveBeenLastCalledWith({limit: null});
    });

    describe('a field which places the errors below its name', () => {
        // A list whose rows are `items.<position>`, with an error keyed by the position the row had when the form was submitted.
        const List = () => {
            const [rows, setRows] = useState(['a', 'b', 'c']);
            const current = useRef(rows);
            current.current = rows;
            const submitted = useRef<string[]>([]);
            useFieldErrorResolver('items', {
                submitted: () => {
                    submitted.current = [...current.current];
                },
                resolve: path => {
                    const position = current.current.indexOf(submitted.current[Number(path.split('.')[1])]);
                    return position < 0 ? null : `items.${position}`;
                },
            });
            return (
                <>
                    {rows.map((row, index) => (
                        <div key={row}>
                            <TestField name={`items.${index}`} label={`Item ${row}`} />
                            <button type="button" onClick={() => setRows(rows.filter(other => other !== row))}>Remove {row}</button>
                        </div>
                    ))}
                </>
            );
        };
        const failAfterRemovingA = (error: FormValidationError) => async() => {
            await act(async() => {
                fireEvent.click(screen.getByText('Remove a'));
            });
            throw error;
        };

        it('shows the error on the row which had the position when the form was submitted', async() => {
            const action = failAfterRemovingA(new FormValidationError({'items.1': ['Bad uri']}));
            await render(<ReForm submit={{action}}><List /></ReForm>);
            await save();

            // "b" was at position 1 when submitted; it is at position 0 when the response arrives.
            await waitFor(() => expect(screen.getByLabelText('Item b').getAttribute('aria-invalid')).toBe('true'));
            expect(screen.getByLabelText('Item c').getAttribute('aria-invalid')).toBeNull();
        });

        it('lists the error with the form when its row was removed', async() => {
            const action = failAfterRemovingA(new FormValidationError({'items.0': ['Bad uri']}));
            await render(<ReForm submit={{action}}><List /></ReForm>);
            await save();

            await waitFor(() => expect(screen.getByRole('alert').textContent).toContain('Bad uri'));
            expect(screen.getByLabelText('Item b').getAttribute('aria-invalid')).toBeNull();
            expect(screen.getByLabelText('Item c').getAttribute('aria-invalid')).toBeNull();
        });
    });

    it('rejects a field outside a ReForm', () => {
        const error = jest.spyOn(console, 'error').mockImplementation(() => undefined);
        expect(() => renderUi(<TestField name="name" label="Name" />)).toThrow('inside a ReForm');
        error.mockRestore();
    });
});

describe('core/forms ActionButton', () => {
    beforeEach(() => {
        mockString('save', 'core', 'Save');
        mockString('cancel', 'core', 'Cancel');
        mockString('saving', 'form', 'Saving');
        mockString('changessaved', 'core', 'Changes saved');
        mockString('unknownerror', 'core', 'Unknown error');
    });

    const press = async(name: string) => {
        await act(async() => {
            fireEvent.click(screen.getByRole('button', {name}));
        });
    };

    it('replaces the default buttons, and each button submits with its own action', async() => {
        const action = jest.fn(async() => Promise.resolve('saved'));
        const draft = jest.fn(async() => Promise.resolve('draft'));
        const onSuccess = jest.fn();
        await render(
            <ReForm submit={{action, onSuccess}} cancel={{action: jest.fn()}}>
                <TestField name="name" label="Name" />
                <ActionButton name="publish" label="Publish" />
                <ActionButton name="draft" label="Save draft" variant="secondary" action={draft} />
            </ReForm>,
        );
        expect(screen.queryByRole('button', {name: 'Save'})).toBeNull();
        expect(screen.queryByRole('button', {name: 'Cancel'})).toBeNull();

        type(screen.getByLabelText('Name'), 'x');
        await press('Save draft');
        expect(draft).toHaveBeenCalledWith({name: 'x'});
        expect(action).not.toHaveBeenCalled();
        expect(onSuccess).toHaveBeenLastCalledWith('draft', 'draft');

        await press('Publish');
        expect(action).toHaveBeenCalledWith({name: 'x'});
        expect(onSuccess).toHaveBeenLastCalledWith('saved', 'publish');
    });

    it('calls the onSuccess of the button instead of the one of the form', async() => {
        const onSuccess = jest.fn();
        const formSuccess = jest.fn();
        await render(
            <ReForm submit={{action: jest.fn(async() => Promise.resolve('a')), onSuccess: formSuccess}}>
                <ActionButton name="one" label="One" onSuccess={onSuccess} />
            </ReForm>,
        );
        await press('One');
        expect(onSuccess).toHaveBeenCalledWith('a', 'one');
        expect(formSuccess).not.toHaveBeenCalled();
    });

    it('makes every button inert while one saves, and marks and announces the busy one', async() => {
        let finish: (value: string) => void = () => undefined;
        const slow = jest.fn(async() => new Promise<string>((r) => {
            finish = r;
        }));
        const other = jest.fn(async() => Promise.resolve('o'));
        await render(
            <ReForm submit={{action: other}}>
                <ActionButton name="slow" label="Slow" action={slow} />
                <ActionButton name="other" label="Other" />
            </ReForm>,
        );
        await press('Slow');

        const slowButton = screen.getByRole('button', {name: 'Slow'});
        const otherButton = screen.getByRole('button', {name: 'Other'});
        expect(slowButton.getAttribute('aria-busy')).toBe('true');
        expect(otherButton.getAttribute('aria-busy')).toBeNull();
        expect(slowButton.getAttribute('aria-disabled')).toBe('true');
        expect(otherButton.getAttribute('aria-disabled')).toBe('true');
        expect(screen.getByRole('status').textContent).toBe('Saving');

        await press('Other');
        expect(other).not.toHaveBeenCalled();

        await act(async() => finish('done'));
        expect(slowButton.getAttribute('aria-busy')).toBeNull();
        expect(otherButton.getAttribute('aria-disabled')).toBeNull();
        await press('Other');
        expect(other).toHaveBeenCalledTimes(1);
    });

    it('does not submit from a disabled button', async() => {
        const action = jest.fn(async() => Promise.resolve('a'));
        await render(
            <ReForm submit={{action}}><ActionButton name="a" label="Go" disabled /></ReForm>,
        );
        await press('Go');
        expect(action).not.toHaveBeenCalled();
    });

    it('shows server errors of any button on the fields and focuses the first invalid one', async() => {
        const action = jest.fn(async() => Promise.reject(new FormValidationError({email: ['Bad email']})));
        await render(
            <ReForm submit={{action: jest.fn()}}>
                <TestField name="name" label="Name" />
                <TestField name="email" label="Email" />
                <ActionButton name="x" label="Go" action={action} />
            </ReForm>,
        );
        await press('Go');
        await waitFor(() => expect(screen.getByLabelText('Email').getAttribute('aria-invalid')).toBe('true'));
        expect(document.activeElement).toBe(screen.getByLabelText('Email'));
    });

    it('lays the buttons out in a group, and a button which is further down the tree still submits', async() => {
        const action = jest.fn(async() => Promise.resolve('a'));
        await render(
            <ReForm submit={{action}}>
                <ActionGroup><div><ActionButton name="deep" label="Deep" /></div></ActionGroup>
            </ReForm>,
        );
        expect(screen.getByRole('button', {name: 'Deep'}).closest('.d-flex')).not.toBeNull();
        await press('Deep');
        expect(action).toHaveBeenCalledTimes(1);
    });

    it('is submitted by a button outside the form which names it, with the default action', async() => {
        const action = jest.fn(async() => Promise.resolve('a'));
        await render(
            <>
                <ReForm id="modalform" submit={{action}}><TestField name="name" label="Name" /></ReForm>
                <footer><button type="submit" form="modalform">Footer save</button></footer>
            </>,
        );
        expect(document.querySelector('form')?.id).toBe('modalform');
        type(screen.getByLabelText('Name'), 'x');
        await press('Footer save');
        expect(action).toHaveBeenCalledWith({name: 'x'});
    });

    it('is submitted by an ActionButton which a portal puts outside the form', async() => {
        const action = jest.fn(async() => Promise.resolve('a'));
        const footer = document.body.appendChild(document.createElement('footer'));
        await render(
            <ReForm submit={{action}}>
                <TestField name="name" label="Name" />
                {createPortal(<ActionButton name="portal" label="Portal save" />, footer)}
            </ReForm>,
        );
        expect(footer.querySelector('button')).not.toBeNull();
        expect(document.querySelector('form')?.contains(footer)).toBe(false);
        type(screen.getByLabelText('Name'), 'y');
        await press('Portal save');
        expect(action).toHaveBeenCalledWith({name: 'y'});
        footer.remove();
    });

    it('rejects a button outside a ReForm', () => {
        const error = jest.spyOn(console, 'error').mockImplementation(() => undefined);
        expect(() => renderUi(<ActionButton name="a" label="Go" />)).toThrow('inside a ReForm');
        error.mockRestore();
    });
});

describe('core/forms dirty state', () => {
    beforeEach(() => {
        mockString('save', 'core', 'Save');
        mockString('cancel', 'core', 'Cancel');
        mockString('saving', 'form', 'Saving');
        mockString('changessaved', 'core', 'Changes saved');
    });

    const DirtyNotice = () => (useFormDirty() ? <p>Unsaved changes</p> : null);

    it('tells the host when the form becomes dirty and when it is clean again', async() => {
        const onDirtyChange = jest.fn();
        await render(
            <ReForm
                load={async() => Promise.resolve({name: 'a'})}
                submit={{action: jest.fn(async() => Promise.resolve({name: 'b'}))}}
                onDirtyChange={onDirtyChange}
            >
                <TestField name="name" label="Name" />
            </ReForm>,
        );
        expect(onDirtyChange).not.toHaveBeenCalled();

        type(screen.getByLabelText('Name'), 'b');
        await waitFor(() => expect(onDirtyChange).toHaveBeenLastCalledWith(true));

        await act(async() => {
            fireEvent.click(screen.getByRole('button', {name: 'Save'}));
        });
        await waitFor(() => expect(onDirtyChange).toHaveBeenLastCalledWith(false));
        expect(onDirtyChange).toHaveBeenCalledTimes(2);
    });

    it('shows the dirty state to a component inside the form', async() => {
        await render(
            <ReForm load={async() => Promise.resolve({name: 'a'})}>
                <TestField name="name" label="Name" />
                <DirtyNotice />
            </ReForm>,
        );
        expect(screen.queryByText('Unsaved changes')).toBeNull();
        type(screen.getByLabelText('Name'), 'b');
        await waitFor(() => expect(screen.getByText('Unsaved changes')).not.toBeNull());
    });

    it('resets the form to the loaded record when it is cancelled', async() => {
        const onDirtyChange = jest.fn();
        const cancel = jest.fn();
        await render(
            <ReForm load={async() => Promise.resolve({name: 'a'})} cancel={{action: cancel}} onDirtyChange={onDirtyChange}>
                <TestField name="name" label="Name" />
            </ReForm>,
        );
        type(screen.getByLabelText('Name'), 'typed');
        await waitFor(() => expect(onDirtyChange).toHaveBeenLastCalledWith(true));

        await act(async() => {
            fireEvent.click(screen.getByRole('button', {name: 'Cancel'}));
        });
        expect((screen.getByLabelText('Name') as HTMLInputElement).value).toBe('a');
        expect(cancel).toHaveBeenCalledTimes(1);
        await waitFor(() => expect(onDirtyChange).toHaveBeenLastCalledWith(false));
    });

    it('rejects the hook outside a ReForm', () => {
        const error = jest.spyOn(console, 'error').mockImplementation(() => undefined);
        expect(() => renderUi(<DirtyNotice />)).toThrow('inside a ReForm');
        error.mockRestore();
    });
});
