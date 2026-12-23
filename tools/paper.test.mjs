import test from 'node:test';
import assert from 'node:assert/strict';
import {turnTo,position} from '../scripts/features/baralho/wheel.mjs';

test('Baralho: giro horário sem volta extra, inclusive após interrupção',()=>{
  for(let n=1;n<=12;n++)for(let i=0;i<n;i++)for(const start of [-3,0,1.375,10.25]){
    const end=turnTo(start,i,n);
    assert.ok(end>=start && end<start+n);
    assert.equal(turnTo(end,i,n),end);
    assert.equal(position(i,end,n).depth,1);
    for(let j=0;j<n;j++)if(j!==i){
      const back=position(j,end,n),front=position(i,end,n);
      assert.ok(back.y<front.y && back.size<front.size);
    }
  }
  assert.ok(position(0,.1,4).x<position(0,0,4).x);
});
