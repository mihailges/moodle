import{ReForm as e}from"./forms/core/ReForm";import{useFormDirty as m}from"./forms/core/formDirty";import{ActionGroup as i}from"./forms/core/ActionGroup";import{ActionButton as s}from"./forms/core/ActionButton";import{useFormField as l,useControlledFormField as n,useFieldErrorResolver as f}from"./forms/core/formField";import{FormValidationError as x,isFormValidationError as y}from"./forms/core/FormValidationError";import{FormRequestError as E}from"./forms/core/FormRequestError";import{sendFormEndpointRequest as c}from"./forms/core/formEndpointRequest";/**
 * The core of the Moodle forms system. This is experimental: it is internal and has no backwards compatibility promise.
 *
 * @module     core/forms
 * @copyright  2026 Mihail Geshoski <mihailgesoski@gmail.com>
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */export{s as ActionButton,i as ActionGroup,E as FormRequestError,x as FormValidationError,e as ReForm,y as isFormValidationError,c as sendFormEndpointRequest,n as useControlledFormField,f as useFieldErrorResolver,m as useFormDirty,l as useFormField};
