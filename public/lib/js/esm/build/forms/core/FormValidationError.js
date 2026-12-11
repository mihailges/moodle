/**
 * The error a form's save action throws when the server rejects the submitted data.
 *
 * @module     core/forms/core/FormValidationError
 * @copyright  2026 Mihail Geshoski <mihailgesoski@gmail.com>
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */class n extends Error{fieldErrors;formErrors;constructor(o,i=[]){super("Validation failed"),this.name="FormValidationError",this.fieldErrors=o,this.formErrors=i}}const s=r=>r instanceof n||r instanceof Error&&r.name==="FormValidationError"&&"fieldErrors"in r;export{n as FormValidationError,s as isFormValidationError};
