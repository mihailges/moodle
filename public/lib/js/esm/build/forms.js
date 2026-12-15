import{ReForm as e}from"./forms/core/ReForm";import{useFormField as t,useControlledFormField as F,useFieldErrorResolver as i}from"./forms/core/formField";import{FormValidationError as p,isFormValidationError as s}from"./forms/core/FormValidationError";import{FormRequestError as f}from"./forms/core/FormRequestError";/**
 * The core of the Moodle forms system. This is experimental: it is internal and has no backwards compatibility promise.
 *
 * @module     core/forms
 * @copyright  2026 Mihail Geshoski <mihailgesoski@gmail.com>
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */export{f as FormRequestError,p as FormValidationError,e as ReForm,s as isFormValidationError,F as useControlledFormField,i as useFieldErrorResolver,t as useFormField};
