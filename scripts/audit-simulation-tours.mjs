// Integrity/coverage audit. --require-complete refuses unfinished or blocked books.
import{readFile,readdir,writeFile}from'node:fs/promises';import{createHash}from'node:crypto';import path from'node:path';import{screenshotWitnesses}from'./simulation-tour-equivalence.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex');
const required=process.argv.includes('--require-complete');const results=[];
for(const kind of ['refined','b']){
 const dir=`qa-tour/simulation-${kind}`,q=JSON.parse(await readFile(`${dir}/checkpoint.json`,'utf8')),r=q.report;
 const ids=new Set(),missing=[],bad=[];for(const e of r.manifest){if(ids.has(e.file))bad.push(`Duplicate frame ${e.file}`);ids.add(e.file);try{const b=await readFile(`${dir}/${e.file}.jpg`);if(b[0]!==255||b[1]!==216)bad.push(`Invalid JPEG ${e.file}`);}catch{missing.push(e.file);}if(!Array.isArray(e.path)||!e.seed)bad.push(`Missing execution recipe ${e.file}`);}
 const attempted=new Set(q.processed),pending=q.queue.length,remaining=q.edges.filter(([id])=>!attempted.has(id)).length;
 const witnesses=screenshotWitnesses(r),unwitnessedEdges=q.edges.filter(([id])=>attempted.has(id)&&!witnesses.has(id)).map(([id])=>id);
 const registry=r.sourceRegistry||{},source=await readFile(r.source),sourceMatches=sha(source)===r.sha256;
 const coveredSeeds=new Set(r.manifest.filter(e=>!e.path.length&&e.status==='captured').map(e=>e.seed.title));const uncapturedSeeds=r.seeds.filter(s=>!coveredSeeds.has(s.title)).map(s=>s.title);
 const sourceFiles={};async function walk(folder){for(const e of await readdir(folder,{withFileTypes:true})){const p=path.join(folder,e.name);if(e.isDirectory())await walk(p);else sourceFiles[path.relative('qa-tour/simulation-source',p)]=sha(await readFile(p));}}await walk('qa-tour/simulation-source/src');
 const undocumentedFailures=r.failures.filter(f=>!r.manifest.some(e=>e.edgeKey===f.key));
 const captureTypes={};for(const e of r.manifest){const k=e.path.at(-1)?.kind||'fixture';captureTypes[k]=(captureTypes[k]||0)+1;}
 const audit={simulation:kind,title:r.title,auditedAt:new Date().toISOString(),finished:r.finished,pendingJobs:pending,unattemptedEdges:remaining,discoveredEdges:q.edges.length,attemptedEdges:q.edges.filter(([id])=>attempted.has(id)).length,frames:r.manifest.length,seedFixtures:r.seeds.length,uncapturedSeeds,documentedBlockedAttempts:r.failures.length-undocumentedFailures.length,unresolvedCaptureAttempts:undocumentedFailures.length,runtimeErrors:r.runtimeErrors.length,depthLimitedCandidates:r.depthLimited?.length||0,sourceMatches,sourceFiles,registry,captureTypes,blockedRequests:r.blockedRequests,missingImages:missing,integrityErrors:bad,unwitnessedAttemptedEdges:unwitnessedEdges,completeWithinDeclaredBounds:!!r.finished&&!pending&&!remaining&&!uncapturedSeeds.length&&!undocumentedFailures.length&&sourceMatches&&!missing.length&&!bad.length&&!unwitnessedEdges.length};
 await writeFile(`${dir}/integrity-audit.json`,JSON.stringify(audit,null,2)+'\n');results.push({...audit,sourceFiles:undefined,registry:undefined,blockedRequests:undefined});
}
console.log(JSON.stringify(results,null,2));if(results.some(r=>r.missingImages.length||r.integrityErrors.length||r.unwitnessedAttemptedEdges.length||!r.sourceMatches)||(required&&results.some(r=>!r.completeWithinDeclaredBounds)))process.exitCode=1;
