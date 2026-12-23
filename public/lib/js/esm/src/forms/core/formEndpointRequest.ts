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
 * The transport a form uses to load from and save to a REST endpoint.
 *
 * @module     core/forms/core/formEndpointRequest
 * @copyright  2026 Mihail Geshoski <mihailgesoski@gmail.com>
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {FormRequestError} from './FormRequestError';
import {FormValidationError} from './FormValidationError';
import Fetch from '@moodle/lms/core/fetch';
import {getString} from '@moodle/lms/core/stringUtils';

/** The methods which save a form. */
export type SaveMethod = 'POST' | 'PUT' | 'PATCH';

/** The members of an RFC 9457 problem document which the transport reads. */
type Problem = {
    title?: unknown;
    detail?: unknown;
    errors?: unknown;
};

/**
 * The text of a problem member.
 *
 * @param value The member of the problem document.
 * @returns The text, or an empty string if the member is not text.
 */
const toText = (value: unknown): string => typeof value === 'string' ? value : '';

/**
 * Reads the problem document of a failed response.
 *
 * @param response The failed response.
 * @returns The problem document, which is empty if the body is not one.
 */
const readProblem = async (response: Response): Promise<Problem> => {
    try {
        const body: unknown = await response.json();
        return typeof body === 'object' && body !== null ? body : {};
    } catch {
        return {};
    }
};

/**
 * The path of a field from the JSON Pointer (RFC 6901) in URI fragment form which the API reports, such as `#/redirectUris/1`.
 *
 * @param pointer The pointer of an error.
 * @returns The path of the field, such as `redirectUris.1`, which is empty for the request as a whole. Null if not a pointer.
 */
const toFieldPath = (pointer: unknown): string | null => {
    if (typeof pointer !== 'string' || !pointer.startsWith('#')) {
        return null;
    }

    if (pointer === '#' || pointer === '#/') {
        return '';
    }

    if (!pointer.startsWith('#/')) {
        return null;
    }

    return pointer.slice(2).split('/').map(token => {
        try {
            return decodeURIComponent(token).replaceAll('~1', '/').replaceAll('~0', '~');
        } catch {
            return token;
        }
    }).join('.');
};

/**
 * Reads the per-field errors of a problem document. This is the only place which knows the shape of the `errors` member: a
 * list of `{pointer, code, detail}`.
 *
 * @param errors The `errors` member of the problem document.
 * @returns The messages of each field, and the messages which do not belong to a field.
 */
const readFieldErrors = (errors: unknown): {fieldErrors: Record<string, string[]>; formErrors: string[]} => {
    const fieldErrors = new Map<string, string[]>();
    const formErrors: string[] = [];

    for (const error of Array.isArray(errors) ? errors as unknown[] : []) {
        const entry = typeof error === 'object' && error !== null ? error as Record<string, unknown> : {};
        const message = toText(entry.detail);
        if (message === '') {
            continue;
        }

        const path = toFieldPath(entry.pointer);
        if (path === null || path === '') {
            formErrors.push(message);
        } else {
            fieldErrors.set(path, [...fieldErrors.get(path) ?? [], message]);
        }
    }

    return {fieldErrors: Object.fromEntries(fieldErrors), formErrors};
};

/**
 * Turns the failure of a request into the error which the form shows.
 *
 * @param error What the request rejected with: the failed response, or the reason when there was no response.
 * @returns A FormValidationError for a 422, or a 409 on a field, a FormRequestError for any other failure, and anything else
 * unchanged.
 */
const toError = async (error: unknown): Promise<unknown> => {
    if (error instanceof Response) {
        const problem = await readProblem(error);
        const reason = [toText(problem.detail), toText(problem.title), error.statusText].find(text => text !== '') ?? '';

        // A 409 has the same errors as a 422: for a conflict, such as a username which is taken, they are of a field.
        if (error.status === 422 || error.status === 409) {
            const {fieldErrors, formErrors} = readFieldErrors(problem.errors);
            const hasFieldErrors = Object.keys(fieldErrors).length > 0;

            // The summary only repeats the field messages, so it is kept for when there are none.
            const messages = [...new Set(hasFieldErrors ? formErrors : [reason, ...formErrors])]
                .filter(message => message !== '');

            // Without a message the form could not tell the user what failed.
            if (hasFieldErrors || (error.status === 422 && messages.length > 0)) {
                return new FormValidationError(fieldErrors, messages);
            }

            // A conflict which is not of a field fails the request, with its own message when it has one.
            if (formErrors.length > 0) {
                return new FormRequestError(error.status, formErrors.join(' '));
            }
        }

        return new FormRequestError(error.status, reason);
    }

    // A network failure is a TypeError, and has no response to report.
    return error instanceof TypeError ? new FormRequestError(0, error.message) : error;
};

/**
 * Reads the record of a successful response. A body which is empty or is not JSON is a FormRequestError which says so,
 * as the user could not act on the parse error.
 *
 * @param response The response to read.
 * @returns The parsed body of the response.
 */
const readRecord = async <R>(response: Response): Promise<R> => {
    try {
        return await response.json() as R;
    } catch {
        throw new FormRequestError(response.status, await getString('unreadableresponse', 'error'));
    }
};

/**
 * Sends a request to the endpoint of a form.
 *
 * @param method The HTTP method.
 * @param endpoint The route of the endpoint, such as `/admin/oauth2/server/clients/5`.
 * @param payload The data to send.
 * @returns The response.
 */
const send = async (method: 'GET' | SaveMethod, endpoint: string, payload?: Record<string, unknown>): Promise<Response> => {
    try {
        // The route already starts with its component, so there is no separate component.
        return await Fetch.request('', endpoint, {
            method,
            body: payload,
        });
    } catch (error) {
        throw await toError(error);
    }
};

/**
 * The requests of a form to one endpoint: the record is loaded with `get` and sent with `save`.
 *
 * The route is used as given, so it is the same for a record and for a singleton. A failed request rejects with a
 * FormValidationError when the server rejects the data (422) or finds it conflicts with a record on a field (409), and with a
 * FormRequestError for any other failure.
 *
 * This is experimental: it is internal and has no backwards compatibility promise.
 *
 * @param endpoint The route of the endpoint, such as `/admin/oauth2/server/clients/5`.
 * @param method The method `save` uses.
 * @returns The `get` and `save` requests.
 */
export const sendFormEndpointRequest = <R = unknown>(endpoint: string, method: SaveMethod = 'POST') => ({
    /**
     * Loads the record.
     *
     * @returns The record.
     */
    async get(): Promise<R> {
        const response = await send('GET', endpoint);

        return readRecord<R>(response);
    },

    /**
     * Sends the record.
     *
     * @param payload The record to send.
     * @returns The saved record, or null when the endpoint sends no content (204).
     */
    async save(payload: Record<string, unknown>): Promise<R | null> {
        const response = await send(method, endpoint, payload);

        return response.status === 204 ? null : readRecord<R>(response);
    },
});
