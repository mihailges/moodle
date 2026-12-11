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
 * Tests for the core/forms FieldRegistry.
 *
 * @copyright  2026 Mihail Geshoski <mihailgesoski@gmail.com>
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {FieldRegistry} from '../src/forms/core/FieldRegistry';

describe('core/forms FieldRegistry', () => {
    it('resolves a path to the field itself or the nearest enclosing field', () => {
        const registry = new FieldRegistry();
        registry.add('name');
        registry.add('scopes');

        expect(registry.resolve('name')).toBe('name');
        expect(registry.resolve('scopes.1.read')).toBe('scopes');
        expect(registry.resolve('other')).toBeNull();
    });

    it('prefers the most specific field', () => {
        const registry = new FieldRegistry();
        registry.add('scopes');
        registry.add('scopes.1');

        expect(registry.resolve('scopes.1.read')).toBe('scopes.1');
    });

    it('forgets a field only when every registration of it is removed', () => {
        const registry = new FieldRegistry();
        registry.add('name');
        registry.add('name');
        registry.remove('name');
        expect(registry.resolve('name')).toBe('name');

        registry.remove('name');
        expect(registry.resolve('name')).toBeNull();
    });
});
