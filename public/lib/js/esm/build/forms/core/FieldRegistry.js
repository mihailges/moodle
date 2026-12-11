/**
 * The registry of the fields on a form.
 *
 * @module     core/forms/core/FieldRegistry
 * @copyright  2026 Mihail Geshoski <mihailgesoski@gmail.com>
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */class r{names=new Map;add(s){this.names.set(s,(this.names.get(s)??0)+1)}remove(s){const e=(this.names.get(s)??0)-1;e>0?this.names.set(s,e):this.names.delete(s)}resolve(s){const e=s.split(".");for(let t=e.length;t>0;t--){const i=e.slice(0,t).join(".");if(this.names.has(i))return i}return null}}export{r as FieldRegistry};
