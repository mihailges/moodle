import{ReForm as e}from"./forms/core/ReForm";import{useFormField as m,useControlledFormField as F,useFieldErrorResolver as i}from"./forms/core/formField";import{FormValidationError as s,isFormValidationError as d}from"./forms/core/FormValidationError";import{FormRequestError as f}from"./forms/core/FormRequestError";import{sendFormEndpointRequest as R}from"./forms/core/formEndpointRequest";/**
 * The core of the Moodle forms system. This is experimental: it is internal and has no backwards compatibility promise.
 *
 * @module     core/forms
 * @copyright  2026 Mihail Geshoski <mihailgesoski@gmail.com>
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */export{f as FormRequestError,s as FormValidationError,e as ReForm,d as isFormValidationError,R as sendFormEndpointRequest,F as useControlledFormField,i as useFieldErrorResolver,m as useFormField};
