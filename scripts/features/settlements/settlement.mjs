/**
 * 0.25.0 — Assentamentos: nível 0 a 5, serviços e descanso.
 *
 * Regras (Livro Básico): descanso p.90 (PV, PM e condições; nos ermos só com barraca mágica,
 * hospitalidade ou local seguro), barraca mágica 4 PI p.104, recarga de PI 10z por ponto p.105,
 * estalagem por pessoa e noite p.125 (aldeia 5z, vila 10z, cidade 20z).
 * Níveis 0, 1 e 5 são leitura nossa (o livro só tem aldeia, vila e cidade).
 */
import { snapshot } from '../interlude/camp.mjs';
import { esc } from '../../util.mjs';
import { fail } from '../../core/log.mjs';
import { restHero, spendZenit, zenitOf, loseIP, ipRoom, gainIP } from '../../fu.mjs';

export const IP_PRICE = 10;
export const TENT_IP = 4;

export const LEVELS = [
  { label: 'Abrigo ou ruína', inn: null, shop: false, hint: 'Ninguém mora aqui. Descanso só com barraca mágica ou se o lugar for seguro.' },
  { label: 'Posto', inn: null, shop: true, hint: 'Poucos moradores. Sem estalagem: dá para pedir hospitalidade e comprar o básico.' },
  { label: 'Aldeia', inn: 5, shop: true, hint: 'Estalagem simples (5z por pessoa por noite).' },
  { label: 'Vila', inn: 10, shop: true, hint: 'Estalagem (10z por pessoa por noite) e comércio.' },
  { label: 'Cidade', inn: 20, shop: true, hint: 'Estalagem (20z por pessoa por noite), muitos serviços.' },
  { label: 'Capital', inn: 20, shop: true, hint: 'Como a cidade, com a corte e as grandes instituições por perto.' },
];

export const levelOf = (ct) => Math.max(0, Math.min(5, Number.isFinite(Number(ct?.level)) ? Number(ct.level) : 2));

// Ações narrativas são pedidos públicos. Só o mestre resolve custos do grupo.
export function services(level) {
  const l=LEVELS[level];
  if(!l) return [];
  const rows=[
    ['shelter','Buscar abrigo',0],['market','Repor inventário',1],
    ['inn','Estalagem · '+l.inn+'z',2],['rumor','Buscar rumores',2],
    ['craft','Visitar a oficina',3],['guild','Consultar a guilda',4],['court','Pedir audiência',5],
  ];
  return rows.filter(([, ,min])=>min<=level);
}

