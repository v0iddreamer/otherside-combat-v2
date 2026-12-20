import test from 'node:test';
import assert from 'node:assert/strict';
import { composeEncounter, Encounters } from '../scripts/features/encounters/encounter.mjs';
import { AZURE_ADVERSARIES } from '../scripts/features/encounters/habitats.mjs';

const npc = (uuid,soldiers=1,villain=false)=>({uuid,prof:{soldiers,villain}});
test('sorteio varia a formação mesmo com pontuações empatadas',()=>{
  const pool = ['a','b','c','d','e'].map(id=>npc(id));
  const first=composeEncounter(pool,4,[],()=>.5);
  const second=composeEncounter(pool,4,first,()=>.5);
  assert.equal(new Set(first).size,4);
  assert.equal(new Set(second).size,4);
  assert.notDeepEqual(new Set(first),new Set(second));
});
test('respeita equivalência, ficha única e vilão sem duplicação',()=>{
  const a=npc('a'), b=npc('b',2), v=npc('v',3,true);
  assert.deepEqual(composeEncounter([a],3),[a,a,a]);
  assert.deepEqual(composeEncounter([v],6),[]);
  assert.deepEqual(composeEncounter([b],3),[]);
  assert.deepEqual(composeEncounter([a,b,v],6),[a,b,v]);
});
test('floresta filtra terreno, nível e exclusões do mestre',async t=>{
  const old=globalThis.game;
  t.after(()=>{globalThis.game=old;});
  const row=(_id,name,value=10)=>({_id,name,uuid:_id,system:{level:{value}}});
  const golem=row('xCRCIiAbfrGFOWZz','Wood Golem');
  const list=[golem,row('eRHuGo9cEfUzVkEC','Black Wolf'),row('gD9Yg2PP0J4LSJmu','Goblin Assassin'),
    row('QXxl7mDDFBWfmQFa','Anaconda',5),row('vGaBWQ2agl36VOko','Cactus Leshy')];
  globalThis.game={settings:{get:()=>({floresta:{off:[golem.uuid]}})},
    modules:new Map([['fu-azure-compendia',{active:true}]]),
    packs:new Map([[AZURE_ADVERSARIES,{getIndex:async()=>list}]])};
  const heroes=Array.from({length:4},()=>({system:{level:{value:6}}}));
  const result=await Encounters.build({place:'floresta',diff:'normal',heroes});
  assert.equal(result.turns,4);
  assert.deepEqual(new Set(result.entries.map(x=>x.name)),new Set(['Black Wolf','Goblin Assassin']));
});
