import{useContext as p,useLayoutEffect as f}from"react";import{Button as b}from"@moodlehq/design-system";import{FormContext as v}from"./formContext";import{jsx as y}from"react/jsx-runtime";/**
 * The submit button of a form, which can bring its own action.
 *
 * @module     core/forms/core/ActionButton
 * @copyright  2026 Mihail Geshoski <mihailgesoski@gmail.com>
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */function B(a){const{name:n,label:i,variant:s="primary",disabled:o,action:u,onSuccess:m}=a,e=p(v);if(e===null)throw new Error("ActionButton must be used inside a ReForm.");const{busy:t,active:d,prepare:c,register:r}=e.actions;return f(r,[r]),y(b,{type:"submit",form:e.id,label:i,variant:s,"aria-disabled":t||o?!0:void 0,"aria-busy":t&&d===n?!0:void 0,onClick:l=>{if(t||o){l.preventDefault();return}c({name:n,action:u,onSuccess:m})}})}export{B as ActionButton};
