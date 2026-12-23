const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const { createServer } = require('node:http');
const { readFile } = require('node:fs/promises');
const { resolve, extname } = require('node:path');
const assert = require('node:assert/strict');
const html='<!doctype html><meta charset="utf-8"><style>button{height:32px;overflow:hidden}body{background:#948e82}</style><link rel="stylesheet" href="/styles/tokens.css"><link rel="stylesheet" href="/styles/otherside.css"><link rel="stylesheet" href="/styles/shell.css"><link rel="stylesheet" href="/styles/hud2.css"><link rel="stylesheet" href="/styles/cartografia.css"><link rel="stylesheet" href="/styles/arcade.css"><link rel="stylesheet" href="/styles/horizon.css"><link rel="stylesheet" href="/styles/baralho.css"><div id="osc-root"></div>';
async function run() {
 const root=resolve(__dirname,'../..');
 const srv=createServer(async(req,res)=>{
  if(req.url==='/'){res.setHeader('Content-Type','text/html');res.end(html);return;}
  try { const path=resolve(root,'.'+req.url); if(!path.startsWith(root+'/'))throw Error();
   res.setHeader('Content-Type',{'.png':'image/png','.svg':'image/svg+xml','.css':'text/css','.mjs':'text/javascript','.woff2':'font/woff2'}[extname(path)]||'application/octet-stream');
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
 page.on('console',m=>{if(m.type()==='warning')console.log(m.text().slice(0,300))});
 page.setDefaultTimeout(6000);
 await page.setViewportSize({width:1920,height:1009});
 await page.evaluate(async()=>{
   const {Stage}=await import('/scripts/stage.mjs');
   const {Shell}=await import('/scripts/features/shell/shell.mjs');
   const {Results}=await import('/scripts/features/shell/results.mjs');
   window.config={enabled:true,hud2Theme:'arcade',sfxVolume:0,chatCombat:false,bigText:true};
   window.CONFIG={statusEffects:[]};
   window.canvas={ready:true,tokens:{placeables:[],get:()=>null},scene:null};
   window.Hooks={on(){},callAll(){}};
   window.foundry={utils:{deepClone:structuredClone},applications:{api:{}}};
   window.ui={sidebar:{},notifications:{warn:console.warn,info:msg=>window.notice=msg,error:console.error}};
   document.body.innerHTML='<div id="sidebar" style="position:fixed;right:0;width:330px;height:100%"></div><div id="scene-controls" style="height:300px;width:86px"></div>';
   document.body.style.background='url(/styles/arena.png) center/cover fixed';
   const spell=(name,damage)=>({type:'spell',id:name,name,system:{cost:{amount:10},targeting:{rule:'multiple',max:3},description:'Uma língua de fogo atinge os alvos escolhidos, causando dano de fogo.',rollInfo:{damage:{type:{value:'fire'},hasDamage:{value:damage}}}}});
   const cs=['Luna_gacha0612','Cain_13','SussuBean','Sorreio','Harpy','Orc Hunter','Harpy','Orc Hunter'].map((name,i)=>{
     const id=String(i), hero=i<4;
     const actor={name,id,uuid:'Actor.'+id,type:hero?'character':'npc',isOwner:true,items:[],statuses:new Set(),img:'/styles/portrait.svg',effects:[],
       getFlag:(_,k)=>k==='color'?['#ff3c50','#73ec9e','#ffa34c','#a784ff'][i]:null,
       itemTypes:{spell:[spell('Vortex',true),spell('Cura',false)],basic:[{name:'Garra',id:'attack',type:'basic',system:{description:'Uma garra.'}}]},
       system:{resources:{hp:{value:i===4?0:41,max:60},mp:{value:51,max:61},ip:{value:6,max:6},fp:{value:2}},rank:{value:'soldier'}}};
     return {actor,id,name,totalTurns:1,faction:hero?'friendly':'hostile'};
   });
   cs[5].actor.system.villain={value:'supreme'};cs[5].actor.system.resources.fp.value=15;cs[5].totalTurns=3;
   cs[6].actor.system.resources.mp.max=0;cs[6].actor.system.rank.value='elite';
   cs.forEach(c=>c.actor.system.level={value:10});
   cs.get=id=>cs.find(c=>c.id===id);
   const combat={id:'test',round:2,started:true,combatants:cs,isTurnStarted:true,combatant:cs[0],countTurnsLeft:()=>Object.fromEntries(cs.map(c=>[c.id,1])),system:{currentTurn:'friendly'}};
   window.game={combat,user:{id:'test',isGM:true,targets:new Set()},users:[],socket:{on(){},emit(){}},settings:{get:(_,k)=>config[k]},modules:new Map()};
   window.fromUuidSync=id=>cs.find(c=>c.actor.uuid===id)?.actor;
   window.test={Stage,Shell,Results};
   Stage.init();
   Shell.render();
   Stage.render();
 });
 const click=sel=>page.locator(sel).first().click();
 const shot=async id=>{if(process.env.HUD_CAPTURE)await page.screenshot({path:process.env.HUD_CAPTURE+id+'.png'})};

 page.on('console',msg=>{if(msg.type()==='error')console.log(msg.text().slice(0,120))});
 await page.evaluate(()=>{
    config.tableLayout='baralho';
    config.bigText=false;
    window.originalToken={renderable:true,mesh:{renderable:false},visible:true};
    game.combat.combatants[5].token={object:originalToken};
    const cs=game.combat.combatants;
    cs[0].actor.itemTypes.spell=Array.from({length:12},(_,i)=>({...cs[0].actor.itemTypes.spell[0],id:'sp'+i,name:['Fulgur','Ignis','Glacies','Umbra'][i%4]}));
    window.renderPaperTest=()=>{test.Stage.render();test.Shell.render()};
    renderPaperTest();
 });
 const capture=async name=>{await page.waitForTimeout(360);await shot(name)};
 await page.setViewportSize({width:1920,height:1080});
 await click('.pp-cats [data-cat=spells]');
 await capture('heroi');
 assert.equal(await page.evaluate(()=>originalToken.renderable),false);
 await click('[data-sh=paper]');
 await page.waitForSelector('.pp-menu [data-act=openforge]');
 assert.equal(await page.locator('.pp-menu [data-act=openforge]').count(),1);
 await click('[data-sh=paper]');
 assert.equal(await page.locator('.pp-spell').count(),12);
 await click('.pp-spell');
 await click('.pp-actions [data-act=executeAction]');
 await capture('escolha');
 await click('.pp-foe:nth-child(2) button');
 await page.waitForTimeout(620);
 await capture('giro');
 assert.equal(await page.locator('.pp-unit.front.marked').count(),1);
 await page.evaluate(()=>{game.combat.combatant=game.combat.combatants[5];renderPaperTest()});
 await capture('criatura');
 await click('.pp-spell');
 await capture('prever');
 await click('.pp-actions [data-act=executeAction]');
 await click('.pp-member');
 await page.waitForSelector('.pp-person');
 await page.evaluate(()=>{game.user.isGM=false;renderPaperTest()});
 assert.equal(await page.locator('.pp-person,.pp-member.marked,.pp-spell,.pp-actions').count(),0);
 await page.evaluate(()=>{game.user.isGM=true;config.streamMode=true;renderPaperTest()});
 await capture('stream');
 assert.equal(await page.locator('.pp-spell,.pp-tools,.pp-menu').count(),0);
 await page.evaluate(()=>{config.streamMode=false;game.user.isGM=false;game.combat.combatant=game.combat.combatants[0];document.querySelector('#sidebar').style.display='none';renderPaperTest()});
 await page.setViewportSize({width:2560,height:1600});
 await click('.pp-cats [data-cat=spells]');
 await capture('jogador');
 await page.evaluate(()=>{game.combat.combatant.actor.isOwner=false;renderPaperTest()});
 assert.equal(await page.locator('.pp-cats,.pp-spell,.pp-actions').count(),0);
 await page.evaluate(()=>{game.combat.combatant.actor.isOwner=true;renderPaperTest()});
 await page.setViewportSize({width:1366,height:768});
 await page.evaluate(()=>{document.querySelector('#sidebar').style.display='block';config.bigText=true;renderPaperTest()});
 await capture('compacto');
 await page.evaluate(()=>{config.tableLayout='original';renderPaperTest()});
 assert.equal(await page.locator('.pp-stage').count(),0);
 assert.deepEqual(await page.evaluate(()=>[originalToken.renderable,originalToken.mesh.renderable]),[true,false]);
 await page.evaluate(async()=>{
   config.tableLayout='baralho';
   config.streamMode=true;
   const {Interlude}=await import('/scripts/features/interlude/interlude.mjs');
   const {travelHand}=await import('/scripts/features/baralho/travel.mjs');
   const field=document.createElement('div');
   field.innerHTML=travelHand(12,{stepDown:true});
   document.body.append(field);
   const state={rested:false,session:'camp',picks:{}};
   const actor=game.combat.combatants[0].actor;
   const root=document.createElement('div');
   document.querySelector('#osc-root').append(root);
   const view={root,st:()=>state,visible:()=>true,_benefits(){},heroes:()=>[actor]};
   window.campTest=()=>Interlude.refresh.call(view);
   window.campState=state;
   campTest();
 });
 assert.equal(await page.locator('.pp-threat label').count(),5);
 assert.equal(await page.locator('.pp-threat :checked').inputValue(),'12');
 assert.match(await page.locator('.pp-rest').innerText(),/acampamento/);
 await page.evaluate(()=>{campState.rested=true;campState.picks[0]={act:'Cozinhar · efeito privado'};campTest()});
 assert.equal(await page.locator('.pp-rest').innerText(),'Luna_gacha0612 · Cozinhar');
 assert.deepEqual(errors,[]);
 console.log('Baralho OK');
 }finally{if(br)await br.close();srv.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
