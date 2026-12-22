import test from 'node:test';
import assert from 'node:assert/strict';
import { initBattleStats, highlights, forget, outcomeOf } from '../scripts/battle-stats.mjs';
import { MODULE_ID } from '../scripts/util.mjs';

test('PV efetivos, autoria, persistência e fim após o último inimigo',async () => {
  const hooks = {};
  let finished=0;
  globalThis.Hooks = {on:(event,fn)=>{hooks[event]=fn;},callAll:(_name,_event,register)=>register(()=>finished++)};
  const unit = (name,type='character') => ({actor:{name,id:name,uuid:'Actor.'+name,type,system:{resources:{hp:{value:60,max:60}}}}});
  const luna = unit('Luna'), healer = unit('Sussubean'), wolf = unit('Wolf','npc');
  const list = [luna,healer,wolf];
  let saved, ended=0, prompts=0;
  const combat = {id:'battle',started:true,isTurnStarted:true,combatant:luna,round:1,
    combatants:new Set(list), getFlag:()=>saved,setFlag:(_module,_flag,data)=>{saved=data;},delete:()=>++ended};
  globalThis.game = {combat,user:{id:'gm'},users:{activeGM:{id:'gm'}}};
  globalThis.foundry={applications:{api:{DialogV2:{wait:async opts=>{
    assert.equal(ended,0);
    assert.equal(opts.buttons[0].default,true);
    prompts++;
    if(prompts===1)return 'keep';
    if(prompts===2){wolf.defeated=false;hooks.updateCombatant();}
    return opts.buttons[1].callback();
  }}}}};
  initBattleStats();
  const apply = (unit,source,amount) => {
    const hp = unit.actor.system.resources.hp;
    hp.value = Math.min(hp.max,Math.max(0,hp.value+amount));
    hooks.updateActor();
    hooks.updateToken();
    const renderData={};
    hooks['projectfu.events.resource']({source,amount,resource:'hp',renderData});
    assert.equal(renderData.flags[MODULE_ID].hpSource,source.actor.uuid);
    hooks.createChatMessage({speaker:{actor:unit.actor.id},flags:renderData.flags});
  };
  apply(wolf,luna,-19);
  apply(luna,wolf,-14);
  combat.round++;
  hooks.updateCombat();
  apply(luna,healer,40);
  apply(wolf,luna,-17);
  await new Promise(resolve=>setTimeout(resolve,10));
  forget(combat);
  hooks.canvasReady();
  assert.equal(outcomeOf(combat),null);
  apply(wolf,luna,-60);
  assert.equal(outcomeOf(combat),'win');
  wolf.actor.system.resources.hp.value=1;
  hooks.updateActor();
  assert.equal(outcomeOf(combat),null);
  wolf.defeated=true;
  hooks.updateCombatant();
  await new Promise(resolve=>setTimeout(resolve,750));
  assert.equal(ended,0);
  wolf.defeated=false;
  hooks.updateCombatant();
  wolf.defeated=true;
  hooks.updateCombatant();
  await new Promise(resolve=>setTimeout(resolve,750));
  assert.equal(ended,0);
  wolf.defeated=true;
  hooks.updateCombatant();
  await new Promise(resolve=>setTimeout(resolve,750));
  assert.equal(prompts,3);
  assert.equal(ended,1);
  assert.equal(finished,1);
  assert.deepEqual(highlights(combat).rows.map(([,x])=>x),[
    {name:'Luna',value:60},{name:'Sussubean',value:14},{name:'Luna',value:14}
  ]);
  forget(combat);
  wolf.defeated=false;
  luna.defeated=healer.defeated=true;
  assert.equal(outcomeOf(combat),'lose');
  wolf.defeated=true;
  assert.equal(outcomeOf(combat),'end');
  combat.combatants.delete(wolf);
  assert.equal(outcomeOf(combat),null);
});
