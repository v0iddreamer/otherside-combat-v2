import {MODULE_ID,route,streamOn} from '../../util.mjs';
import {isActiveGM} from '../../core/bus.mjs';

const permitted=()=>game.user.isGM && isActiveGM() && !streamOn();
let busy=false, last=0;
let key;
function code(){
  const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result='';
  while(result.length<16){
    for(const b of crypto.getRandomValues(new Uint8Array(24))){
      if(b<248)result+=alphabet[b%62];
      if(result.length===16)break;
    }
  }
  return result;
}
export async function writeProbe(value){
  if(!permitted())throw Error('Use o mestre ativo fora da transmissão.');
  if(!Number.isInteger(value)||value<1||value>9999)throw Error('Escolha um número entre 1 e 9999.');
  if(busy||Date.now()-last<1000)throw Error('Aguarde um segundo entre gravações.');
  const picker=foundry.applications?.apps?.FilePicker?.implementation??globalThis.FilePicker;
  if(!picker?.uploadPersistent)throw Error('Este Foundry não oferece gravação persistente.');
  key??=code();
  const name='obs-teste-'+key+'.json';
  const file=new File([JSON.stringify(value)],name,{type:'application/json'});
  busy=true;
  last=Date.now();
  try{
    const result=await picker.uploadPersistent(MODULE_ID,'',file,{},{notify:false});
    if(!result||result.error||result.success===false)throw Error(result?.error||'Gravação recusada pelo servidor.');
    if(result.path&&!result.path.endsWith('/'+name)&&result.path!==name)throw Error('O servidor mudou o nome do arquivo. A fonte precisa de um endereço fixo.');
    const url=new URL(route('modules/'+MODULE_ID+'/obs/retratos.html'),location.origin);
    url.searchParams.set('k',key);
    return url.href;
  }finally{busy=false}
}
export function openProbe(){
  if(!permitted())return ui.notifications.warn('O teste exige o mestre ativo fora da transmissão.');
  if(document.querySelector('.osc-lq-probe'))return;
  const d=document.createElement('dialog');
  d.className='osc-lq-probe';
  d.style.cssText='margin:auto;width:min(440px,92vw);height:fit-content;padding:24px;border:1px solid #636b98;background:#101026;color:white;font:16px/1.4 system-ui';
  d.innerHTML=`<form method="dialog" style="display:grid;gap:12px">
    <strong style="font-size:20px;color:#5ef0ff">Retratos para OBS · Teste</strong>
    <span>Grave 1, copie o link para uma fonte Navegador do OBS e depois grave 2. Só o número ficará público.</span>
    <label>Número <input name="value" type="number" min="1" max="9999" required value="1"></label>
    <button type="submit">Gravar número</button><output role="status"></output>
    <input name="link" readonly aria-label="Link para o OBS" placeholder="O link aparece após gravar">
    <button type="button" disabled>Copiar link</button><button type="button">Fechar</button>
    </form>`;
  const form=d.querySelector('form'),status=d.querySelector('output');
  const {link,value}=form.elements;
  const [save,copy,close]=form.querySelectorAll('button');
  for(const el of form.elements)if(el!==status)el.style.cssText='background:#242340;color:white;border:1px solid #777bb1;width:100%;height:36px;padding:4px 8px';
  save.style.background='#343fdb';
  form.onsubmit=async e=>{
    e.preventDefault();
    save.disabled=true;
    const n=value.valueAsNumber;
    status.textContent='Gravando…';
    try{
      link.value=await writeProbe(n);
      copy.disabled=false;
      status.textContent='Número '+n+' enviado. Confira no OBS.';
    }catch(err){status.textContent='Não foi possível gravar. '+err.message}
    finally{save.disabled=false}
  };
  copy.onclick=async()=>{
    link.select();
    try{await navigator.clipboard.writeText(link.value);status.textContent='Link copiado.'}
    catch{status.textContent='Use Ctrl+C para copiar o link selecionado.'}
  };
  close.onclick=()=>d.close();
  d.onclose=()=>d.remove();
  document.body.append(d);
  d.showModal();
}
export function registerProbe(){
  class Probe extends foundry.applications.api.ApplicationV2 { render(){return openProbe()} }
  game.settings.registerMenu(MODULE_ID,'obsProbe',{name:'Retratos para OBS',label:'Testar conexão',restricted:true,
    icon:'fa-solid fa-tower-broadcast',type:Probe});
}
