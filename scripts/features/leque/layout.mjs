import { MODULE_ID, setting, streamOn } from '../../util.mjs';

const palettes = {
  tinta:['#2f3cf2','#ff2f9e','#5ef0ff'],
  vinho:['#7a1238','#ffb52e','#ff9d7a'],
  mata:['#0d6b52','#ff7a3d','#8dffcf'],
  noite:['#43308f','#6fffd2','#b9a5ff']
};
const fields = {
  lequeStyle: ['Estilo',{pinceladas:'Pinceladas',pixel:'Pixel',olhar:'Olhar'}],
  lequeTexture: ['Textura',{seca:'Seca',nanquim:'Nanquim',aquarela:'Aquarela',giz:'Giz',spray:'Spray'}],
  lequePalette: ['Paleta',{tinta:'Tinta de OtherSide',vinho:'Vinho e ouro',mata:'Mata e brasa',noite:'Noite e menta',propria:'Própria'}]
};
export function registerLeque(onChange){
  function choice(key){
    const [name,choices]=fields[key];
    return {name,scope:'world',config:false,type:String,choices,default:Object.keys(choices)[0],onChange};
  }
  game.settings.register(MODULE_ID,'lequeStyle',choice('lequeStyle'));
  game.settings.register(MODULE_ID,'lequeTexture',choice('lequeTexture'));
  game.settings.register(MODULE_ID,'lequePalette',choice('lequePalette'));
  game.settings.register(MODULE_ID,'lequeColors',{scope:'world',config:false,type:Array,default:[...palettes.tinta],onChange});
}
function read(){
  const values={lequeStyle:setting('lequeStyle'),lequeTexture:setting('lequeTexture'),lequePalette:setting('lequePalette')};
  for(const [key,[,opts]] of Object.entries(fields)){
    const v=values[key];
    values[key]=Object.hasOwn(opts,v)?v:Object.keys(opts)[0];
  }
  const colors=setting('lequeColors');
  values.lequeColors=palettes.tinta.map((c,i)=>/^#[0-9a-f]{6}$/i.test(colors?.[i])?colors[i]:c);
  return values;
}
let sample=null;
export function clearSample(){sample=null}
const variables=['--lq-b','--lq-p','--lq-nb'];
export function applyLeque(root,enabled=true){
  if(!enabled||setting('tableLayout')!=='leque'){
    if(root.dataset.layout==='leque'){
      delete root.dataset.layout;
      delete root.dataset.lequeStyle;
      delete root.dataset.lequeTx;
      for(const k of variables)root.style.removeProperty(k);
    }
    return false;
  }
  const v=sample??read();
  root.dataset.layout='leque';
  root.dataset.lequeStyle=v.lequeStyle;
  root.dataset.lequeTx=v.lequeTexture;
  const colors=palettes[v.lequePalette]??v.lequeColors;
  variables.forEach((k,i)=>root.style.setProperty(k,colors[i]));
  return true;
}

// A amostra fica no painel local até a confirmação do mestre.
export function appearanceLeque(panel,refresh){
  if(setting('tableLayout')!=='leque')return;
  panel.dataset.leque='1';
  for(const section of panel.querySelectorAll('.osc-pz-body > section')){
    if(section.querySelector('[data-hud-style],[data-k=theme],[data-k=accent],[data-k=fTitle],[data-a=copy]'))section.hidden=true;
  }
  for(const control of panel.querySelectorAll('[data-k=corners],[data-k=opacity],[data-k=glitch]'))control.closest('label').hidden=true;
  if(!game.user.isGM||streamOn())return;
  const original=read(), draft=structuredClone(original);
  const section=document.createElement('section');
  section.className='osc-lq-settings';
  section.innerHTML='<h4>Leque · mesa toda</h4><small>A prévia fica nesta tela. Salvar aplica o visual à mesa.</small>';
  for(const [key,[title,choices]] of Object.entries(fields)){
    const label=document.createElement('label');
    label.innerHTML='<span>'+title+'</span><select name="'+key+'"></select>';
    const select=label.querySelector('select');
    for(const [id,name] of Object.entries(choices))select.add(new Option(name,id));
    select.value=draft[key];
    select.onchange=()=>{draft[key]=select.value;preview()};
    section.append(label);
  }
  const row=document.createElement('div');
  row.style.cssText='display:flex;gap:6px;margin:8px 0';
  const inputs=['Base','Destaque','Apoio'].map((name,i)=>{
    const input=document.createElement('input');
    input.type='color';input.title=name;input.setAttribute('aria-label',name);
    input.style.cssText='flex:1;min-width:0;height:32px;opacity:1';
    input.oninput=()=>{draft.lequeColors[i]=input.value;sample=draft;refresh()};
    row.append(input);
    return input;
  });
  function preview(){
    sample=draft;refresh();
    section.querySelector('[name=lequeTexture]').parentElement.style.display=draft.lequeStyle==='pinceladas'?'':'none';
    inputs.forEach((input,i)=>{
      input.disabled=draft.lequePalette!=='propria';
      input.value=(palettes[draft.lequePalette]??draft.lequeColors)[i];
    });
  }
  section.append(row);
  panel.querySelector('.osc-pz-body').prepend(section);
  preview();
  return async()=>{
    if(!game.user.isGM||streamOn()||setting('tableLayout')!=='leque')return;
    for(const k of ['lequeColors','lequeTexture','lequePalette','lequeStyle']){
      if(JSON.stringify(draft[k])!==JSON.stringify(original[k]))await game.settings.set(MODULE_ID,k,draft[k]);
    }
  };
}
