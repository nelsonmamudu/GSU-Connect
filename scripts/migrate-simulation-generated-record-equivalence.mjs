// One-time, screenshot-witnessed migration of only Refined replay-generated timestamp record IDs.
// Run only with the Refined capture worker stopped. Existing screenshots stay intact.
import{readFile,writeFile,copyFile,rename}from'node:fs/promises';
import{canonicalEdge,recipeKey,screenshotWitnesses}from'./simulation-tour-equivalence.mjs';
const dir='qa-tour/simulation-refined',file=dir+'/checkpoint.json';
const q=JSON.parse(await readFile(file,'utf8')),r=q.report;
if(r.coverage.active)throw Error('Pause Refined workers before migration');
if(r.graphVersion>=4)throw Error('Migration already applied');
const parents=new Map(r.manifest.filter(e=>e.observed&&(e.status==='captured'||e.status==='disabled')).map(e=>[recipeKey(e.seed,e.path),e]));
const oldProcessed=new Set(q.processed),migrated=new Map(),attempted=new Set(q.processed.filter(k=>k.startsWith('seed-'))),aliases=[];
for(const[oldKey,job]of q.edges){
 const parent=parents.get(recipeKey(job.seed,job.path.slice(0,-1)));
 if(!parent)throw Error('Missing parent screenshot '+oldKey);
 const key=canonicalEdge(parent.observed,job.path.at(-1));
 if(!migrated.has(key))migrated.set(key,{...job,key});
 if(oldProcessed.has(oldKey))attempted.add(key);
 aliases.push({originalKey:oldKey,canonicalKey:key,individuallyAttempted:oldProcessed.has(oldKey),parentFrame:parent.file,witnessFrames:r.manifest.filter(e=>e.edgeKey===oldKey).map(e=>e.file)});
}
// Attach the canonical key to actual screenshots only where their own recipe's
// observed parent provides the witness; retain the older key as provenance.
for(const e of r.manifest){if(!e.path?.length)continue;const parent=parents.get(recipeKey(e.seed,e.path.slice(0,-1)));if(parent){e.previousEdgeKey??=e.edgeKey;e.edgeKey=canonicalEdge(parent.observed,e.path.at(-1));}}
for(const f of r.failures){const parent=parents.get(recipeKey(f.seed,f.path.slice(0,-1)));if(parent){f.previousKey??=f.key;f.key=canonicalEdge(parent.observed,f.path.at(-1));}}
const witnesses=screenshotWitnesses(r);for(const key of attempted)if(!key.startsWith('seed-')&&!witnesses.has(key))throw Error('Attempt lacks witness '+key);
const oldCount=q.edges.length;q.edges=[...migrated];q.processed=[...attempted];q.queue=q.edges.filter(([k])=>!attempted.has(k)).map(([,job])=>job);
r.graphVersion=4;r.graphMigrations??=[];r.graphMigrations.push({from:2,to:4,at:new Date().toISOString(),previousEdges:oldCount,canonicalEdges:q.edges.length,equivalenceMap:'equivalence-migration-v4.json',note:'Only generated np/g timestamp IDs share their post/group record family; all original fixture IDs remain distinct. Fresh replay timestamps are not separately counted scenarios. No source controls were excluded. Aliases are not called individual executions.'});
r.generatedRecordEquivalenceAliases=aliases;r.finished=false;
r.coverage={...r.coverage,discoveredEdges:q.edges.length,completedEdges:q.edges.filter(([k])=>attempted.has(k)).length,pending:q.queue.length,active:0};
await copyFile(file,dir+'/checkpoint-before-v4.json');
await writeFile(dir+'/equivalence-migration-v4.json',JSON.stringify(aliases,null,2)+'\n');
await writeFile(file+'.tmp',JSON.stringify(q)+'\n');await rename(file+'.tmp',file);
await writeFile(dir+'/manifest.json',JSON.stringify(r,null,2)+'\n');
console.log(JSON.stringify({previousEdges:oldCount,...r.coverage},null,2));
