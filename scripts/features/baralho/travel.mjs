import { DICE, THREAT, finalDie } from '../../explore-travel.mjs';

export function travelHand(suggested,mods){
  const cards=DICE.map(d=>{
    const final=finalDie(d,mods);
    const discovery=mods.discover>1?'1–'+mods.discover:'1';
    return `<label><input name="pp-threat" type="radio" value="${d}" ${d===suggested?'checked':''}>
      <b>d${d}</b>${THREAT[d].toLowerCase()}${final!==d?' → d'+final:''}${d===suggested?'<small>Sugerida</small>':''}<span>Descoberta · ${discovery}</span><span>Perigo · ${final===6?6:'6–'+final}</span></label>`;
  });
  return `<div class="pp-threat">${cards.join('')}</div>
    <button class="osc-xb" data-x="travel-die">Rolar dado</button>`;
}
