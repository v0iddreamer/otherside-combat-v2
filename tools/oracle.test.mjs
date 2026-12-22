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
import { actorData } from '../scripts/features/forge/actor.mjs';
test('Oráculo · matilha tem liderança e ações distintas na ficha ProjectFU', () => {
  const normal = parse('um lobo normal').draft;
  const boss = interpret('um lobo chefe de matilha', normal, initial()).draft;
  for (const d of [normal, boss]) {
    const m = forge(d),
      attacks = actorData(d).items.filter((i) => i.type === 'basic');
    assert.equal(m.errors.length, 0);
    assert.equal(attacks.length, d === boss ? 2 : 1);
  }
  assert.equal(normal.rank, 'soldier');
  assert.equal(boss.rank, 'champion');
  assert.ok(boss.skills.includes('auraSlow'));
  assert.equal(boss.villain, '');
  assert.equal(parse('Loba alfa').draft.role, 'sentinel');
  assert.equal(parse('lobo chefe de matilha caçador').draft.role, 'hunter');
});
test('Bestiário pp. 37 e 45 · poder de ataque forte gasta escolha, salva restrições e alcance', () => {
  for (const [role, k, dmg, multi] of [
    ['hunter', 'huntStrong', 15, 2],
    ['saboteur', 'disruptStrong', 5, 1],
  ]) {
    const d = { ...initial(), name: 'Teste', role, extraAttacks: [], skills: [k], strongRanged: true };
    const m = forge(d);
    assert.equal(m.attacks[1].damage, dmg);
    assert.equal(m.attacks[1].multi, multi);
    const second = actorData(d).items.filter((i) => i.type === 'basic')[1];
    assert.equal(second.system.type.value, 'ranged');
    assert.match(second.system.description, /próximo turno/);
    assert.ok(forge({ ...d, skills: [k, k] }).errors.length);
  }
  assert.equal(forge(parse('Lobo com dois ataques').draft).attacks.length, 2);
});
test('Básico p. 303 · ataques adicionais independentes, sem herdar poderes do primeiro', () => {
  const extra = { name: 'Uivo', first: 'ins', second: 'wlp', range: 'ranged', type: 'ice' };
  const d = {
    ...initial(),
    name: 'Teste',
    method: 'base',
    species: 'beast',
    skills: ['multi', 'damage'],
    extraAttacks: [extra, { ...extra, name: 'Garra', type: 'physical', range: 'melee' }],
  };
  const m = forge(d);
  assert.deepEqual(m.errors, []);
  assert.deepEqual(
    m.attacks.map((a) => [a.damage, a.multi]),
    [
      [10, 2],
      [5, 1],
      [5, 1],
    ],
  );
  assert.equal(actorData(d).items.filter((a) => a.type === 'basic').length, 3);
  assert.ok(forge({ ...d, extraAttacks: [{ ...extra, first: 'fake' }] }).errors.length);
});
