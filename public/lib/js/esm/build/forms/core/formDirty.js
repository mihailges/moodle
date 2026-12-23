import{useContext as r}from"react";import{useFormState as o}from"react-hook-form";import{FormContext as t}from"./formContext";/**
 * Whether the user has unsaved changes in a form.
 *
 * @module     core/forms/core/formDirty
 * @copyright  2026 Mihail Geshoski <mihailgesoski@gmail.com>
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */const s=()=>{if(r(t)===null)throw new Error("useFormDirty must be used inside a ReForm.");return o().isDirty};export{s as useFormDirty};
