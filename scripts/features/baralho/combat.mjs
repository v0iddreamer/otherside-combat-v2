import * as Effects from './effects.mjs';
import * as FU from '../../fu.mjs';
import {actorKey} from '../../state/combat.mjs';
import {esc,streamOn} from '../../util.mjs';
import {powerControls,permitted,locked,actionSpent,mustCharge,charged} from '../forge/powers.mjs';
import {wheel,clearWheel,anchor} from './wheel.mjs';

const labels={attack:'Atacar',skills:'Habilidade',spells:'Magia',items:'Item',guard:'Guarda',actions:'Ações'};
const btn=(text,act,attr='',cls='')=>'<button type="button" class="'+cls+'" data-act="'+act+'" '+attr+'>'+text+'</button>';
const bar=(r,kind)=>'<span class="pp-track '+kind+'"><i style="width:'+Math.min(100,100*r.value/(r.max||1))+'%"></i></span>';
export function vitals(a){
  const r=FU.res(a);
  return ['hp','mp'].map(k=>'<span class="pp-stat">'+(k==='hp'?'PV':'PM')+bar(r[k],k)+'<b>'+r[k].value+'<small>/'+r[k].max+'</small></b></span>').join('');
}
function set(el,html){
  if(el._paper===html)return;
  const scroll=el.querySelector('.pp-deck')?.scrollLeft||0;
  const groups=[...el.querySelectorAll('details')].map(d=>[d.open,d.scrollTop]);
  const listScroll=el.querySelector('.pp-targets')?.scrollTop;
  el.innerHTML=html;el._paper=html;
  el.querySelectorAll('details').forEach((d,i)=>{
    if(groups[i]) [d.open,d.scrollTop]=groups[i];
  });
  if(listScroll&&el.querySelector('.pp-targets'))el.querySelector('.pp-targets').scrollTop=listScroll;
  const deck=el.querySelector('.pp-deck');
  if(deck){deck.scrollLeft=scroll;deck.onscroll=()=>counter(deck);counter(deck)}
}
function counter(deck){
  const cards=[...deck.children];
  const more=deck.scrollWidth>deck.clientWidth+1;
  for(const b of deck.parentElement.querySelectorAll('[data-step]')){
    b.hidden=!more;
    b.disabled=b.dataset.step==='-1'?deck.scrollLeft<1:deck.scrollLeft+deck.clientWidth>=deck.scrollWidth-1;
  }
  const i=cards.findIndex(c=>c.offsetLeft+c.offsetWidth/2>deck.scrollLeft);
  deck.parentElement.querySelector('output').textContent=more?(i+1)+' de '+cards.length:'';
}
let host,manual=null,turn;
export function leave(){
  if(!host)return;
  clearWheel();host.sizer?.disconnect();host.remove();host=null;manual=null;turn=null;
}
export function focus(id){manual=id}
export function point(id){
  if(!host)return null;
  return anchor(id)??[...host.querySelectorAll('[data-anchor]')].find(el=>el.dataset.anchor===id)??[...host.querySelectorAll('.pp-party [data-id]')].find(el=>el.dataset.id===id);
}
export const center=id=>Effects.center(point(id));
export const mounted=()=>!!host?.isConnected;
export function strike(combat,source,keys,res,rate,crit,ice=false){
  if(!mounted()||!combat)return;
  const cs=[...combat.combatants].filter(c=>c.actor);
  const find=k=>cs.find(c=>actorKey(c.actor)===k)?.id;
  const targets=[...keys].map(k=>({id:find(k),result:()=>res[k]})).filter(t=>t.id);
  const origin=source&&find(actorKey(source));
  if(source&&!origin)return;
  Effects.strike(host,point,origin,targets,rate,crit,ice);
}
export function condition(effect){
  if(!mounted()||effect.disabled||effect.isSuppressed)return;
  const actor=effect.parent;
  if(!actor?.uuid)return;
  const c=[...(FU.activeCombat()?.combatants??[])].find(x=>x.actor?.uuid===actor.uuid);
  if(!c)return;
  // Mostrar apenas condições públicas já visíveis na ficha.
  const tags=FU.statusIcons(actor).filter(t=>effect.statuses?.has?.(t.id));
  if(tags.length)Effects.pulse(host,point,c.id,tags.map(t=>t.label).join(' · '),'status');
}
export function resource(id,delta,kind){
  const label=(delta>0?'+':'')+delta+(kind==='mp'?' PM':' PV');
  return Effects.pulse(host,k=>point(k)??[...host.querySelectorAll('[data-foe-id]')].find(el=>el.dataset.foeId===k),id,label,kind==='mp'?'mp':delta>0?'heal':'damage');
}
function init(root){
  host=document.createElement('div');host.className='pp-stage';
  host.innerHTML=['wheel','foes','party','people','controls','notice'].map(k=>'<div class="pp-'+k+'"></div>').join('');
  root.append(host);
  host.addEventListener('wheel',e=>{
    const deck=e.target.closest('.pp-deck,.pp-party');
    if(deck&&deck.scrollWidth>deck.clientWidth){e.preventDefault();e.stopPropagation();deck.scrollLeft+=e.deltaY||e.deltaX}
  },{passive:false});
  if(globalThis.ResizeObserver){
    host.sizer=new ResizeObserver(()=>{const deck=host?.querySelector('.pp-deck');if(deck)counter(deck)});
    host.sizer.observe(host);
  }
  host.onclick=e=>{
    const b=e.target.closest('[data-step]');
    if(b)b.parentElement.querySelector('.pp-deck').scrollBy({left:Number(b.dataset.step)*host.clientWidth*.13,behavior:root.dataset.calm==='1'?'instant':'smooth'});
  };
  host.oncontextmenu=e=>{
    const b=e.target.closest('.pp-spell');
    if(!b)return;
    e.preventDefault();b.classList.toggle('expanded');
  };
  host.addEventListener('error',e=>{
    if(e.target.matches('.pp-people img')&&!e.target.src.endsWith('mystery-man.svg'))e.target.src='icons/svg/mystery-man.svg';
  },true);
}
export function partyCard(a,attrs,state,tag,stream=false){
  const conditions=FU.statusTags(a).filter(k=>!['CRISE','NOCAUTE'].includes(k));
  const name=esc(a.name),title=esc([a.name,'PF '+FU.res(a).fp,...conditions].join(' · '));
  const node=stream?'div':'button';
  return '<'+node+' class="pp-member '+state+'" title="'+title+'" '+attrs+'><span class="pp-name"><b>'+name+'</b>'+
   (conditions.length?'<small>'+esc(conditions[0])+(conditions.length>1?' +'+(conditions.length-1):'')+'</small>':'')+'</span>'+vitals(a)+(tag?'<em>'+tag+'</em>':'')+'</'+node+'>';
}
function hand(entries,cat,gm,preview){
  if(!entries.length)return '<div class="pp-empty">Sem opções em '+labels[cat]+'</div>';
  const cards=entries.map((x,i)=>{
    const text=esc([x.summary,x.desc].filter(Boolean).join('\n'));
    const tilt=Math.min(1.5,i-(Math.min(entries.length,4)-1)/2);
    const attr='style="--tilt:'+tilt+'" data-key="'+esc(x.key)+'" data-cat="'+cat+'" title="'+text+'" '+(x.dim?'disabled':'');
    const icon=x.img?'<img alt="" src="'+esc(x.img)+'">':'';
    return btn(icon+'<span>'+(esc(x.cost||x.tag)||labels[cat])+'</span><b>'+esc(x.name)+'</b><small>'+esc(x.summary||x.desc||'')+'</small><aside>'+text+'</aside>'+(x.dim?'<em>Recurso insuficiente</em>':''),gm?'gmuse':'use',attr,'pp-spell'+(preview?.key===x.key?' chosen':''));
  });
  return '<div class="pp-hand"><button data-step="-1" aria-label="Anterior">‹</button><div class="pp-deck">'+cards.join('')+'</div><button data-step="1" aria-label="Próxima">›</button><output></output></div>';
}
export function renderPaper(stage,combat,state,party,entries,icons,act,tierOf){
  const root=stage.root;
  if(!host||host.parentElement!==root){leave();init(root)}
  const put=(key,html)=>set(host.querySelector('.pp-'+key),html);
  const stream=streamOn(),gm=game.user.isGM&&!stream;
  const visible=c=>gm||(!c.hidden&&!c.token?.hidden&&c.token?.object?.visible!==false);
  party=party.filter(c=>gm||(!c.hidden&&!c.token?.hidden));
  const active=state.active && visible(state.active)?state.active:null,hero=FU.isHero(active),npc=!!active&&!hero;
  const control=!!active&&!stream&&(gm||hero&&active.actor.isOwner)&&!FU.outOfFight(active);
  const pick=control?stage.picking:null;
  const target=pick?.ids??(npc?stage.lastTargets:stage.focusTargets());
  const allow=pick&&!pick.draw;
  const now=FU.turnKey(combat);
  if(turn!==now){manual=null;turn=now}
  const foes=FU.foesOf(combat).filter(visible).map(c=>({
    c,key:actorKey(c.actor),name:c.token?.name??c.actor.name,img:c.token?.texture?.src||c.actor.img,flip:c.token?.texture?.scaleX<0,down:FU.outOfFight(c)
  }));
  for(const name of new Set(foes.map(f=>f.name))){
    const same=foes.filter(f=>f.name===name);
    if(same.length>1)same.forEach((f,i)=>f.name+=' · '+(i+1));
  }
  const living=foes.filter(f=>!f.down);
  const last=[...target].reverse().map(k=>living.find(f=>f.key===k)).find(Boolean);
  const lead=(npc&&living.find(f=>f.c.id===active.id))||last||living.find(f=>f.c.id===manual)||living[0];
  wheel(host.querySelector('.pp-wheel'),living,lead?.c.id,target,allow,stream,root.dataset.calm==='1',foes);
  const ranks={soldier:'Soldado',elite:'Elite',champion:'Campeão',minor:'Vilão menor',major:'Vilão maior',supreme:'Vilão supremo'};
  const rows=[...foes].sort((a,b)=>Number(a.down)-Number(b.down)||
    Object.keys(ranks).indexOf(tierOf(b.c.actor))-Object.keys(ranks).indexOf(tierOf(a.c.actor))).map(({c,key,name,down})=>{
    const r=FU.res(c.actor),tier=tierOf(c.actor);
    const ready=gm&&!pick&&FU.turnInfo(combat,c,state).canStart;
    const attrs='data-id="'+esc(c.id)+'" data-key="'+esc(key)+'"';
    const emblem={soldier:'',elite:'◆',champion:'✦',minor:'♛',major:'♛',supreme:'♛'}[tier];
    const label=down?'Derrotado':ranks[tier]+(c.actor.system.villain?.value&&gm?' ◆ '+r.fp:'');
    const tags=FU.statusTags(c.actor);
    const status=tags.length&&!down?'<span class="pp-condition" title="'+esc(tags.join(' · '))+'">'+esc(tags[0])+(tags.length>1?' +'+(tags.length-1):'')+'</span>':'';
    const content='<span class="pp-name">'+(emblem?'<i class="pp-emblem">'+emblem+'</i>':'')+'<b>'+esc(name)+'</b>'+status+'<small>'+label+'</small></span>'+
      (down?'':'<span class="pp-health">'+bar(r.hp,'hp')+(gm?'<small>'+r.hp.value+'/'+r.hp.max+' PV</small>':'')+'</span>'+
      (gm&&r.mp.max?'<span class="pp-health">'+bar(r.mp,'mp')+'<small>'+r.mp.value+'/'+r.mp.max+' PM</small></span>':''));
    return '<div data-tier="'+tier+'" data-foe-id="'+esc(c.id)+'" class="pp-foe '+(lead?.c===c?'lead ':'')+(target.has(key)?'marked':'')+'">'+(stream?'<div>'+content+'</div>':btn(content,allow?'toggle':'ppfocus',attrs+' title="'+esc(name)+'"'))+(ready?btn('Agir','start',attrs):'')+'</div>';
  });
  const shown=Math.min(5,living.length);
  put('foes',rows.slice(0,shown).join('')+(!stream&&rows.length>shown?'<details><summary>+ '+(rows.length-shown)+(rows.length-shown===1?' criatura':' criaturas')+'</summary>'+rows.slice(shown).join('')+'</details>':''));
  put('party',party.map(c=>{
    const a=c.actor,t=FU.turnInfo(combat,c,state),on=target.has(actorKey(a)),ko=FU.outOfFight(c),crisis=FU.inCrisis(a);
    const can=t.canStart&&!stream&&(gm||a.isOwner);
    const tag=on?'Na mira':ko?'Fora de combate':crisis?'Crise':t.active?'Agindo':t.done?'Já agiu':can?'Agir':'Disponível';
    return partyCard(a,'data-id="'+esc(c.id)+'" data-actor="'+esc(a.id)+'" '+(stream?'':'data-act="card"'),[t.active?'active':'',ko?'down':'',crisis?'crisis':'',on?'marked':''].join(' '),can&&!pick?'<span data-act="start" data-id="'+esc(c.id)+'">Agir</span>':tag,stream);
  }).join(''));
  const actors=hero?[active]:npc?party.filter(c=>target.has(actorKey(c.actor))):[];
  put('people',actors.map(c=>'<div class="pp-person"><img data-anchor="'+esc(c.id)+'" src="'+esc(FU.artOf(c.actor,c))+'" alt=""><div><span class="pp-name"><b>'+esc(c.actor.name)+'</b><small>'+(hero?'Agindo':'Na mira')+'</small></span>'+vitals(c.actor)+'</div></div>').join(''));
  host.dataset.foe=String(npc);
  host.dataset.count=String(living.length);
  let tools='',notice='';
  if(control||hero){
    const cat=control?(npc?stage.gm.openCat??'attack':stage.openCat):stage.remote?.cat;
    const a=active.actor;
    const limited=npc&&(locked(combat,active)||mustCharge(combat,active)||actionSpent(combat,active));
    const only=npc&&charged(combat,active);
    const preview=stage.preview;
    const commands=Object.entries(labels).map(([k,label])=>{
      const text=icons[k]+'<b>'+label+'</b>'+(k==='items'?' PI '+FU.res(a).ip.value:'');
      const cls=k===cat?'chosen':'';
      if(!control)return '';
      if(only&&k!=='attack')return '';
      return btn(text,npc?k==='guard'?'gmguard':'gmcat':'cat','data-cat="'+k+'"',cls);
    }).join('');
    if(control&&!pick&&!limited)tools+='<div class="pp-cats">'+commands+'</div>';
    if(!control)notice=esc(a.name)+' escolhe '+(labels[cat]??'uma ação');
    else{
      let actions='';
      if(pick){
        if(allow){
          const friends=party.map(c=>({c,key:actorKey(c.actor),name:c.actor.name,down:FU.outOfFight(c)}));
          const group=(list,title,open)=>'<details'+(open?' open':'')+'><summary>'+title+' · '+list.length+'</summary>'+list.map(f=>{
            const on=pick.ids.has(f.key),hp=FU.res(f.c.actor).hp;
            return btn('<b>'+esc(f.name)+'</b><small>'+(f.down?'Fora de combate':gm||FU.isHero(f.c)?hp.value+'/'+hp.max+' PV':'')+'</small>',
              'toggle','data-key="'+esc(f.key)+'" aria-pressed="'+on+'"');
          }).join('')+'</details>';
          tools+='<div class="pp-targets">'+group(hero?foes:friends,'Inimigos',pick.foesFirst)+group(hero?friends:foes,'Aliados',!pick.foesFirst)+'</div>';
        }
        notice=esc(pick.label)+' · '+pick.ids.size+(pick.max?' / '+pick.max:'')+' alvos';
        actions=btn('Voltar','back')+(pick.draw?btn('Manual','manual')+btn('Sortear de novo','redraw'):(gm&&npc?btn('Sortear','draw'):'')+btn('Limpar','clear'))+btn(pick.ids.size?'Confirmar alvo'+(pick.ids.size>1?'s':''):'Sem alvo','confirm',!pick.ids.size&&pick.max?'disabled':'','chosen');
        if(pick.draw)notice+=' · '+esc(pick.draw.note??'');
      }else{
        if(npc)tools+='<div class="pp-power">'+powerControls(combat,active)+'</div>';
        if(cat&&!limited){
          const list=entries(a,cat).filter(x=>!only||permitted(combat,active,x.key));
          tools+=hand(list,cat,npc,preview);
          const x=preview&&list.find(x=>x.key===preview.key);
          if(x)actions+=btn('Voltar','dismissAction')+btn(['self','none'].includes(x.target?.rule??'none')?'Usar':'Escolher alvos','executeAction','','chosen');
        }
        actions+=btn('Encerrar turno','end','data-id="'+esc(active.id)+'"');
      }
      tools+='<div class="pp-actions">'+actions+'</div>';
    }
  }else notice=npc?'Vez de '+esc(lead?.name??'uma criatura'):state.complete?'Fim da rodada':'Quem age agora?';
  if(active&&act?.name&&!control&&act.cid===active?.id&&Date.now()-act.t<4000)notice=esc(active.actor.name)+' usa '+esc(act.name);
  put('controls',tools);put('notice',notice);
}
