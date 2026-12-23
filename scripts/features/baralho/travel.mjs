import { DICE, THREAT, finalDie } from '../../explore-travel.mjs';

export function travelHand(suggested,mods){
  const cards=DICE.map(d=>{
    const final=finalDie(d,mods);
    return `<label><input name="pp-threat" type="radio" value="${d}" ${d===suggested?'checked':''}>
      <b>d${d}</b>${THREAT[d]}${final!==d?' → d'+final:''}${d===suggested?'<small>Sugerida</small>':''}</label>`;
  });
  return `<div class="pp-threat">${cards.join('')}</div>
    <button class="osc-xb" data-x="travel-die">Rolar viagem</button>`;
}
