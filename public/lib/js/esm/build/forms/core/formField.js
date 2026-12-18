import{useContext as m,useEffect as p}from"react";import{useFormContext as F}from"react-hook-form";import{FormContext as g}from"./formContext";/**
 * The hook which connects a field to its form.
 *
 * @module     core/forms/core/formField
 * @copyright  2026 Mihail Geshoski <mihailgesoski@gmail.com>
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */const y=(e,{defaultValue:d,describedBy:u}={})=>{const t=m(g);if(t===null)throw new Error("useFormField must be used inside a MoodleForm");const{register:l,unregister:i,getFieldState:a,formState:f}=F(),{registry:o,id:c}=t;p(()=>(o.add(e),()=>{o.remove(e),i(e)}),[o,i,e]);const{error:r}=a(e,f),s=`${c}_field_${e.replaceAll(/\W+/gu,"_")}_error`,n=[u,r?s:void 0].filter(Boolean).join(" ");return{registration:l(e,{value:d}),invalid:r!==void 0,message:r?.message,inputProps:{"aria-invalid":r?!0:void 0,"aria-describedby":n===""?void 0:n},errorProps:{id:s,role:"alert"}}};export{y as useFormField};
