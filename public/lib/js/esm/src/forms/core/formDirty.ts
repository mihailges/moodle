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
 * Whether the user has unsaved changes in a form.
 *
 * @module     core/forms/core/formDirty
 * @copyright  2026 Mihail Geshoski <mihailgesoski@gmail.com>
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {useContext} from 'react';
import {useFormState} from 'react-hook-form';
import {FormContext} from './formContext';

/**
 * Whether the form differs from its loaded record, so a component inside it, such as a close button,
 * can ask for confirmation. A host outside the form uses the onDirtyChange prop of ReForm instead.
 *
 * @returns True once the user changed the form, until it is saved or cancelled.
 */
export const useFormDirty = (): boolean => {
    if (useContext(FormContext) === null) {
        throw new Error('useFormDirty must be used inside a ReForm.');
    }

    return useFormState().isDirty;
};
