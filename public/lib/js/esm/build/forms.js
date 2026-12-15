import{MoodleForm as e}from"./forms/core/MoodleForm";import{useFormField as m}from"./forms/core/formField";import{FormValidationError as F,isFormValidationError as i}from"./forms/core/FormValidationError";import{FormRequestError as s}from"./forms/core/FormRequestError";import{sendFormEndpointRequest as n}from"./forms/core/formEndpointRequest";/**
 * The core of the Moodle forms system. This is experimental: it is internal and has no backwards compatibility promise.
 *
 * @module     core/forms
 * @copyright  2026 Mihail Geshoski <mihailgesoski@gmail.com>
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */export{s as FormRequestError,F as FormValidationError,e as MoodleForm,i as isFormValidationError,n as sendFormEndpointRequest,m as useFormField};
