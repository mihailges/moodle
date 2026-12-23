import{ReForm as e}from"./forms/core/ReForm";import{ActionGroup as m}from"./forms/core/ActionGroup";import{ActionButton as i}from"./forms/core/ActionButton";import{useFormField as s,useControlledFormField as d,useFieldErrorResolver as l}from"./forms/core/formField";import{FormValidationError as f,isFormValidationError as u}from"./forms/core/FormValidationError";import{FormRequestError as y}from"./forms/core/FormRequestError";import{sendFormEndpointRequest as E}from"./forms/core/formEndpointRequest";/**
 * The core of the Moodle forms system. This is experimental: it is internal and has no backwards compatibility promise.
 *
 * @module     core/forms
 * @copyright  2026 Mihail Geshoski <mihailgesoski@gmail.com>
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */export{i as ActionButton,m as ActionGroup,y as FormRequestError,f as FormValidationError,e as ReForm,u as isFormValidationError,E as sendFormEndpointRequest,d as useControlledFormField,l as useFieldErrorResolver,s as useFormField};
