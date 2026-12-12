// Assemble two books only after both declared traversals have actually ended.
// Existing Original A/current-app assets are not modified by this finalizer.
import{readFile,writeFile,mkdir,symlink,access}from'node:fs/promises';import path from'node:path';import{createHash}from'node:crypto';import{screenshotWitnesses}from'./simulation-tour-equivalence.mjs';
const root='qa-tour',sha=b=>createHash('sha256').update(b).digest('hex'),summaries=[];
for(const kind of ['refined','b']){
 const input=`${root}/simulation-${kind}`,supp=`${input}-supplements`,output=`${input}-final`;
 const checkpoint=JSON.parse(await readFile(`${input}/checkpoint.json`,'utf8')),r=checkpoint.report,s=JSON.parse(await readFile(`${supp}/manifest.json`,'utf8'));
 if(!r.finished||checkpoint.queue.length||r.coverage.active||checkpoint.edges.some(([id])=>!checkpoint.processed.includes(id)))throw Error(`${kind}: unfinished canonical traversal; refusing finalization`);
 if(!s.finished||s.coverage.completedCases!==s.coverage.cases)throw Error(`${kind}: supplements are unfinished`);
 if(r.sha256!==sha(await readFile(r.source)))throw Error(`${kind}: source changed`);
 const witnesses=screenshotWitnesses(r);for(const[id]of checkpoint.edges)if(!witnesses.has(id))throw Error(`${kind}: attempted canonical edge lacks screenshot evidence ${id}`);
 const failures=[...r.failures,...s.failures];
 for(const f of r.failures)if(!r.manifest.some(e=>e.edgeKey===f.key))throw Error(`${kind}: failure lacks screenshot evidence: ${f.key}`);
 for(const f of s.failures)if(!s.manifest.some(e=>e.caseId===f.caseId&&e.status==='blocked'))throw Error(`${kind}: supplemental failure lacks screenshot evidence: ${f.caseId}`);
 const capturedSeeds=new Set(r.manifest.filter(e=>!e.path.length&&e.status==='captured').map(e=>e.seed.title));for(const seed of r.seeds)if(!capturedSeeds.has(seed.title))throw Error(`${kind}: uncaptured seed ${seed.title}`);
 await mkdir(output,{recursive:true});const manifest=[],ids=new Set();
 for(const[folder,entries]of [[input,r.manifest],[supp,s.manifest]])for(const e of entries){
  if(ids.has(e.file))throw Error('Duplicate frame ID '+e.file);ids.add(e.file);
  const origin=path.resolve(folder,e.file+'.jpg'),destination=path.resolve(output,e.file+'.jpg');await access(origin);try{await symlink(path.relative(output,origin),destination);}catch(error){if(error.code!=='EEXIST')throw error;}
  const staticPreview=!!e.seed?.staticPreview;
  const observed=e.observed?.title?`Observed: ${e.observed.title}. `:'';
  const blocked=e.status==='blocked'?`BLOCKED: ${(e.error||e.description||e.runtimeErrors?.join('; ')||'See coverage JSON').split('\n')[0]}. This is not successful activation. `:'';
  manifest.push({...e,title:(staticPreview?'Static atlas preview · ':'')+e.title,description:(staticPreview?'STATIC PREVIEW: atlas menu items have no selection callbacks. ':'')+blocked+observed+(e.description||''),sourceCapture:folder});
 }
 manifest.sort((a,b)=>a.chapter.localeCompare(b.chapter)||a.file.localeCompare(b.file,undefined,{numeric:true}));
 const aliases=JSON.parse(await readFile(`${input}/equivalence-migration-v2.json`,'utf8'));
 const resetParity=JSON.parse(await readFile('qa-tour/simulation-reset-parity.json','utf8'));if(!resetParity.passed)throw Error('Component-reset parity did not pass');
 const report={...r,harnessResetParity:resetParity,manifest,failures,sourceGraphAliases:aliases,canonicalEdgeScreenshotWitnesses:Object.fromEntries(witnesses),supplementalCoverage:s.coverage,supplementalCases:s.completedCases,supplementalScope:s.scope,blockedRequests:[...new Set([...r.blockedRequests,...s.blockedRequests])],runtimeErrors:[...r.runtimeErrors,...s.runtimeErrors],recoveredHarnessAttempts:[...(r.recoveredHarnessAttempts||[]),...(s.recoveredHarnessAttempts||[])],coverage:{...r.coverage,frames:manifest.length,traversalFrames:r.manifest.length,supplementalFrames:s.manifest.length,pending:0,active:0},finalizedAt:new Date().toISOString(),scope:'Separate execution of '+(kind==='b'?'Original B':'Refined')+'. Bounded canonical route/record, modal-family, input-validity and control/event traversal, with explicit alias witnesses for equivalent paths. Not every role/environment permutation, arbitrary input, repeated addition or native-device capability. Environment/accessibility fixtures and explicit touch-emulation, settled form and gesture supplements are included as separate chapters. Desktop emulation is not physical-device/native capability certification.'};
 await writeFile(`${output}/manifest.json`,JSON.stringify(report,null,2)+'\n');
 summaries.push({simulation:kind,title:report.title,output,frames:manifest.length,traversalFrames:r.manifest.length,supplementalFrames:s.manifest.length,seeds:r.seeds.length,canonicalEdges:checkpoint.edges.length,attemptedCanonicalEdges:checkpoint.edges.filter(([id])=>checkpoint.processed.includes(id)).length,legacyAliases:aliases.length,legacyPathsNotIndividuallyExecuted:aliases.filter(a=>!a.individuallyAttempted).length,blockedAttempts:failures.length,sourceSHA256:r.sha256,blockedAssetRequests:report.blockedRequests.length});
}
await writeFile(`${root}/simulation-finalization.json`,JSON.stringify(summaries,null,2)+'\n');console.log(JSON.stringify(summaries,null,2));
