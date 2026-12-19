import {test} from 'node:test';
import assert from 'node:assert/strict';
import {collectExportPages} from '../src/services/exportPagination';
test('exports beyond earlier caps and propagates page failures', async () => {
 const source=Array.from({length:2501},(_,i)=>i), calls:number[]=[];
 const result=await collectExportPages(async (from,to)=>{calls.push(from);return source.slice(from,to+1);});
 assert.deepEqual(result,source); assert.deepEqual(calls,[0,500,1000,1500,2000,2500]);
 await assert.rejects(collectExportPages(async from=>{if(from===500)throw new Error('page failed');return source.slice(0,500);}),/page failed/);
});
