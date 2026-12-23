import{ReForm as e}from"./forms/core/ReForm";import{ActionButton as m}from"./forms/core/ActionButton";import{useFormField as p,useControlledFormField as F,useFieldErrorResolver as s}from"./forms/core/formField";import{FormValidationError as l,isFormValidationError as n}from"./forms/core/FormValidationError";import{FormRequestError as u}from"./forms/core/FormRequestError";import{sendFormEndpointRequest as y}from"./forms/core/formEndpointRequest";/**
 * The core of the Moodle forms system. This is experimental: it is internal and has no backwards compatibility promise.
 *
 * @module     core/forms
 * @copyright  2026 Mihail Geshoski <mihailgesoski@gmail.com>
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */export{m as ActionButton,u as FormRequestError,l as FormValidationError,e as ReForm,n as isFormValidationError,y as sendFormEndpointRequest,F as useControlledFormField,s as useFieldErrorResolver,p as useFormField};
