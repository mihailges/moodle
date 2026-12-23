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
 * The state ReForm shares with the fields inside it.
 *
 * @module     core/forms/core/formContext
 * @copyright  2026 Mihail Geshoski <mihailgesoski@gmail.com>
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {createContext} from 'react';
import type {FieldRegistry} from './FieldRegistry';

/** What a form gives its fields. */
export type FormContextValue = {
    /** The fields of the form, so server errors can be placed on them. */
    registry: FieldRegistry;
    /** Unique among the forms of the page, so the IDs of two forms with the same field names do not clash. */
    id: string;
    /** What the buttons of the form need to submit it. */
    actions: FormActions;
};

/** What a button asks the form to do when it submits. */
export type ActionRequest = {
    /** Tells the buttons apart: it is passed to onSuccess and marks the busy button. */
    name: string;
    /** Saves the payload instead of the form's own submit action. */
    action?: (payload: never) => Promise<unknown>;
    /** Called with the saved record, instead of the onSuccess of the form's submit. */
    onSuccess?: (saved: never, name: string) => void;
};

/** The submit state of the form, and how its buttons take part in it. */
export type FormActions = {
    /** Whether a submit is running. The buttons of the form are inert then. */
    busy: boolean;
    /** The name of the button which started the running submit. */
    active: string | undefined;
    /** Sets which button the next submit comes from. Call it just before the form is submitted. */
    prepare: (request: ActionRequest) => void;
    /** Tells the form it has its own buttons, so it does not add the default ones. Returns the undo. */
    register: () => () => void;
};

/** Gives the fields of a form the form they are in. It is null outside a ReForm. */
export const FormContext = createContext<FormContextValue | null>(null);
