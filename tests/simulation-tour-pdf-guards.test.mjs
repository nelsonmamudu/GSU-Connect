import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdir,mkdtemp,writeFile,rm} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import path from 'node:path';

// No Chromium or source ZIP is needed: rejection must precede any print attempt.
for(const [name,state] of [
  ['unfinished traversal',{finished:false,coverage:{pending:0,active:0}}],
  ['queued work',{finished:true,coverage:{pending:1,active:0}}],
  ['in-flight work',{finished:true,coverage:{pending:0,active:1}}],
]){
  test(`simulation PDF refuses ${name}`,async()=>{
    await mkdir('.cache',{recursive:true});
    const folder=await mkdtemp(path.resolve('.cache/simulation-pdf-guard-'));
    try{
      await writeFile(path.join(folder,'manifest.json'),JSON.stringify({kind:'prototype',simulation:'refined',title:'Refined · interaction atlas',manifest:[],...state}));
      const env={...process.env};delete env.TOUR_ALLOW_PARTIAL;
      const result=spawnSync(process.execPath,['scripts/make-interaction-pdf.mjs',folder,path.join(folder,'must-not-exist.pdf')],{env,encoding:'utf8'});
      assert.equal(result.status,1);
      assert.match(result.stderr,/Simulation traversal is unfinished/);
      assert.doesNotMatch(result.stdout,/Printed|WROTE/);
    }finally{await rm(folder,{recursive:true,force:true});}
  });
}
