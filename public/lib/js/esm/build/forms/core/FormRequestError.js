/**
 * The error a form request rejects with when it fails for a reason other than invalid data.
 *
 * @module     core/forms/core/FormRequestError
 * @copyright  2026 Mihail Geshoski <mihailgesoski@gmail.com>
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */class e extends Error{status;constructor(r,s){super(s),this.name="FormRequestError",this.status=r}}export{e as FormRequestError};
