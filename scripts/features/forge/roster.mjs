import { MODULE_ID, esc, setting } from '../../util.mjs';
import { foesOf } from '../../fu.mjs';
import { explorationMap, spawnEnemies } from '../../scenes.mjs';

let busy = false;
const forged = (a) => a.type === 'npc' && !!a.getFlag(MODULE_ID, 'forge');
const party = (c) =>
  Array.from(c?.combatants ?? [])
    .map((x) => x.actor)
    .filter((a) => a?.type === 'character');
function current() {
  const id = setting('staging')?.combat;
  const combat = (id && game.combats.get(id)) || game.combat;
  return combat?.scene?.id === canvas.scene?.id ? combat : null;
}
export async function addOpponents(combat, actors) {
  if (!game.user.isGM || !combat?.scene || !actors.length || actors.some((a) => a?.type !== 'npc'))
    throw Error('Selecione criaturas válidas.');
  const scene = combat.scene;
  const tokens = await spawnEnemies(scene, actors, true, foesOf(combat).length);
  try {
    if (canvas.scene?.id !== scene.id || !game.combats.get(combat.id))
      throw Error('O encontro mudou. Abra a seleção novamente.');
    await combat.createEmbeddedDocuments(
      'Combatant',
      tokens.map((t) => ({ tokenId: t.id, actorId: t.actorId, sceneId: scene.id, hidden: false })),
    );
  } catch (err) {
    await scene.deleteEmbeddedDocuments(
      'Token',
      tokens.map((t) => t.id),
    );
    throw err;
  }
  if (!combat.started) {
    const { arrange } = await import('../../staging.mjs');
    await arrange(combat, false);
  }
}
export function rosterHtml(heroes, creatures, selected, counts, adding) {
  const heroRows = heroes
    .map(
      (a) =>
        `<label><input type="checkbox" name="hero" value="${esc(a.id)}" ${selected.has(a.id) ? 'checked' : ''}>${esc(a.name)}</label>`,
    )
    .join('');
  const npcRows = creatures
    .map(
      (a) =>
        `<label><span>${esc(a.name)} <small>NV ${esc(a.system.level?.value ?? '—')}</small></span><input type="number" name="copies" data-id="${esc(a.id)}" min="0" step="1" value="${counts.get(a.id) ?? 0}"></label>`,
    )
    .join('');
  return `<div class="os-roster">${adding ? '' : '<h3>Heróis</h3><div>' + heroRows + '</div>'}<h3>Criaturas · quantidade</h3><div>${npcRows || 'Crie uma ficha na Forja para adicioná-la aqui.'}</div><p>${adding ? 'Cada cópia entra no encontro atual com PV próprios.' : 'O encontro será aberto em uma arena separada. As fichas originais serão preservadas.'}</p></div>`;
}
export async function openRoster(preselect = null, source = null) {
  if (!game.user.isGM || busy) return;
  const scene = canvas?.scene;
  if (!scene) return ui.notifications.warn('Abra uma cena antes.');
  busy = true;
  try {
    const combat = source || current();
    if (combat && combat.scene?.id !== scene.id) throw Error('Abra a cena do encontro.');
    const map = explorationMap(scene);
    if (map && combat?.started) throw Error('Encerre o combate que está em andamento no mapa antes de preparar a arena.');
    const adding = !!combat && !map;
    const { Explore } = await import('../../explore.mjs');
    const selected = new Set((combat ? party(combat) : Explore.heroes()).map((a) => a.id));
    const heroes = game.actors.filter((a) => a.type === 'character');
    if (!selected.size) for (const a of heroes) if (a.hasPlayerOwner) selected.add(a.id);
    const counts = new Map();
    if (map && combat)
      for (const c of foesOf(combat)) {
        const id = c.actor.id;
        counts.set(id, (counts.get(id) || 0) + 1);
      }
    if (preselect) counts.set(preselect.id, Math.max(1, counts.get(preselect.id) || 0));
    const creatures = game.actors
      .filter((a) => a.type === 'npc' && (forged(a) || counts.has(a.id)))
      .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
    const choice = await foundry.applications.api.DialogV2.wait({
      window: { title: adding ? 'Adicionar criaturas' : 'Preparar combate' },
      position: { width: 480 },
      rejectClose: false,
      content: rosterHtml(heroes, creatures, selected, counts, adding),
      buttons: [
        {
          action: 'ok',
          label: adding ? 'Adicionar ao combate' : 'Abrir arena',
          default: true,
          callback: (_, b) => ({
            heroes: [...b.form.querySelectorAll('[name=hero]:checked')].map((i) => i.value),
            copies: [...b.form.querySelectorAll('[name=copies]')].map((i) => [i.dataset.id, i.valueAsNumber]),
          }),
        },
        { action: 'cancel', label: 'Cancelar' },
      ],
    });
    if (!choice?.copies) return;
    if (canvas.scene?.id !== scene.id || (!source && current()?.id !== combat?.id))
      throw Error('O encontro mudou. Abra a seleção novamente.');
    const actors = [];
    for (const [id, n] of choice.copies) {
      if (!Number.isSafeInteger(n) || n < 0) throw Error('Use uma quantidade inteira não negativa por ficha.');
      if (!n) continue;
      const a = game.actors.get(id);
      if (a?.type !== 'npc') throw Error('Uma ficha saiu da biblioteca. Abra a seleção novamente.');
      for (let i = 0; i < n; i++) actors.push(a);
    }
    if (adding) {
      if (!actors.length) throw Error('Indique a quantidade de criaturas.');
      await addOpponents(combat, actors);
      ui.notifications.info('Criaturas adicionadas · ' + actors.length);
      return true;
    }
    const chosen = heroes.filter((a) => choice.heroes.includes(a.id));
    if (!chosen.length && !actors.length) throw Error('Escolha pelo menos um participante.');
    const state = setting('staging');
    if (state?.scene && state.combat !== combat?.id)
      throw Error('Conclua a preparação em andamento antes de abrir outra arena.');
    const k = map ? Explore.partyHex() : null;
    const old = setting('exploreReturn') ?? {};
    if (state?.scene) await game.settings.set(MODULE_ID, 'staging', {});
    await game.settings.set(MODULE_ID, 'exploreReturn', { scene: scene.id, k });
    try {
      await Explore._startCombat(
        {
          heroes: chosen,
          actors: actors.map((a) => a.uuid),
          generated: !!actors.length,
          place: map ? Explore.terrainOf(k) : 'manual',
          night: map && Explore.clock().per >= 2,
        },
        null,
        k,
      );
    } catch (err) {
      if (canvas.scene?.id === scene.id) await game.settings.set(MODULE_ID, 'exploreReturn', old);
      throw err;
    }
    return true;
  } catch (e) {
    ui.notifications.error('Encontro · ' + e.message);
    return false;
  } finally {
    busy = false;
  }
}
