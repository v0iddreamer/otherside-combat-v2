const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const { createServer } = require('node:http');
const { readFile } = require('node:fs/promises');
const { resolve, extname } = require('node:path');
const assert = require('node:assert/strict');
const html='<!doctype html><meta charset="utf-8"><style>button{height:32px;overflow:hidden}body{background:#948e82}</style><link rel="stylesheet" href="/styles/tokens.css"><link rel="stylesheet" href="/styles/otherside.css"><link rel="stylesheet" href="/styles/shell.css"><link rel="stylesheet" href="/styles/hud2.css"><div id="osc-root"></div>';
async function run() {
 const root=resolve(__dirname,'../..');
 const srv=createServer(async(req,res)=>{
  if(req.url==='/'){res.setHeader('Content-Type','text/html');res.end(html);return;}
  try { const path=resolve(root,'.'+req.url); if(!path.startsWith(root+'/'))throw Error();
   res.setHeader('Content-Type',{'.css':'text/css','.mjs':'text/javascript','.woff2':'font/woff2'}[extname(path)]||'application/octet-stream');
   res.end(await readFile(path));
  } catch { res.statusCode=404;res.end(); }
 });
 await new Promise(r=>srv.listen(0,'127.0.0.1',r));
 let br;
 try {
 br=await chromium.launch({executablePath:process.env.CHROMIUM_PATH || undefined});
 const page=await br.newPage(), errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:'+srv.address().port);
 await page.evaluate(async()=>{
  const { Shell }=await import('/scripts/features/shell/shell.mjs');
  const { Results }=await import('/scripts/features/shell/results.mjs');
  window.game={user:{id:'test-gm',isGM:true},settings:{get:(_id,key)=>window.config[key]}};
  window.config={enabled:true,hud2Theme:'cartografia'};
  window.canvas={scene:null};
  window.Hooks={on(){}};
  window.ui={sidebar:{expand(){window.chatOpened=true},changeTab(){}}};
  const root=document.querySelector('#osc-root');
  Shell.init(root);
  Shell.measure=()=>{};
  Shell.syncChat=()=>{};
  Shell.register('combat',{priority:30,active:()=>!window.travelMode,strip:()=>({label:'RODADA 3 · VEZ DOS HERÓIS',round:3,side:'VEZ DOS HERÓIS'})});
  Shell.register('explore',{priority:10,active:()=>!!window.travelMode,
   strip:()=>({label:'EXPLORAÇÃO · MAPA - OTHERSIDE',scene:'Mapa - OtherSide',right:'☀ DIA 1 · MANHÃ'}),
   gm:()=>({title:'EXPLORAÇÃO',items:[
     {x:'roll', label:'ROLAR VIAGEM', main:true}, {x:'period',label:'AVANÇAR PERÍODO'},
     {x:'rest',label:'DESCANSO → MANHÃ'}, {x:'editor',label:'EDITOR'}, {x:'lock',label:'TRAVAR MAPA'},
     {x:'asplayer',label:'VER COMO JOGADOR'}]}),
   onClick:e=>{window.lastTravelAction=e.target.closest('[data-x]')?.dataset.x;}
  });
  Results.init(root);
  window.draw=(sidebar=0,settings={},gm=true)=>{
   Object.assign(window.config,settings);
   game.user.isGM=gm;
   root.style.setProperty('--sh-r',sidebar+'px');
   Shell.render();
   Results.cur={title:'Um nome de habilidade bem comprido para testar mais de uma linha ao renderizar o resultado da ação',total:13,rows:Array.from({length:12},(_,i)=>({name:'Nome de alvo longo para teste de quebra de linha '+i,result:i%2?'hit':'miss',label:'APLICAR',tip:'',action:'applyDamage'}))};
   if (window.travelMode) Results.close();
   else Results.render();
  };
 });
 let count=0;
 for(const [width,height] of [[1920,1009],[1366,768],[1920,1080],[2560,1600],[1024,768]]) {
  await page.setViewportSize({width,height});
  for(const margin of [0,340]) for(const gm of [true,false]) {
   await page.evaluate(([margin,gm])=>window.draw(margin,{hud2Theme:'cartografia'},gm),[margin,gm]);
   assert.equal(await page.locator('.osc-h2-turn').isVisible(),true);
   assert.equal(await page.locator('.osc-z1-tabs').isVisible(),gm);
   const geometry=await page.evaluate((margin)=>{
    const b=document.querySelector('.osc-ap').getBoundingClientRect(), z=document.querySelector('.osc-z1').getBoundingClientRect();
    const rows=document.querySelector('.osc-ap-rows');
    return {contained:[b,z].every(r=>r.left>=-1&&r.right<=innerWidth-margin+1&&r.bottom<=innerHeight+1),
     apart:z.bottom<=b.top,scrollable:rows.scrollHeight>rows.clientHeight,
     footerVisible:document.querySelector('.osc-ap-foot').getBoundingClientRect().bottom<=b.bottom+1};
   },margin);
   assert.deepEqual(geometry,{contained:true,apart:true,scrollable:width<=1920?true:geometry.scrollable,footerVisible:true},JSON.stringify({width,margin,gm}));
   count++;
  }
 }
 await page.getByRole('button',{name:'VER NO CHAT'}).click();
 assert.equal(await page.evaluate(()=>window.chatOpened),true);
 await page.getByRole('button',{name:'FECHAR'}).click();
 assert.equal(await page.locator('.osc-ap').isVisible(),false);
 await page.evaluate(()=>window.draw(0,{hud2Theme:'legacy'}));
 assert.equal(await page.locator('.osc-h2-turn').count(),0);
 assert.equal(await page.locator('.osc-z1-label').isVisible(),true);
 await page.evaluate(()=>{window.draw(0,{hud2Theme:'cartografia'},false);document.querySelector('#osc-root').dataset.stream='1'});
 assert.equal(await page.locator('.osc-ap').isVisible(),false);
 assert.deepEqual(errors,[]);
 await page.evaluate(()=>{
  window.travelMode=true;
  const root=document.querySelector('#osc-root');
  delete root.dataset.stream;
  root.insertAdjacentHTML('beforeend','<div class="osc-z2"><div class="osc-xpn"><div class="osc-xk">HEXÁGONO ATUAL</div><div class="osc-xterr">CAMPO · BAIXO</div><div class="osc-xk">TESTE DE VIAGEM · NO PRÓXIMO PASSO</div><div class="osc-xdie"><b>d8</b></div><div class="osc-xmods">Nenhum poder de viagem no grupo</div></div><details class="osc-xpn"><summary>Diário</summary></details></div><div class="osc-z5 osc-xvote">CLIQUE NUM HEXÁGONO VIZINHO PARA MOVER · 0/0</div>');
 });
 let travelCount=0;
 for(const [width,height] of [[1920,1009],[1366,768],[1920,1080],[2560,1600],[1024,768]]) {
  await page.setViewportSize({width,height});
  for(const margin of [0,300]){
   await page.evaluate(margin=>window.draw(margin,{hud2Theme:'cartografia'},true),margin);
   assert.equal(await page.locator('.osc-h2-scene').innerText(),'Mapa - OtherSide');
   assert.equal(await page.locator('.osc-h2-group').count(),2);
   const buttons=page.locator('.osc-z3 .osc-sb');
   assert.equal(await buttons.count(),9);
   for (const b of await buttons.all()) {
    const metrics=await b.evaluate(el=>{
     const on=document.createRange();on.selectNodeContents(el);
     const textBounds=on.getBoundingClientRect(), box=el.getBoundingClientRect(), css=getComputedStyle(el);
     return {clip:css.clipPath,inside:textBounds.top>=box.top-1&&textBounds.left>=box.left-1&&textBounds.bottom<=box.bottom+1&&textBounds.right<=box.right+1};
    });
    assert.deepEqual(metrics,{clip:'none',inside:true},JSON.stringify({width,margin,label:await b.innerText()}));
   }
   const geom=await page.evaluate((margin)=>{
    const side=document.querySelector('.osc-z3').getBoundingClientRect(), left=document.querySelector('.osc-z2').getBoundingClientRect(), top=document.querySelector('.osc-z1').getBoundingClientRect();
    return {separate:left.right<side.left,within:side.right<=innerWidth-margin+1,below:top.bottom<=side.top+1};
   },margin);
   assert.deepEqual(geom,{separate:true,within:true,below:true});
   await page.getByRole('button',{name:'Avançar período'}).click({timeout:2500});
   assert.equal(await page.evaluate(()=>window.lastTravelAction),'period');
   if(process.env.HUD_CAPTURE && width===1920 && !margin) await page.screenshot({path:process.env.HUD_CAPTURE});
   travelCount++;
  }
 }
 await page.evaluate(()=>window.draw(300,{hud2Theme:'cartografia'},false));
 assert.equal(await page.locator('.osc-z3').isVisible(),false);
 await page.evaluate(()=>window.draw(300,{hud2Theme:'legacy'},true));
 assert.equal(await page.locator('.osc-h2-group').count(),0);
 assert.equal(await page.getByRole('button',{name:'AVANÇAR PERÍODO'}).isVisible(),true);
 assert.deepEqual(errors,[]);
 console.log(travelCount+' configurações de Exploração: rótulos completos, ações preservadas, papel e opt-out OK');
 console.log(count+' configurações do Shell e Results no Chromium com Foundry simulado; chat, fechamento, opt-out e transmissão OK');
 }finally{if(br)await br.close();srv.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
