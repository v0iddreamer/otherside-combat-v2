import test from 'node:test';
import assert from 'node:assert/strict';
import { openRoster, addOpponents, rosterHtml } from '../scripts/features/forge/roster.mjs';
import { MODULE_ID } from '../scripts/util.mjs';

const list = (...items) =>
  Object.assign(items, {
    get(id) {
      return this.find((i) => i.id === id);
    },
  });
function setup() {
  const hero = { type: 'character', id: 'hero', hasPlayerOwner: true, name: 'Luna' };
  const npc = {
    type: 'npc',
    id: 'wolf',
    uuid: 'Actor.wolf',
    name: 'Lobo',
    documentName: 'Actor',
    system: { level: { value: 10 } },
    getFlag: (_, key) => key === 'forge',
    getTokenDocument: async (pos) => ({
      toObject: () => ({ ...pos, actorId: 'wolf', texture: { scaleX: 1 }, actorLink: true }),
    }),
  };
  const map = {
    id: 'map',
    documentName: 'Scene',
    tokens: [],
    getFlag: (_, key) => (key === 'explore' ? { on: true } : null),
  };
  const settings = { exploreBattle: { campo: 'Scene.map' } };
  const arena = {
    id: 'arena',
    tokens: [],
    documentName: 'Scene',
    getFlag: (_, key) => (key === 'stageKind' ? 'arena' : null),
    async activate() {
      canvas.scene = arena;
    },
    async createEmbeddedDocuments(type, docs) {
      assert.equal(type, 'Token');
      return docs.map((data) => {
        const hp = { max: 70, value: 3 };
        const token = {
          ...data,
          id: 't' + this.tokens.length,
          width: 1,
          height: 1,
          actor: {
            ...npc,
            isToken: true,
            system: { resources: { hp } },
            update: async (values) => {
              hp.value = values['system.resources.hp.value'];
            },
          },
        };
        this.tokens.push(token);
        return token;
      });
    },
    async updateEmbeddedDocuments() {},
    async deleteEmbeddedDocuments(type, ids) {
      this.tokens = this.tokens.filter((t) => !ids.includes(t.id));
    },
  };
  globalThis.canvas = {
    scene: map,
    ready: true,
    grid: { size: 120 },
    dimensions: { sceneRect: { x: 0, y: 0, width: 2000, height: 1125 } },
  };
  globalThis.game = {
    user: { isGM: true },
    users: [],
    actors: list(hero, npc),
    combats: list(),
    scenes: list(map, arena),
    settings: { get: (_, k) => settings[k], set: (_, k, v) => (settings[k] = v) },
  };
  globalThis.Hooks = { on: () => 1, off: () => {} };
  globalThis.fromUuid = async (uuid) => (uuid === npc.uuid ? npc : map);
  globalThis.ui = {
    notifications: {
      info() {},
      error(msg) {
        throw Error(msg);
      },
    },
  };
  globalThis.foundry = {
    applications: {
      api: {
        DialogV2: {
          wait: async (opts) => {
            assert.match(opts.content, /Lobo/);
            return opts.buttons[0].callback(null, {
              form: {
                querySelectorAll: (k) =>
                  k.includes('hero') ? [{ value: hero.id }] : [{ dataset: { id: npc.id }, valueAsNumber: 2 }],
              },
            });
          },
        },
      },
    },
    utils: { setProperty: (o, k, v) => (o[k] = v) },
  };
  globalThis.CONFIG = {
    Combat: {
      documentClass: {
        create: async (data) => {
          assert.equal(data.scene, arena.id);
          assert.equal(data.flags[MODULE_ID].origin, map.id);
          const c = {
            id: 'fight',
            scene: arena,
            combatants: [],
            async createEmbeddedDocuments(type, rows) {
              assert.equal(type, 'Combatant');
              this.combatants.push(
                ...rows.map((row) => ({
                  ...row,
                  actor: game.actors.get(row.actorId),
                  token: arena.tokens.find((t) => t.id === row.tokenId),
                })),
              );
            },
            async startCombat() {
              this.started = true;
            },
          };
          game.combats.push(c);
          game.combat = c;
          return c;
        },
      },
    },
  };
  return { map, arena, settings, npc, hero };
}
test('Mesa abre arena separada mesmo quando o mapa é o cenário configurado. Duas cópias, depois reforços.', async () => {
  const { map, arena, settings, npc } = setup();
  await openRoster();
  assert.equal(settings.exploreReturn.scene, map.id);
  assert.equal(canvas.scene, arena);
  assert.equal(map.tokens.length, 0);
  const c = game.combat;
  assert.equal(c.combatants.length, 3);
  assert.ok(arena.tokens.every((t) => !t.actorLink && t.disposition === -1 && t.actor.system.resources.hp.value === 70));
  arena.tokens[0].actor.system.resources.hp.value = 1;
  assert.equal(arena.tokens[1].actor.system.resources.hp.value, 70);
  c.started = false;
  await addOpponents(c, [npc]);
  c.started = true;
  await openRoster(npc);
  assert.equal(c.combatants.length, 6);
  assert.equal(game.combats.length, 1);
  assert.equal(arena.tokens[0].actor.system.resources.hp.value, 1);
});
test('Preparação anterior no mapa é reaberta com os participantes na arena sem apagar documentos', async () => {
  const { map, arena, settings, npc, hero } = setup();
  const past = { scene: map, id: 'old', combatants: [{ actor: npc }, { actor: hero }] };
  game.combats.push(past);
  game.combat = past;
  settings.staging = { scene: map.id, combat: past.id };
  await openRoster(null, past);
  assert.equal(game.combat.scene, arena);
  assert.deepEqual(settings.staging, {});
  assert.equal(past.combatants.length, 2);
  assert.equal(past.scene, map);
});
test('Bloqueia inserção no mapa e desfaz só os tokens novos se o rastreador falhar', async () => {
  const { map, arena, npc } = setup();
  const c = {
    id: 'fight',
    scene: map,
    combatants: [],
    createEmbeddedDocuments: async () => {
      throw Error('falha');
    },
  };
  game.combats.push(c);
  await assert.rejects(addOpponents(c, [npc]), /arena/);
  canvas.scene = c.scene = arena;
  arena.tokens.push({ id: 'old' });
  await assert.rejects(addOpponents(c, [npc]), /falha/);
  assert.deepEqual(arena.tokens, [{ id: 'old' }]);
  game.user.isGM = false;
  await assert.rejects(addOpponents(c, [npc]));
});
test('Quantidade pré-selecionada para ficha salva, com nomes escapados', () => {
  const { npc } = setup();
  const html = rosterHtml([], [{ ...npc, name: '<Lobo>' }], new Set(), new Map([['wolf', 1]]), true);
  assert.match(html, /&lt;Lobo&gt;/);
  assert.match(html, /data-id="wolf"[^>]*value="1"/);
});
