import { MODULE_ID, setting } from '../../util.mjs';
import { inCrisis, targetData } from '../../fu.mjs';
import { isActiveGM } from '../../core/bus.mjs';

const draft = (a) => a?.flags?.[MODULE_ID]?.forge?.draft;
const has = (d, k) => d?.skills?.includes(k);
const quick = (d, r) => d?.method === 'quick' && d.role === r;
const basics = (a) => Array.from(a.items ?? []).filter((i) => i.type === 'basic');
function normal(a, i) {
  if (!draft(a) || i?.type !== 'basic') return false;
  const slot = i.flags?.[MODULE_ID]?.attackSlot;
  if (slot != null) return slot === 0;
  // Fichas da 0.7.18 não têm índice de ataque.
  return i.name === (draft(a).attack || 'Ataque normal') && basics(a)[0]?.id === i.id;
}
export function forgeDamage(ctx) {
  const a = ctx.sourceActor,
    d = draft(a);
  if (!normal(a, ctx.item)) return;
  const hunter = quick(d, 'hunter');
  if (hunter && inCrisis(ctx.actor)) ctx.addBonus('Caçador · alvo em Crise', 5);
  if (quick(d, 'brute') && d.temper && d.rank !== 'champion' && inCrisis(a)) ctx.addBonus('Mau humor · Crise', 5);
  const level = Number(a.system.level?.value ?? d.level);
  if (
    ctx.affinity === 1 &&
    (has(d, 'bypass') || (level >= 30 && ((hunter && inCrisis(a)) || (quick(d, 'saboteur') && !inCrisis(a)))))
  ) {
    ctx.modifiers.delete('affinity');
    ctx.affinity = 0;
    ctx.affinityMessage = 'FU.ChatApplyDamageResistantIgnored';
  }
}
const marker = (e) => e.flags?.[MODULE_ID]?.ambush;
export async function syncAmbush(a, first) {
  if (!a) return;
  const on = first && quick(draft(a), 'hunter') && has(draft(a), 'ambush');
  const own = Array.from(a.effects ?? []).filter(marker);
  if (!on && own.length)
    await a.deleteEmbeddedDocuments(
      'ActiveEffect',
      own.map((e) => e.id),
    );
  if (on && !own.length)
    await a.createEmbeddedDocuments('ActiveEffect', [
      {
        name: 'Emboscada · DES ↑',
        img: 'systems/projectfu/styles/static/statuses/DexUp.webp',
        flags: { [MODULE_ID]: { ambush: true } },
        system: {
          changes: [{ key: 'system.attributes.dex', type: 'projectfu.apply', value: 'upgrade' }],
          duration: { event: 'endOfScene' },
        },
      },
    ]);
}
const members = (c) =>
  Array.from(c?.combatants ?? [])
    .map((x) => x.actor)
    .filter(Boolean);
let previous = new Map(),
  work = Promise.resolve();
async function reconcile(extra) {
  const current = new Map();
  for (const c of game.combats)
    for (const a of members(c)) {
      current.set(a.uuid, {
        a,
        first: current.get(a.uuid)?.first || (c.started && c.round === 1 && setting('enabled') !== false),
      });
    }
  const all = new Map([...previous, ...extra.map((a) => [a.uuid, { a }]), ...current]);
  previous = current;
  for (const [id, { a }] of all)
    try {
      await syncAmbush(a, current.get(id)?.first);
      if (!current.has(id) || !Array.from(game.combats).some((c) => c.started && members(c).some((m) => m.uuid === id))) {
        const expired = Array.from(a.effects ?? []).filter((e) => e.flags?.[MODULE_ID]?.noHealing);
        if (expired.length)
          await a.deleteEmbeddedDocuments(
            'ActiveEffect',
            expired.map((e) => e.id),
          );
      }
    } catch (err) {
      console.error('OtherSide | Emboscada', err);
    }
}
const pending = new Map();
async function blockHealing(target, combat) {
  const old = Array.from(target.effects ?? []).find((e) => e.flags?.[MODULE_ID]?.noHealing);
  const interval = combat.isTurnStarted && combat.combatant?.actor?.uuid === target.uuid ? 2 : 1;
  const duration = { event: 'endOfTurn', tracking: 'self', interval, remaining: interval };
  if (old) return old.update({ 'system.duration': duration, disabled: false });
  return target.createEmbeddedDocuments('ActiveEffect', [
    {
      name: 'Recuperação de PV bloqueada',
      img: 'icons/svg/blood.svg',
      flags: { [MODULE_ID]: { noHealing: true } },
      system: {
        duration,
        changes: [{ key: 'system.multipliers.incomingRecovery.hp', type: 'override', value: '0', priority: 100 }],
      },
    },
  ]);
}

