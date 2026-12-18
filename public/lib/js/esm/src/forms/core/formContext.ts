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
 * The state MoodleForm shares with the fields inside it.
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
};

/** Gives the fields of a form the form they are in. It is null outside a MoodleForm. */
export const FormContext = createContext<FormContextValue | null>(null);
