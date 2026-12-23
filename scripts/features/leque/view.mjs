import {esc,setting,streamOn} from '../../util.mjs';
import {res,statusTags,artOf} from '../../fu.mjs';

export const lequeOn=()=>setting('enabled')!==false && setting('tableLayout')==='leque';

export function face(actor,status='',combatant=null){
  const r=res(actor);
  const tags=statusTags(actor);
  const bar=(label,{value,max},kind)=>{
    const fill=Math.max(0,Math.min(100,max>0?100*value/max:0));
    return `<span class="lq-meter ${kind}">${label}<i><b style="width:${fill}%"></b></i><strong>${value}<small>/${max}</small></strong></span>`;
  };
  return `<span class="lq-face${r.hp.value<=0?' fallen':''}">
    <span class="lq-eye"><img alt="" src="${esc(artOf(actor,combatant))}"><em>${esc(status)}</em></span>
    <strong title="${esc(actor.name)}">${esc(actor.name)}</strong>
    ${bar('PV',r.hp,'pv')}${bar('PM',r.mp,'pm')}
    <span class="lq-extra" title="${esc(tags.join(' · '))}">PI ${r.ip.value}　PF ${r.fp}　<b>${esc(tags.join(' · '))}</b></span>
  </span>`;
}
export function journeyHud(map,heroes,here,st,terrains){
  const stream=streamOn();
  const players=map._voters();
  const group=heroes.map(h=>{
    const u=players.find(user=>user.character?.id===h.id);
    return '<div>'+face(h,u?(map.votes.has(u.id)?'Votou':'Pensando'):'')+'</div>';
  }).join('');
  const hero=heroes.find(h=>h.id===game.user.character?.id);
  const tally=map._tally();
  const canVote=here&&!st.locked&&!st.dg&&!map.event&&!map.planning&&!map.rolling&&(!game.user.isGM||map.asPlayer||stream);
  const choices=canVote?map.neighbors(here).map((k,i)=>{
    const count=tally.get(k)?.length||0;
    const tag=stream||game.user.isGM?'span':'button';
    const name=terrains[map.terrainOf(k)]?.label||'Caminho';
    return `<${tag} ${tag==='button'?'type="button" data-x="lq-route" data-v="'+esc(k)+'"':''} class="lq-ray${map.votes.get(game.user.id)===k?' chosen':''}" style="--i:${i}" title="${esc(k)}">${esc(name)} <small>${count} ${count===1?'voto':'votos'}</small></${tag}>`;
  }).join(''):'';
  return `<div class="lq-party">${group}</div>${choices?`<div class="lq-votes">${choices}</div>${hero&&!stream?`<img class="lq-voter" alt="" src="${esc(artOf(hero))}">`:''}`:''}`;
}
