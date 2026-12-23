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
 * Tests for the core/forms transport.
 *
 * @copyright  2026 Mihail Geshoski <mihailgesoski@gmail.com>
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

// jsdom does not provide Response, so supply the parts the transport reads.
class MockResponse {
    status: number;
    statusText: string;
    body: string;

    constructor(body: unknown, init: {status: number; statusText?: string}) {
        this.status = init.status;
        this.statusText = init.statusText ?? '';
        this.body = typeof body === 'string' ? body : JSON.stringify(body);
    }

    async json(): Promise<unknown> {
        return JSON.parse(this.body);
    }
}

(globalThis as unknown as {Response: unknown}).Response = MockResponse;

import Fetch from '@moodle/lms/core/fetch';
import {getString} from '@moodle/lms/core/stringUtils';
import {sendFormEndpointRequest} from '../src/forms/core/formEndpointRequest';
import {FormRequestError} from '../src/forms/core/FormRequestError';
import {FormValidationError} from '../src/forms/core/FormValidationError';

jest.mock('@moodle/lms/core/stringUtils', () => ({
    getString: jest.fn(async(key: string, component: string) => `${component}:${key}`),
}));

const problem = (status: number, body: unknown, statusText = '') => new MockResponse(body, {status, statusText});

/** The error a save rejects with when the server answers with the response. */
const rejectedWith = async (response: unknown): Promise<unknown> => {
    jest.spyOn(Fetch, 'request').mockRejectedValue(response);

    return sendFormEndpointRequest('/example').save({}).catch((error: unknown) => error);
};