export const Settlements = {
  LEVELS,

  /** O que os jogadores veem do lugar. */
  pub(ct) {
    const lv = levelOf(ct);
    return { level: lv, label: LEVELS[lv].label, hint: LEVELS[lv].hint };
  },

  gmHtml(ct, party, heroes) {
    const lv = levelOf(ct);
    const L = LEVELS[lv];
    const n = heroes.length;
    const z = zenitOf(party, heroes);
    const room = heroes.reduce((s, h) => s + ipRoom(h), 0);
    const tentBy = heroes.filter((h) => Number(h.system?.resources?.ip?.value ?? 0) >= TENT_IP);
    return `<div class="osc-xset">
      <div class="osc-xset-lv">
        <button class="osc-xb sm" data-x="set-lv" data-v="-1" ${lv <= 0 ? 'disabled' : ''}>◀</button>
        <b>NÍVEL ${lv} · ${esc(L.label).toUpperCase()}</b>
        <button class="osc-xb sm" data-x="set-lv" data-v="1" ${lv >= 5 ? 'disabled' : ''}>▶</button>
      </div>
      <div class="osc-xidea-p">${esc(L.hint)} Grupo: ${z}z · ${n} herói(s).</div>
      <div class="osc-xk">Hospedagem</div>
      <div class="osc-xev-btns">
        ${L.inn ? `<button class="osc-xb sm" data-x="set-inn">ESTALAGEM · ${L.inn * n}z</button>` : ''}
        ${lv >= 1 ? '<button class="osc-xb sm" data-x="set-host">HOSPITALIDADE</button>' : ''}
        ${lv===0 ? `<button class="osc-xb sm" data-x="set-tent" ${tentBy.length ? '' : 'disabled'} title="Um herói gasta ${TENT_IP} PI; vale para o grupo todo">BARRACA MÁGICA · ${TENT_IP} PI</button>` : ''}
        ${lv === 0 ? '<button class="osc-xb sm" data-x="set-safe">LOCAL SEGURO</button>' : ''}
      </div>
      ${L.shop ? `<div class="osc-xk">Mercado</div>
      <div class="osc-xev-btns"><button class="osc-xb sm" data-x="set-ip" ${room ? '' : 'disabled'}>Repor inventário · ${IP_PRICE}z por PI</button></div>` : ''}
    </div>`;
  },

  pubHtml(p,interactive=true) {
    if(!p) return '';
    const level=levelOf(p);
    return `<div class="osc-xset pub"><div>${esc(LEVELS[level].hint)}</div>
      ${interactive?`<div class="osc-town">${services(level).map(([key,label])=>`<button class="osc-xb" data-x="town" data-v="${key}">${label}</button>`).join('')}</div>
      <small>O mercado usa seus zênites. As demais ações enviam um pedido ao mestre.</small>`:''}</div>`;
  },

  async visit(key,p,heroes,title) {
    const service=services(levelOf(p)).find(([id])=>id===key);
    if(!service || this.visiting) return;
    this.visiting=true;
    try{
      const mine=heroes.filter(h=>h.isOwner);
      const h=await this._pickHero(mine,service[1]);
      if(!h) return ui.notifications.info('Selecione um herói do grupo para participar.');
      let text='Solicitação · '+service[1];
      if(key==='market'){
        const max=Math.min(ipRoom(h),Math.floor(zenitOf(null,[h])/IP_PRICE));
        if(max<1) return ui.notifications.info('Inventário cheio ou saldo inferior a 10z.');
        const n=await foundry.applications.api.DialogV2.wait({
          window:{title:'Mercado · '+h.name},
          content:`<label>Reposição · 10z por PI<select name="qty">${Array.from({length:max},(_,i)=>`<option value="${i+1}">${i+1} PI · ${(i+1)*IP_PRICE}z</option>`).join('')}</select></label>`,
          buttons:[{action:'buy',label:'Comprar',callback:(_,btn)=>Number(btn.form.querySelector('select').value)},{action:'cancel',label:'Voltar',callback:()=>0}],rejectClose:false
        });
        const z=zenitOf(null,[h]),cost=IP_PRICE*n;
        if(!Number.isInteger(n)||n<=0||n>ipRoom(h)||cost>z) return;
        await h.update({'system.resources.zenit.value':z-cost,'system.resources.ip.value':Number(h.system.resources.ip.value)+n});
        text='Mercado · +'+n+' PI · −'+cost+'z';
      }
      return await ChatMessage.create({speaker:ChatMessage.getSpeaker({actor:h}),content:`<b>${esc(title)}</b><p>${esc(text)}</p>`});
    }finally{this.visiting=false;}
  },

  async _chat(title, lines) {
    await ChatMessage.create({
      speaker: { alias: 'Assentamento' },
      content: `<div class="osc-exp-chat"><b>${esc(title)}</b><ul>${lines.map((l) => `<li>${esc(l)}</li>`).join('')}</ul></div>`,
    });
  },

  async _restAll(heroes, how, after) {
    const before=snapshot(heroes);
    for (const h of heroes) await restHero(h).catch((err) => fail(`descanso: ${h.name}`, err));
    await this._chat('DESCANSO', [how, `${heroes.map((h) => h.name).join(', ')}: PV, PM e condições recuperados.`]);
    await after?.(before);
  },

  /** Ações do mestre. after = o que fazer depois do descanso (avançar para a manhã). */
  async action(a, ct, party, heroes, after) {
    const lv = levelOf(ct);
    const L = LEVELS[lv];
    if (a === 'set-inn' && L.inn) {
      const cost = L.inn * heroes.length;
      if (!(await spendZenit(party, heroes, cost))) return ui.notifications.warn(`Otherside: o grupo não tem ${cost}z para a estalagem.`);
      return this._restAll(heroes, `Estalagem (${L.label}): ${cost}z pagos.`, after);
    }
    if (a === 'set-host') return this._restAll(heroes, 'Hospitalidade de alguém do lugar.', after);
    if (lv===0 && a === 'set-safe') return this._restAll(heroes, 'Local seguro, a critério do mestre.', after);
    if (lv===0 && a === 'set-tent') {
      const can = heroes.filter((h) => Number(h.system?.resources?.ip?.value ?? 0) >= TENT_IP);
      const who = await this._pickHero(can, 'Quem monta a barraca mágica? (gasta 4 PI)');
      if (!who) return;
      await loseIP(who, TENT_IP);
      return this._restAll(heroes, `Barraca mágica de ${who.name} (−${TENT_IP} PI).`, after);
    }
    if (a === 'set-ip') return this._ipDialog(party, heroes);
  },

  async _pickHero(list, title) {
    if (!list.length) return null;
    if (list.length === 1) return list[0];
    const D = foundry.applications.api.DialogV2;
    const id = await D.wait({
      window: { title },
      content: '<p>Escolha o herói.</p>',
      buttons: list.map((h) => ({ action: h.id, label: h.name, callback: () => h.id })),
      rejectClose: false,
    });
    return list.find((h) => h.id === id) ?? null;
  },

  async _ipDialog(party, heroes) {
    const rows = heroes.filter((h) => ipRoom(h) > 0)
      .map((h, i) => `<label class="row">${esc(h.name)} (faltam ${ipRoom(h)}) <input type="number" name="h${i}" data-id="${h.id}" min="0" max="${ipRoom(h)}" value="${ipRoom(h)}"></label>`).join('');
    const D = foundry.applications.api.DialogV2;
    let picks = null;
    const ok = await D.wait({
      window: { title: `Recarga de PI · ${IP_PRICE}z cada` },
      content: `<div class="osc-exp-form"><p class="hint">Grupo tem ${zenitOf(party, heroes)}z. Sem ator Grupo, cada herói paga a parte dele.</p>${rows}</div>`,
      buttons: [
        { action: 'ok', label: 'Comprar', default: true, callback: (_e, btn) => {
          picks = [...btn.form.querySelectorAll('input[data-id]')].map((f) => ({ id: f.dataset.id, n: Math.max(0, Math.floor(Number(f.value) || 0)) }));
          return true;
        } },
        { action: 'cancel', label: 'Cancelar', callback: () => false },
      ],
      rejectClose: false,
    });
    if (!ok || !picks) return;
    const want = picks.map((p) => ({ h: heroes.find((x) => x.id === p.id), n: p.n })).filter((p) => p.h && p.n > 0);
    const total = want.reduce((s, p) => s + p.n * IP_PRICE, 0);
    if (!total) return;
    const per = Object.fromEntries(want.map((p) => [p.h.id, p.n * IP_PRICE]));
    if (!(await spendZenit(party, heroes, total, per))) return ui.notifications.warn(`Otherside: faltam zênites (${total}z).`);
    const lines = [];
    for (const p of want) lines.push(`${p.h.name}: +${await gainIP(p.h, p.n)} PI`);
    await this._chat(`RECARGA DE PI · ${total}z`, lines);
  },
};
