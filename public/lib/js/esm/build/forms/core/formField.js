import{useContext as l,useEffect as a}from"react";import{useFormContext as u}from"react-hook-form";import{FieldRegistryContext as p}from"./formContext";/**
 * The hook which connects a field to its form.
 *
 * @module     core/forms/core/formField
 * @copyright  2026 Mihail Geshoski <mihailgesoski@gmail.com>
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */const m=(r,{defaultValue:s}={})=>{const{register:i,getFieldState:n,formState:d}=u(),e=l(p);a(()=>(e.add(r),()=>{e.remove(r)}),[e,r]);const{error:t}=n(r,d),o=`field_${r.replaceAll(/\W+/gu,"_")}_error`;return{registration:i(r,{value:s}),invalid:t!==void 0,message:t?.message,inputProps:t?{"aria-invalid":!0,"aria-describedby":o}:{},errorProps:{id:o,role:"alert"}}};export{m as useFormField};