export async function react(msg, combat, resolve) {
  const f = msg.flags?.projectfu,
    list = members(combat);
  if (!f || !combat?.started) return;
  const c = f.Check;
  const find = (id) => list.find((a) => a.uuid === id);
  const free = async (a, enemy) => {
    const item = basics(a).find((i) => normal(a, i));
    if (!item || a.system.resources.hp.value <= 0 || enemy.system.resources.hp.value <= 0) return;
    await game.projectfu.Checks.accuracyCheck(a, item, (check) => {
      const config = game.projectfu.CheckConfiguration.configure(check);
      config.setHrZero(true);
      config.setTargets([targetData(enemy)]);
      check.additionalData.othersideBait = true;
    });
  };
  if (f.Damage != null && f.Source) {
    const a = Array.from(combat.combatants).find((x) =>
      msg.speaker?.token ? x.tokenId === msg.speaker.token : x.actor?.id === msg.speaker?.actor,
    )?.actor;
    const p = pending.get(a?.uuid);
    if (
      p &&
      p.combat === combat.id &&
      p.round === combat.round &&
      (!p.check || !f.Source.checkId || p.check === f.Source.checkId) &&
      p.item === f.Source.itemUuid &&
      p.source === f.Source.actorUuid
    ) {
      pending.delete(a.uuid);
      const enemy = find(p.source);
      if (enemy && has(draft(a), 'bait')) await free(a, enemy);
    }
  }
  if (c?.type !== 'accuracy' || !c.itemUuid || !Number.isFinite(c.result)) return;
  const a = find(c.actorUuid);
  if (!a || (!msg.author?.isGM && !a.testUserPermission?.(msg.author, 'OWNER'))) return;
  const item = resolve(c.itemUuid);
  if (!item || item.actor?.uuid !== a.uuid) return;
  const d = draft(a),
    ad = c.additionalData;
  if (normal(a, item) && has(d, 'restore')) {
    const mp = a.system.resources.mp;
    if (mp.value < mp.max)
      await a.update({ 'system.resources.mp.value': Math.min(mp.max, mp.value + (a.system.level.value >= 30 ? 20 : 10)) });
  }
  for (const t of ad?.targets ?? []) {
    const target = find(t.uuid);
    if (!target || target === a) continue;
    const condition = quick(d, 'sentinel') || quick(d, 'saboteur') ? (d.onHit ?? 'slow') : 'slow';
    if (
      t.result === 'hit' &&
      has(d, 'disruptStrong') &&
      item.type === 'basic' &&
      (item.flags?.[MODULE_ID]?.attackSlot ?? basics(a).findIndex((i) => i.id === item.id)) === 1
    )
      await blockHealing(target, combat);
    if (
      t.result === 'hit' &&
      normal(a, item) &&
      (quick(d, 'sentinel') || quick(d, 'saboteur') || has(d, 'slow')) &&
      !target.statuses?.has(condition)
    )
      await target.toggleStatusEffect(condition, { active: true });
    if (!has(draft(target), 'bait') || ad.othersideBait) continue;
    pending.delete(target.uuid);
    if (c.result % 2 !== 0 || !(item.system.type?.value === 'melee' || ad.traits?.includes?.('melee'))) continue;
    if (t.result === 'miss') await free(target, a);
    else if (t.result === 'hit')
      pending.set(target.uuid, { check: c.id, source: a.uuid, item: item.uuid, combat: combat.id, round: combat.round });
  }
}
export function initForge() {
  Hooks.on('projectfu.pipelines.damage.preCalculate', (ctx) => {
    if (setting('enabled') !== false) forgeDamage(ctx);
  });
  const queue = (extra = []) => {
    if (isActiveGM()) work = work.then(() => reconcile(extra)).catch((e) => console.error('OtherSide | Forja', e));
  };
  for (const h of ['canvasReady', 'createCombatant', 'updateCombat', 'combatStart', 'combatRound', 'updateUser'])
    Hooks.on(h, () => queue());
  Hooks.on('deleteCombatant', (c) => queue(c.actor ? [c.actor] : []));
  Hooks.on('deleteCombat', (c) => {
    pending.clear();
    queue(members(c));
  });
  Hooks.on('createChatMessage', (msg) => {
    if (isActiveGM() && setting('enabled') !== false)
      react(msg, game.combat, (uuid) => fromUuidSync(uuid)).catch((e) => console.error('OtherSide | Reação', e));
  });
  queue();
}
