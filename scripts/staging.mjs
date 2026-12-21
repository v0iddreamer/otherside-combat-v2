import { openRoster } from './features/forge/roster.mjs';
import { openForge } from './features/forge/ui.mjs';
import { MODULE_ID, setting, esc } from './util.mjs';
import { wrap } from './core/patches.mjs';
import { foesOf } from './fu.mjs';
import { formation, explorationMap } from './scenes.mjs';
import { floorOptions } from './battle-floor.mjs';
import { BattleBg, pickBattleBg } from './battle-bg.mjs';

const save = state => game.settings.set(MODULE_ID,'staging',state);
export const preparing = () => setting('enabled') !== false && setting('prepareBattle') === true;
export const curtain = scene => save(scene ? {scene:scene.id} : {});
const tokensOf = c => [...new Set(foesOf(c).map(x=>x.token).filter(Boolean))];

export async function arrange(c, face=true) {
  const scene=c.scene ?? canvas.scene;
  if(scene.id!==canvas.scene.id) throw Error('Abra a cena do encontro.');
  const tokens=tokensOf(c);
  const size=canvas.grid.size;
  const footprint=size*Math.max(1,...tokens.map(t=>Math.max(t.width,t.height)));
  const floor=floorOptions(scene.getFlag(MODULE_ID,'battleFloor'));
  if(floor.mode==='off') Object.assign(floor,{mode:'stage',height:40});
  const updates=tokens.map((t,i)=>({
    _id:t.id,...formation(canvas.dimensions.sceneRect,i,tokens.length,size,t,footprint,floor),
    ...(face ? {'texture.scaleX':-Math.abs(t.texture.scaleX||1)} : {})
  }));
  if(updates.length) await scene.updateEmbeddedDocuments('Token',updates,{animate:false});
}

let original, args=[], busy=false;
function render(){
  const state=setting('staging') || {};
  document.getElementById('osc-prep')?.remove();
  if(!state.scene) return;
  const panel=document.createElement('section');
  panel.id='osc-prep';
  const combat=game.combats.get(state.combat);
  if(!game.user.isGM){
    panel.className='waiting';
    panel.innerHTML='<span>OTHERSIDE</span><strong>Preparando o encontro</strong><i></i><small>Aguarde o mestre liberar a batalha</small>';
  } else {
    const rows=tokensOf(combat).map(t=>`<button data-flip="${esc(t.id)}" title="Inverter direção">↔ ${esc(t.name)}</button>`).join('');
    panel.innerHTML=combat&&explorationMap(combat.scene)?`<strong>ENCONTRO NO MAPA</strong><small>Abra uma arena com os participantes selecionados. O registro antigo será preservado.</small><button data-do="roster">Abrir na arena</button><button data-do="cancel">Encerrar espera</button>`:`<strong>PREPARAR ENCONTRO</strong>
      ${combat ? `<button data-do="bg">Cenário e chão</button>
      <label>HUD <select><option value="original">Original</option><option value="horizon">Horizonte</option></select></label>
      <button data-do="roster">Adicionar criaturas</button><button data-do="forge">Forja de Criaturas</button><button data-do="arrange">Organizar criaturas</button>
      <small>Arraste tokens para posicionar. Clique no nome para inverter a direção. Use o rastreador para editar participantes.</small>
      ${rows}<button data-do="release">Liberar combate</button>` : '<small>Carregando a arena…</small>'}
      <button data-do="cancel">Encerrar espera</button>`;
    const select=panel.querySelector('select');
    if(select){
      select.value=setting('tableLayout');
      select.onchange=()=>game.settings.set(MODULE_ID,'tableLayout',select.value);
    }
    panel.onclick=async ev=>{
      const b=ev.target.closest('button');
      if(!b || busy) return;
      busy=true;
      try{
        const action=b.dataset.do;
        if(action==='roster'||(action==='release'&&explorationMap(combat.scene)))await openRoster(null,combat);
        else if(action==='forge') await openForge();
        else if(action==='cancel') await curtain(null);
        else if(action==='release'){
          if(!combat.started) await original.apply(combat,args);
          if(combat.started) await curtain(null);
          else ui.notifications.warn('Confira a iniciativa e os participantes antes de iniciar.');
        } else if(action==='bg'){
          if(await pickBattleBg(combat.scene ?? canvas.scene)) await arrange(combat,false);
        } else if(action==='arrange') await arrange(combat,false);
        else if(b.dataset.flip){
          const t=tokensOf(combat).find(t=>t.id===b.dataset.flip);
          if(t) await t.update({'texture.scaleX':-(t.texture.scaleX||1)});
        }
      }catch(err){ui.notifications.error(err.message);}
      finally{busy=false;}
    };
  }
  document.body.append(panel);
}

export function initStaging(){
  Hooks.on(MODULE_ID+'.staging',()=>{render();BattleBg.sync();});
  Hooks.on('canvasReady',render);
  for(const event of ['createCombatant','deleteCombatant','updateCombatant'])
    Hooks.on(event,()=>{if(game.user.isGM && setting('staging')?.combat)render();});
  Hooks.on('deleteCombat',c=>{
    if(game.user.isGM && c.id===setting('staging')?.combat) curtain(null);
  });
  wrap('prepareBattle',CONFIG.Combat.documentClass.prototype,'startCombat',start=>{
    original=start;
    return async function(...params){
      if(game.user.isGM && !this.started && setting('enabled')!==false && explorationMap(this.scene??canvas.scene)){
        await openRoster(null,this);
        return this;
      }
      if(!game.user.isGM || this.started || !preparing()) return start.apply(this,params);
      const pending=setting('staging')?.combat;
      if(pending){
        if(pending!==this.id) ui.notifications.warn('Encerre a preparação anterior primeiro.');
        return this;
      }
      args=params;
      await save({scene:(this.scene ?? canvas.scene).id,combat:this.id});
      await arrange(this);
      return this;
    };
  });
  render();
}
