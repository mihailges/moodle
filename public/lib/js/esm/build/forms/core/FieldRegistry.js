/**
 * The registry of the fields on a form.
 *
 * @module     core/forms/core/FieldRegistry
 * @copyright  2026 Mihail Geshoski <mihailgesoski@gmail.com>
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */class l{names=new Map;resolvers=new Map;add(e,s){this.names.set(e,(this.names.get(e)??0)+1),s!==void 0&&this.resolvers.set(e,s)}remove(e,s){s!==void 0&&this.resolvers.get(e)===s&&this.resolvers.delete(e);const r=(this.names.get(e)??0)-1;r>0?this.names.set(e,r):this.names.delete(e)}resolve(e){const s=e.split(".");for(let r=1;r<s.length;r++){const t=this.resolvers.get(s.slice(0,r).join("."));if(t!==void 0)return t.resolve(e)}for(let r=s.length;r>0;r--){const t=s.slice(0,r).join(".");if(this.names.has(t))return t}return null}submitted(){for(const e of this.resolvers.values())e.submitted?.()}}export{l as FieldRegistry};
