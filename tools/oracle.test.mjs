import test from 'node:test';
import assert from 'node:assert/strict';
import { interpret, importDraft, promptFor } from '../scripts/features/forge/oracle.mjs';
import { initial } from '../scripts/features/forge/ui.mjs';
import { forge } from '../scripts/features/forge/rules.mjs';
const parse = (t) => interpret(t, initial(), initial());
const sample = {
  name: 'Vigia',
  traits: ['frio', 'leal', 'solitário', 'antigo'],
  role: 'sentinel',
  species: 'construct',
  rank: 'elite',
  level: 10,
  damage: 'ice',
  attack: 'Lança',
  skills: ['multi'],
};
const read = (overrides) => importDraft(JSON.stringify({ ...sample, ...overrides }), initial(), initial());
test('Oráculo · exemplo da campanha e patamar do grupo', () => {
  const { draft: d } = parse(
    'Cavaleiro morto-vivo de gelo que protege ruínas, chefe para quatro heróis de nível 6, agressivo em Crise.',
  );
  assert.deepEqual(
    [d.species, d.role, d.damage, d.x, d.level, d.crisisMove, d.villain],
    ['undead', 'sentinel', 'ice', 4, 10, 'F', ''],
  );
  assert.equal(forge(d).n, 4);
  assert.equal(d.publish, false);
  assert.throws(() => parse('Lobo nível 12'), /intermediários/);
  assert.throws(() => parse('Qualquer coisa'), /Não reconheci/);
});
test('Oráculo · invocação não concede PU e não cria Vilão', () => {
  const d = parse('Chefe necromante que invoca reforços');
  assert.notEqual(d.draft.boss, 'summon');
  assert.ok(d.notices.some((n) => n.includes('Ultima')));
  assert.equal(parse('Chefe necromante vilão maior que convoca reforços').draft.boss, 'summon');
  assert.equal(parse('Lobo de gelo sem invocação').draft.rank, 'soldier');
});
test('Oráculo · importação usa apenas o catálogo e rejeita escrita arbitrária', () => {
  assert.equal(forge(read({})).maxHP, 120);
  for (const obj of [
    { hp: 200 },
    { publish: true },
    { img: 'a' },
    { name: '<img>' },
    { attack: '@UUID[a]' },
    { skills: ['falso'] },
    { level: 6 },
    { rank: 'soldier' },
    { role: 'mage', spell: 'Curar' },
    { villain: 'supremo' },
    { x: 8 },
    { system: {} },
    { traits: ['a', 'b', 'c'] },
  ]) {
    assert.throws(() => read(obj), JSON.stringify(obj));
  }
  assert.throws(() => importDraft('{"__proto__":{}}', initial(), initial()));
  assert.throws(() => importDraft('texto', initial(), initial()));
  assert.equal(importDraft('```json\n' + JSON.stringify(sample) + '\n```', initial(), initial()).name, 'Vigia');
});
test('Oráculo · escolhas fixas e contexto mínimo', () => {
  const seed = { ...initial(), role: 'mage', img: 'privado.png', manual: 'Segredo oculto', theme: 'esquecido' };
  const locks = new Set(['role']);
  const { draft } = interpret('Lobo caçador de gelo', seed, initial(), {}, locks);
  assert.equal(draft.role, 'mage');
  assert.equal(draft.spell, 'Glacies');
  assert.throws(() => importDraft(JSON.stringify(sample), seed, initial(), locks), /fixada/);
  const text = promptFor('Lobo', seed, { group: 6, entries: [{ name: 'secreto' }] }, locks);
  assert.doesNotMatch(text, /privado|segredo|secreto/i);
  assert.match(text, /esquecido/);
});
