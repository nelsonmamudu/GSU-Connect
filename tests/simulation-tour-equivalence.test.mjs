import test from 'node:test';import assert from 'node:assert/strict';
import{canonicalEdge as key,normalizedLabel}from'../scripts/simulation-tour-equivalence.mjs';
const state={route:{tab:'pulse',route:['post',{id:'p1'}],layer:'page',account:'approved',role:'student'},fields:[],text:'Post sample'};
const click={kind:'click',label:'Share',target:{text:'Share',sig:'BUTTON||Share||Share|onClick',nth:0,disabled:false}};
test('same named control shares an edge across origin tab and role only',()=>{assert.equal(key(state,click),key({...state,route:{...state.route,tab:'campus',role:'admin'}},click));});
test('different source record IDs remain separate',()=>{assert.notEqual(key(state,click),key({...state,route:{...state.route,route:['post',{id:'p2'}]}},click));});
test('account gates remain separate',()=>{assert.notEqual(key(state,click),key({...state,route:{...state.route,account:'signedout'}},click));});
test('password validation classes remain separate',()=>{const field={text:'Password',type:'password'};assert.notEqual(key({...state,fields:[{...field,value:'short'}]},click),key({...state,fields:[{...field,value:'TourSample42!'}]},click));});
test('menu families retain distinct menu contents',()=>{const a={...state,route:{layer:'menu'},text:'Save Copy link Share to chat Report'};assert.notEqual(key(a,click),key({...a,text:'Reply Copy Star Forward Report'},click));});
test('unnamed controls retain local panel discriminator',()=>{const a={...click,label:'BUTTON',target:{...click.target,text:'BUTTON',sig:'BUTTON||||BUTTON|onClick'}};assert.notEqual(key({...state,text:'People'},a),key({...state,text:'Market'},a));});
test('calendar numeric day labels are not counter aliases',()=>{assert.equal(normalizedLabel('12'),'12');const d=n=>({...click,label:String(n),target:{...click.target,text:String(n),sig:`BUTTON||||${n}|onClick`}});assert.notEqual(key(state,d(12)),key(state,d(13)));});
test('disabled and enabled controls are not merged',()=>{assert.notEqual(key(state,click),key(state,{...click,target:{...click.target,disabled:true}}));});

test('legacy attempted edges obtain screenshot witnesses without inventing success',async()=>{
 const {screenshotWitnesses}=await import('../scripts/simulation-tour-equivalence.mjs');
 const seed={title:'Post fixture',route:'post',props:{id:'p1'}};
 const report={manifest:[
  {file:'parent',seed,path:[],status:'captured',observed:state},
  {file:'blocked-child',edgeKey:'legacy-key',seed,path:[click],status:'blocked',observed:state},
 ]};
 const witnesses=screenshotWitnesses(report);
 assert.deepEqual(witnesses.get(key(state,click)),[{file:'blocked-child',status:'blocked'}]);
 assert.deepEqual(witnesses.get('legacy-key'),[{file:'blocked-child',status:'blocked'}]);
 assert.equal(witnesses.has('unexecuted-key'),false);
});

test('B GPA preserves five original row occurrences and first added row',()=>{
 const s={...state,route:{route:['gpa',null,null],layer:'page'},fields:[]};
 const a=n=>({...click,target:{...click.target,nth:n}});
 for(let i=0;i<5;i++)assert.notEqual(key(s,a(i)),key(s,a(i+1)));
 assert.equal(key(s,a(5)),key(s,a(6)));assert.equal(key(s,a(6)),key(s,a(12)));
});
test('extra B GPA rows retain novel field validity classes, not endless identical copies',()=>{
 const field={text:'Course code',type:'text',value:'NEW 101'};
 const s={...state,route:{route:['gpa',null,null],layer:'page'},fields:Array(6).fill(field)};
 assert.equal(key(s,click),key({...s,fields:Array(10).fill(field)},click));
 assert.notEqual(key(s,click),key({...s,fields:[...s.fields,{...field,value:''}]},click));
 const refined={...s,route:{route:['gpa',null],layer:'page'}};
 assert.notEqual(key(refined,click),key({...refined,fields:Array(10).fill(field)},click));
});

test('replay-generated post/group timestamps share families while fixture IDs stay distinct',()=>{
 const s=id=>({...state,route:{...state.route,route:['post',{id}]}});
 assert.equal(key(s('np1797088034159'),click),key(s('np1797088041694'),click));
 assert.notEqual(key(s('p1'),click),key(s('p2'),click));
 assert.notEqual(key(s('p1'),click),key(s('np1797088034159'),click));
 const group=id=>({...state,route:{...state.route,route:['thread',{id}]}});
 assert.equal(key(group('g1797088034159'),click),key(group('g1797088041694'),click));
 assert.notEqual(key(group('c1'),click),key(group('g1797088034159'),click));
});
