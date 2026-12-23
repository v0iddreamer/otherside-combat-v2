import { MODULE_ID, esc, setting, streamOn } from '../../util.mjs';

// Mesmos registros e callbacks usados pelo painel nativo do Foundry.
const sections=[
  ['Minha tela','bigText cardDouble chatCombat reduceFx showCutIns attackSpeed sfxVolume'],
  ['Mesa','tableLayout enabled prepareBattle resultPanel scanCard autoFrame'],
  ['Viagem','exploreOn npcPortraits'],
  ['Apresentação','intensity cutIns cutInVillain skillBand battleScreens critArt'],
  ['Transmissão','streamMode streamUser streamView streamVolume streamFollowsGm'],
  ['Foundry','hideTah hideFoundry hideFoundryTarget hideFoundryNumbers debug'],
  ['Outros estilos','theme hud2Theme uiScale tokenLabels heroColors foeFocus glowTurn foeIdle glitch']
];
function control(key,config,value){
  const name='name="'+key+'"';
  if(config.type===Boolean)return '<input type="checkbox" '+name+(value?' checked':'')+'>';
  if(config.choices)return '<select '+name+'>'+Object.entries(config.choices).map(([k,v])=>
    '<option value="'+esc(k)+'"'+(String(value)===k?' selected':'')+'>'+esc(v)+'</option>').join('')+'</select>';
  if(config.range){
    const {min,max,step}=config.range;
    return `<span><output>${Number(value)}%</output><input type="range" ${name} min="${min}" max="${max}" step="${step}" value="${Number(value)}"></span>`;
  }
  return '<input type="text" '+name+' value="'+esc(String(value??''))+'" placeholder="Caminho da pasta">';
}

export function preferences(personal=false){
  if(streamOn())return;
  if(document.querySelector('.pp-settings[open]'))return;
  const dialog=document.createElement('dialog');
  dialog.className='pp-settings';
  const fields=new Map(),groups=[];
  for(const [label,keys] of sections){
    let html='';
    for(const key of keys.split(' ')){
      const cfg=game.settings.settings.get(MODULE_ID+'.'+key);
      if(!cfg?.config || (cfg.scope==='world' && !game.user.isGM))continue;
      const value=setting(key)??cfg.default;
      fields.set(key,{cfg,value});
      const title=cfg.name.split(' · ').at(-1);
      html+=`<label><span><b>${esc(title)}</b><small>${esc(cfg.hint)}</small></span>${control(key,cfg,value)}</label>`;
    }
    if(html)groups.push({label,html});
  }
  const start=personal?0:Math.max(0,groups.findIndex(g=>g.label==='Mesa'));
  dialog.innerHTML=`<form><header><strong>Ajustes do Baralho</strong><button type="button" data-close aria-label="Fechar">×</button></header>
    <nav>${groups.map(({label},i)=>`<button type="button" data-tab="${i}">${label}</button>`).join('')}</nav>
    <main>${groups.map(({html,label})=>`<section><h3>${label}</h3>${label==='Outros estilos'?'<p>Preferências dos layouts Original e Horizonte. O Baralho usa sua própria paleta e tipografia.</p>':''}${html}</section>`).join('')}</main>
    <footer><span role="status"></span><button type="button" data-close>Cancelar</button><button type="submit">Salvar</button></footer></form>`;
  const form=dialog.querySelector('form'),status=dialog.querySelector('[role=status]');
  const tabs=[...form.querySelectorAll('[data-tab]')];
  function show(index){
    tabs.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
    form.querySelectorAll('section').forEach((s,i)=>s.hidden=i!==index);
    form.querySelector('main').scrollTop=0;
  }
  tabs.forEach((b,i)=>b.onclick=()=>show(i));
  for(const b of form.querySelectorAll('[data-close]'))b.onclick=()=>dialog.close();
  for(const [key,{cfg}] of fields){
    const input=form.elements.namedItem(key);
    if(input.tagName==='SELECT' && input.value!==String(fields.get(key).value)){
      input.add(new Option('Valor atual',String(fields.get(key).value),true,true));
    }
    const title=input.closest('label').querySelector('b');
    title.dataset.scope=cfg.scope==='world'?'Mesa':'Local';
    if(cfg.range)input.oninput=()=>input.previousElementSibling.textContent=input.value+'%';
  }
  show(start);
  dialog.onclose=()=>dialog.remove();
  let busy=false;
  dialog.oncancel=e=>{if(busy)e.preventDefault()};
  form.onsubmit=async e=>{
    e.preventDefault();
    if(busy)return;
    const changes=[];
    for(const [key,{cfg,value}] of fields){
      const el=form.elements.namedItem(key);
      const next=cfg.type===Boolean?el.checked:cfg.type===Number?Number(el.value):el.value;
      if(next!==value && (cfg.scope!=='world'||game.user.isGM))changes.push([key,next]);
    }
    busy=true;
    status.textContent='Salvando…';
    for(const el of form.elements)el.disabled=true;
    try{
      for(const [key,next] of changes){
        await game.settings.set(MODULE_ID,key,next);
        fields.get(key).value=next;
      }
      dialog.close();
    }catch(err){
      status.textContent='Falha ao salvar. '+err.message;
      for(const el of form.elements)el.disabled=false;
      busy=false;
    }
  };
  document.body.append(dialog);
  dialog.showModal();
}
