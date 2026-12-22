import { MODULE_ID, setting, esc } from './util.mjs';
import { isHero, res, activeCombat, activeCombatant } from './fu.mjs';
import { isActiveGM } from './core/bus.mjs';

// O mestre grava totais no combate. A janela curta liga a variação real de PV
// à mensagem do ProjectFU, inclusive se quem aplicou foi outro cliente.
const runs = new Map();
const key = actor => actor.uuid || actor.id;
const members = combat => [...combat.combatants].filter(c => c.actor);
const down = c => c.isDefeated || c.defeated || (res(c.actor).hp.max > 0 && res(c.actor).hp.value <= 0);
export function outcomeOf(combat) {
  const all = members(combat);
  const party = all.filter(isHero);
  const foes = all.filter(c => !isHero(c));
  if (!party.length || !foes.length || all.length !== (combat.combatants.size ?? combat.combatants.length)) return null;
  if(foes.every(down) && party.every(down))return 'end';
  return foes.every(down) ? 'win' : party.every(down) ? 'lose' : null;
}

// O endCombat padrão pede confirmação. Preservar o evento de fim do ProjectFU
// após o mesmo delete usado pelo Foundry, incluindo as automações registradas.
async function finishBattle(combat) {
  const event = {
    type:'FU.EndOfCombat', round:combat.round, combatants:combat.combatants,
    actors:members(combat).map(c => c.actor),
  };
  if (!await combat.delete()) return;
  const callbacks = [];
  Hooks.callAll('projectfu.events.combat',event,fn => callbacks.push(fn));
  for (const fn of callbacks) {
    try { await fn(event); } catch (err) { console.warn('OtherSide | Fim do ProjectFU',err); }
  }
}

function observe() {
  const combat = activeCombat();
  if (!combat || !isActiveGM() || setting('enabled') === false) return;
  let run = runs.get(combat.id);
  if (!run) {
    const saved = combat.getFlag(MODULE_ID,'battleStats');
    run = { totals: structuredClone(saved ?? { start:Date.now(), heroes:{} }), hp:new Map(), pending:[], writes:Promise.resolve() };
    runs.set(combat.id,run);
  }
  const seen = new Set();
  for (const c of members(combat)) {
    const id = key(c.actor);
    const hp = res(c.actor).hp;
    if (seen.has(id) || hp.max <= 0) continue;
    seen.add(id);
    const before = run.hp.get(id);
    const value = Math.max(0,hp.value);
    run.hp.set(id,value);
    if (before == null || value === before) continue;
    const change = { target:c.actor, delta:value-before, fallback:activeCombatant(combat)?.actor };
    run.pending.push(change);
    change.timer = setTimeout(() => settle(combat,run,change),1500);
  }
  const outcome=outcomeOf(combat);
  if(!outcome){
    clearTimeout(run.end);
    run.end=null;
    run.reviewed=null;
  }else if(!run.end && !run.prompt && run.reviewed!==outcome){
    run.end=setTimeout(async()=>{
      run.end=null;
      const valid=()=>activeCombat()===combat && isActiveGM() && setting('enabled')!==false && outcomeOf(combat)===outcome;
      if(!valid())return;
      run.prompt=true;
      run.reviewed=outcome;
      try{
        const fallen=members(combat).filter(down).map(c=>esc(c.name??c.actor.name)).join(', ');
        const title={win:'Oponentes fora de combate',lose:'Grupo fora de combate',end:'Os dois lados caíram'}[outcome];
        const choice=await foundry.applications.api.DialogV2.wait({
          window:{title:'OtherSide · Resolução pendente'},rejectClose:false,
          content:`<h3>${title}</h3><p>${fallen}</p><p>Resolva efeitos de 0 PV, rendição ou sacrifício com os jogadores. Confira fuga, Ultima, objetivos e novas fases antes de encerrar.</p><p>Continuar mantém o rastreador aberto. O mestre pode encerrá-lo manualmente.</p>`,
          buttons:[{action:'keep',label:'Continuar na cena',default:true},{action:'end',label:'Concluir combate',callback:()=>true}]
        });
        if(choice!==true || !valid())return;
        for(const change of [...run.pending])settle(combat,run,change);
        await run.writes;
        if(valid())await finishBattle(combat);
      }catch(err){
        console.error('OtherSide | Resolução pendente',err);
        ui.notifications.error('O combate continua aberto. Confira o rastreador.');
      }finally{run.prompt=false;}
    },600);
  }
}

