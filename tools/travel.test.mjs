import test from 'node:test';
import assert from 'node:assert/strict';
import { travelMods, transport } from '../scripts/explore-travel.mjs';
import { Explore } from '../scripts/explore.mjs';

test('cozinheiro precisa de Culinária e o veículo exige escolha explícita', () => {
  const hero = {name:'SussuBean',items:[{name:'Cozinheiro Viajante'},{name:'Moto',uuid:'bike',type:'classFeature',system:{data:{distanceMultiplier:2}}}]};
  assert.equal(travelMods([hero]).cook.length,0);
  hero.items.push({name:'Culinária'});
  const mods = travelMods([hero]);
  assert.equal(mods.cook.length,1);
  assert.equal(transport(mods).current.mult,1);
  assert.equal(transport(mods,'bike').current.mult,2);
  assert.equal(transport(mods,'air').current.mult,3);
  assert.equal(transport(mods,'removed').current.mult,1);
});

test('a névoa cobre também os hexágonos parciais nas bordas', () => {
  globalThis.canvas={dimensions:{sceneRect:{x:0,y:0,width:250,height:250}},grid:{getOffset:({x,y})=>({i:Math.floor(y/100),j:Math.floor(x/100)})}};
  const hexes=Explore._allHexes();
  assert.ok(hexes.includes('-1,0') && hexes.includes('2,3'));
});

test('votação descarta usuários inativos e destinos fora da vizinhança', () => {
  const x=Object.assign(Object.create(Explore),{votes:new Map(),_voters:()=>[{id:'a'}],partyHex:()=>'0,0',neighbors:()=>['0,1']});
  x._applyVote('b','0,1');
  x._applyVote('a','0,3');
  assert.equal(x.votes.size,0);
});
