// Canonical interaction equivalence, version 2. This is a documentation bound,
// not a claim that every path/role combination was independently executed.
import {createHash} from 'node:crypto';
export const digest=s=>createHash('sha256').update(s).digest('hex');
export function normalizedLabel(value){const s=String(value??'').replace(/\s+/g,' ').trim();return /^\d{1,2}$/.test(s)?s:s.replace(/\d+/g,'#');}
export function fieldClass(field){const value=String(field.value??'');return {label:field.text||field.sig||field.type,type:field.type,content:!value?'empty':field.type==='password'?(value.length<8?'invalid-short':'valid-length'):value.length<3?'short':'filled'};}
export function canonicalEdgeV2(observed,action){return edge(observed,action,false);}
export function canonicalEdge(observed,action){return edge(observed,action,true);}
function edge(observed,action,addedRowEquivalence){
 const route={...observed.route};
 // Source-generated posts/groups receive a fresh timestamp on every recipe
 // replay. Their timestamp is not a new fixture record or UI behavior.
 if(addedRowEquivalence&&Array.isArray(route.route))route.route=route.route.map(x=>x&&typeof x==='object'&&/^(np|g)\d{10,}$/.test(x.id||'')?{...x,id:x.id.replace(/\d+$/,'<generated>')}:x);
 // A page retains its own record/route ID, not the tab from which it was opened.
 // The per-role/environment entry fixtures remain separate screenshots; identical
 // controls do not get a factorial replay solely for different role/chrome.
 if(route.route||!['root',undefined].includes(route.layer))delete route.tab;
 delete route.role;
 const generic=action.target&&/^(BUTTON|DIV|SPAN|SVG|INPUT|TEXTAREA)$/i.test(action.target.text);
 const menu=route.layer==='menu';
 const target=action.target?{sig:/^\d{1,2}$/.test(action.target.text)?action.target.sig:normalizedLabel(action.target.sig),nth:action.target.nth,disabled:!!action.target.disabled}:undefined;
 let fields=(observed.fields||[]).map(fieldClass);
 // Original B starts with five GPA rows. Preserve all five source-row
 // occurrences plus the first added row. More copies of that same row handler
 // are equivalent, not a factorial certification of endless course additions.
 if(addedRowEquivalence&&route.route?.[0]==='gpa'&&route.route.length===3){
  const first=fields.slice(0,6),seen=new Set(first.map(f=>JSON.stringify(f)));
  fields=[...first,...fields.slice(6).filter(f=>{const k=JSON.stringify(f);if(seen.has(k))return false;seen.add(k);return true;})];
  if(target)target.nth=Math.min(target.nth,5);
 }
 const shape={route,kind:action.kind,target,label:normalizedLabel(action.label),mode:action.mode,axis:action.axis,to:action.to,scroll:action.scroll,
 fields,
 // Generic icon/div targets need a local panel discriminator, as they lack names.
 panel:menu?normalizedLabel(observed.text||observed.title).slice(0,900):generic?normalizedLabel(observed.text||observed.title).slice(0,400):undefined};
 return digest(JSON.stringify(shape));
}
export const recipeKey=(seed,path)=>digest(JSON.stringify({seed,path}));

// Bind every attempted canonical edge to actual screenshot evidence, including
// early captures that predate the explicit edgeKey field. A blocked screenshot
// proves only an attempted path, never successful activation.
export function screenshotWitnesses(report){
 const parents=new Map(report.manifest.filter(e=>e.observed&&(e.status==='captured'||e.status==='disabled')).map(e=>[recipeKey(e.seed,e.path),e]));
 const witnesses=new Map();
 const add=(key,entry)=>{if(!witnesses.has(key))witnesses.set(key,[]);if(!witnesses.get(key).some(e=>e.file===entry.file))witnesses.get(key).push({file:entry.file,status:entry.status});};
 for(const entry of report.manifest){
  if(entry.edgeKey)add(entry.edgeKey,entry);
  if(entry.path?.length){const parent=parents.get(recipeKey(entry.seed,entry.path.slice(0,-1)));if(parent)add(canonicalEdge(parent.observed,entry.path.at(-1)),entry);}
 }
 return witnesses;
}