describe('core/forms sendFormEndpointRequest', () => {
    afterEach(() => {
        jest.restoreAllMocks();
    });

    describe('requests', () => {
        it('loads the record with a GET to the route', async() => {
            const request = jest.spyOn(Fetch, 'request').mockResolvedValue(new MockResponse({name: 'A'}, {status: 200}) as never);

            await expect(sendFormEndpointRequest('/example/1').get()).resolves.toEqual({name: 'A'});
            expect(request).toHaveBeenCalledWith('', '/example/1', {method: 'GET', body: undefined});
        });

        it.each(['POST', 'PUT', 'PATCH'] as const)('saves the payload with a %s', async(method) => {
            const request = jest.spyOn(Fetch, 'request').mockResolvedValue(new MockResponse({id: 1}, {status: 200}) as never);

            await expect(sendFormEndpointRequest('/example', method).save({name: 'A'})).resolves.toEqual({id: 1});
            expect(request).toHaveBeenCalledWith('', '/example', {method, body: {name: 'A'}});
        });

        it('saves with a POST by default', async() => {
            const request = jest.spyOn(Fetch, 'request').mockResolvedValue(new MockResponse({}, {status: 200}) as never);

            await sendFormEndpointRequest('/example').save({});

            expect(request).toHaveBeenCalledWith('', '/example', expect.objectContaining({method: 'POST'}));
        });

        it('resolves a save which sends no content with null', async() => {
            jest.spyOn(Fetch, 'request').mockResolvedValue(new MockResponse('', {status: 204}) as never);

            await expect(sendFormEndpointRequest('/example', 'PATCH').save({})).resolves.toBeNull();
        });
    });

    describe('a 422', () => {
        it('has the messages of every field, and no summary of the form', async() => {
            const error = await rejectedWith(problem(422, {
                title: 'Unprocessable Entity',
                detail: 'The request contains invalid values.',
                errors: [
                    {pointer: '#/name', code: 'missingfield', detail: 'Required'},
                    {pointer: '#/name', code: 'maxlength', detail: 'Too long'},
                    {pointer: '#/redirectUris/1', code: 'invalidvalue', detail: 'Invalid URL'},
                ],
            }));

            expect(error).toBeInstanceOf(FormValidationError);
            expect((error as FormValidationError).formErrors).toEqual([]);
            expect((error as FormValidationError).fieldErrors).toEqual({
                name: ['Required', 'Too long'],
                'redirectUris.1': ['Invalid URL'],
            });
        });

        it('has the detail of the problem as the message of the form when no field has an error', async() => {
            const error = await rejectedWith(problem(422, {detail: 'Invalid', title: 'Unprocessable Entity', errors: []}));

            expect((error as FormValidationError).formErrors).toEqual(['Invalid']);
        });

        it('falls back to the title when there is no detail', async() => {
            const error = await rejectedWith(problem(422, {title: 'Unprocessable Entity', errors: []}));

            expect((error as FormValidationError).formErrors).toEqual(['Unprocessable Entity']);
        });

        it('decodes the names in a pointer', async() => {
            const error = await rejectedWith(problem(422, {
                errors: [{pointer: '#/profile/a~1b~0c%20d', code: 'unknownfield', detail: 'Unknown'}],
            }));

            expect((error as FormValidationError).fieldErrors).toEqual({'profile.a/b~c d': ['Unknown']});
        });

        it('keeps a pointer with an invalid escape as written', async() => {
            const error = await rejectedWith(problem(422, {
                errors: [{pointer: '#/100%', code: 'unknownfield', detail: 'Unknown'}],
            }));

            expect((error as FormValidationError).fieldErrors).toEqual({'100%': ['Unknown']});
        });

        it('keeps a field called __proto__', async() => {
            const error = await rejectedWith(problem(422, {
                errors: [{pointer: '#/__proto__', code: 'unknownfield', detail: 'Unknown'}],
            }));

            expect(Object.keys((error as FormValidationError).fieldErrors)).toEqual(['__proto__']);
        });

        it.each(['#/', '#', 'name', undefined])('puts an error without a field, pointing at %p, on the form', async(pointer) => {
            const error = await rejectedWith(problem(422, {
                detail: 'The request contains invalid values.',
                errors: [{pointer, code: 'malformedjson', detail: 'Not JSON'}],
            }));

            expect((error as FormValidationError).fieldErrors).toEqual({});
            expect((error as FormValidationError).formErrors).toEqual(['The request contains invalid values.', 'Not JSON']);
        });

        it('keeps an error without a field next to the errors of fields', async() => {
            const error = await rejectedWith(problem(422, {
                detail: 'Invalid',
                errors: [{pointer: '#/', code: 'x', detail: 'Whole'}, {pointer: '#/name', code: 'y', detail: 'Field'}],
            }));

            expect((error as FormValidationError).fieldErrors).toEqual({name: ['Field']});
            expect((error as FormValidationError).formErrors).toEqual(['Whole']);
        });

        it('does not repeat the message of the form', async() => {
            const error = await rejectedWith(problem(422, {
                detail: 'Not JSON',
                errors: [{pointer: '#/', code: 'malformedjson', detail: 'Not JSON'}],
            }));

            expect((error as FormValidationError).formErrors).toEqual(['Not JSON']);
        });

        it('ignores errors it cannot read', async() => {
            const error = await rejectedWith(problem(422, {
                detail: 'Invalid',
                errors: [null, 'text', {pointer: '#/name'}, {pointer: '#/name', detail: 5}, {pointer: '#/age', detail: 'Bad'}],
            }));

            expect((error as FormValidationError).fieldErrors).toEqual({age: ['Bad']});
        });

        it('is a request error when it says nothing the form could show', async() => {
            const error = await rejectedWith(problem(422, {}));

            expect(error).toBeInstanceOf(FormRequestError);
            expect((error as FormRequestError).status).toBe(422);
        });
    });

    describe('a 409', () => {
        it('has the messages of the fields it conflicts on', async() => {
            const error = await rejectedWith(problem(409, {
                title: 'Conflict',
                detail: 'The request conflicts with an existing record.',
                errors: [{pointer: '#/username', code: 'usernameexists', detail: 'The username already exists'}],
            }));

            expect(error).toBeInstanceOf(FormValidationError);
            expect((error as FormValidationError).fieldErrors).toEqual({username: ['The username already exists']});
            expect((error as FormValidationError).formErrors).toEqual([]);
        });

        it('is a request error with the message of the conflict when it conflicts on no field but says why', async() => {
            const error = await rejectedWith(problem(409, {
                title: 'Conflict',
                errors: [{pointer: '#', code: 'locked', detail: 'The record is locked'}],
            }));

            expect(error).toBeInstanceOf(FormRequestError);
            expect((error as FormRequestError).status).toBe(409);
            expect((error as FormRequestError).message).toBe('The record is locked');
        });

        it('is a request error when it conflicts on no field', async() => {
            const error = await rejectedWith(problem(409, {title: 'Conflict', detail: 'Edited elsewhere', errors: []}));

            expect(error).toBeInstanceOf(FormRequestError);
            expect((error as FormRequestError).status).toBe(409);
            expect((error as FormRequestError).message).toBe('Edited elsewhere');
        });
    });

    describe('any other failure', () => {
        it.each([400, 403, 500])('is a request error with the status and the reason of a %i', async(status) => {
            const error = await rejectedWith(problem(status, {title: 'Title', detail: 'Reason'}));

            expect(error).toBeInstanceOf(FormRequestError);
            expect((error as FormRequestError).status).toBe(status);
            expect((error as FormRequestError).message).toBe('Reason');
        });

        it('uses the title, then the status text, when there is no detail', async() => {
            const withTitle = await rejectedWith(problem(500, {title: 'Title'}, 'Server Error'));
            const withText = await rejectedWith(problem(500, 'not json', 'Server Error'));
            const withNothing = await rejectedWith(problem(500, '[]'));

            expect((withTitle as FormRequestError).message).toBe('Title');
            expect((withText as FormRequestError).message).toBe('Server Error');
            expect((withNothing as FormRequestError).message).toBe('');
        });

        it('is a request error without a status when there was no response', async() => {
            const error = await rejectedWith(new TypeError('Failed to fetch'));

            expect(error).toBeInstanceOf(FormRequestError);
            expect((error as FormRequestError).status).toBe(0);
            expect((error as FormRequestError).message).toBe('Failed to fetch');
        });

        it('leaves an aborted request as it was', async() => {
            const aborted = new DOMException('Aborted', 'AbortError');

            await expect(rejectedWith(aborted)).resolves.toBe(aborted);
        });

        it.each(['', 'not json'])('is a request error when a successful response has the body "%s"', async(body) => {
            const response = new MockResponse(body, {status: 200});
            jest.spyOn(Fetch, 'request').mockResolvedValue(response as never);

            const loaded = await sendFormEndpointRequest('/example').get().catch((error: unknown) => error);
            const saved = await sendFormEndpointRequest('/example').save({}).catch((error: unknown) => error);

            for (const error of [loaded, saved]) {
                expect(error).toBeInstanceOf(FormRequestError);
                expect((error as FormRequestError).status).toBe(200);
                expect((error as FormRequestError).message).toBe('error:unreadableresponse');
            }
            expect(getString).toHaveBeenCalledWith('unreadableresponse', 'error');
        });

        it('saves to an endpoint which sends no content without an error', async() => {
            jest.spyOn(Fetch, 'request').mockResolvedValue(new MockResponse('', {status: 204}) as never);

            await expect(sendFormEndpointRequest('/example', 'PUT').save({})).resolves.toBeNull();
        });

        it('rejects a load in the same way', async() => {
            jest.spyOn(Fetch, 'request').mockRejectedValue(problem(403, {detail: 'No'}));

            await expect(sendFormEndpointRequest('/example').get()).rejects.toMatchObject({status: 403});
        });
    });
});
