import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const source=await readFile(new URL('../scripts/capture-simulation-tours.mjs',import.meta.url),'utf8');
const inspectCode=source.slice(source.indexOf('async function inspect('),source.indexOf('\nfunction actions('));
const openCode=source.slice(source.indexOf('async function open('),source.indexOf('// Enumerate topmost'));
test('new observations clear stale attributes including hidden prior layers',async()=>{
 const stale={removeAttribute(k){this[k]=undefined},'data-tour-control':'0','data-tour-scroll':'0'};
 const root={...stale,dataset:{},querySelectorAll(selector){return selector.includes('data-tour-control')?[stale]:[]},getClientRects(){return[{}]},closest(){return null},getAttribute(){return null},matches(){return false},querySelector(){return null},innerText:'Fixture'};
 const inspect=new Function('phone','kind','document','getComputedStyle',inspectCode+';return inspect;')('.ios','refined',{querySelector(){return root}},()=>({visibility:'visible'}));
 const previous=global.window;global.window={__simTour:{app:{stack:[],prefs:{}},tab:'pulse'}};
 try{await inspect({evaluate:async(fn,arg)=>fn(arg)});assert.equal(stale['data-tour-control'],undefined);assert.equal(stale['data-tour-scroll'],undefined);}finally{global.window=previous;}
});
test('a dead fixture remount after source crash falls back to fresh navigation',async()=>{
 const report={};let navigations=0,waits=0;
 const open=new Function('base','kind','phone','report','perform',openCode+';return open;')('http://fixture','refined','.ios',report,()=>{});
 const p={url:()=> 'http://fixture/refined',evaluate:async()=>true,waitForFunction:async()=>{if(++waits===1)throw Error('dead React setter')},goto:async()=>{navigations++},waitForTimeout:async()=>{},locator:()=>({scrollIntoViewIfNeeded:async()=>{}})};
 await open(p,{title:'After source crash'});assert.equal(navigations,1);assert.equal(waits,2);assert.equal(report.fixtureResetFallbacks.length,1);
});
