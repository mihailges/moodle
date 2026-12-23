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
 * The submit button of a form, which can bring its own action.
 *
 * @module     core/forms/core/ActionButton
 * @copyright  2026 Mihail Geshoski <mihailgesoski@gmail.com>
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {useContext, useLayoutEffect, type MouseEvent} from 'react';
import {Button} from '@moodlehq/design-system';
import {FormContext} from './formContext';

/** What an ActionButton shows and does when it is pressed. */
export type ActionButtonProps<P = never, S = unknown> = {
    /** Tells the buttons of a form apart. It is passed to onSuccess, and marks the button which is busy. */
    name: string;
    /** The text of the button. */
    label: string;
    /** The design system variant of the button. */
    variant?: 'primary' | 'secondary' | 'danger';
    /** Keeps the button from submitting. */
    disabled?: boolean;
    /** Saves the payload instead of the submit action of the form. */
    action?: (payload: P) => Promise<S>;
    /** Called with the saved record and the name of this button. Without it, the onSuccess of the form's submit is used. */
    onSuccess?: (saved: S, name: string) => void;
};

/**
 * A submit button of the ReForm it is in. A form with ActionButtons shows them instead of its default buttons.
 *
 * It can be placed anywhere below the form, such as in a modal footer which is rendered with a portal.
 * It is not `disabled` while busy but `aria-disabled`, so a keyboard user's focus stays on it.
 *
 * @param props The component props.
 * @returns The button, which submits its form.
 */
export function ActionButton<P = never, S = unknown>(props: ActionButtonProps<P, S>) {
    const {name, label, variant = 'primary', disabled, action, onSuccess} = props;
    const form = useContext(FormContext);
    if (form === null) {
        throw new Error('ActionButton must be used inside a ReForm.');
    }

    const {busy, active, prepare, register} = form.actions;
    useLayoutEffect(register, [register]);

    return (
        <Button
            type='submit'
            // The button may be outside the <form> element, such as in a modal footer.
            form={form.id}
            label={label}
            variant={variant}
            aria-disabled={busy || disabled ? true : undefined}
            aria-busy={busy && active === name ? true : undefined}
            onClick={(event: MouseEvent) => {
                if (busy || disabled) {
                    event.preventDefault();
                    return;
                }

                prepare({name, action, onSuccess});
            }}
        />
    );
}
