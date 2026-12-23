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
 * The layout of the buttons of a form.
 *
 * @module     core/forms/core/ActionGroup
 * @copyright  2026 Mihail Geshoski <mihailgesoski@gmail.com>
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import type {ReactNode} from 'react';

/**
 * Lays the buttons of a form out in a row, with the spacing the default buttons have.
 *
 * @param props The component props.
 * @param props.children The buttons of the form.
 * @returns The row of buttons.
 */
export function ActionGroup({children}: {children: ReactNode}) {
    return <div className='d-flex gap-2 mt-4'>{children}</div>;
}