function settle(combat,run,change,source) {
  clearTimeout(change.timer);
  run.pending.splice(run.pending.indexOf(change),1);
  const {target,delta,fallback} = change;
  const credit = (actor,field) => {
    if (actor?.type !== 'character') return;
    const row = run.totals.heroes[actor.id] ??= { dealt:0, healed:0, taken:0 };
    row.name = actor.name;
    row[field] += Math.abs(delta);
  };
  if (delta < 0) {
    credit(target,'taken');
    const attacker = source ?? fallback;
    if (attacker && key(attacker) !== key(target)) credit(attacker,'dealt');
  } else credit(source,'healed');
  const snapshot = structuredClone(run.totals);
  run.writes = run.writes.then(() => {
    if (isActiveGM() && runs.has(combat.id)) return combat.setFlag(MODULE_ID,'battleStats',snapshot);
  }).catch(err => console.error('OtherSide | Salvar destaques',err));
}

export function initBattleStats() {
  for (const event of ['canvasReady','updateCombat','createCombatant','updateCombatant','updateActor','updateToken','updateActorDelta']) Hooks.on(event,observe);
  Hooks.on('projectfu.events.resource',({resource,source,amount,renderData}) => {
    if (resource !== 'hp' || !source?.actor || !renderData || !activeCombat()) return;
    renderData.flags ??= {};
    renderData.flags[MODULE_ID] = { ...renderData.flags[MODULE_ID], hpSource:key(source.actor), sign:Math.sign(amount) };
  });
  Hooks.on('createChatMessage',msg => {
    const combat = activeCombat();
    if (!combat || !isActiveGM()) return;
    const data = msg.flags?.[MODULE_ID];
    const src = data?.hpSource ?? msg.flags?.projectfu?.Source?.actorUuid;
    if (!src || (!data && !msg.flags?.projectfu?.Damage)) return;
    observe();
    const run = runs.get(combat.id);
    const source = members(combat).find(c => key(c.actor) === src)?.actor;
    const speaker = msg.speaker;
    const change = run?.pending.find(p => Math.sign(p.delta) === (data?.sign ?? -1) &&
      (speaker?.token && p.target.token ? speaker.token === p.target.token.id : speaker?.actor === p.target.id));
    if (source && change) settle(combat,run,change,source);
  });
  observe();
}

export function highlights(combat) {
  const run = runs.get(combat.id);
  if (run) for (const change of [...run.pending]) settle(combat,run,change);
  const totals = run?.totals ?? combat.getFlag?.(MODULE_ID,'battleStats');
  const scores = Object.values(totals?.heroes ?? {});
  const rows = [];
  for (const [label,field] of [['DANO TOTAL','dealt'],['CURA REALIZADA','healed'],['LINHA DE FRENTE','taken']]) {
    const best = scores.sort((a,b) => b[field]-a[field])[0];
    if (best?.[field]) rows.push([label,{name:best.name,value:best[field]}]);
  }
  return { rows, minutes:totals ? Math.max(1,Math.round((Date.now()-totals.start)/60000)) : 0 };
}

export function forget(combat) {
  const run = runs.get(combat?.id);
  clearTimeout(run?.end);
  for (const change of run?.pending ?? []) clearTimeout(change.timer);
  runs.delete(combat?.id);
}
