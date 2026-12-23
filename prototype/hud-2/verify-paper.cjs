const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const { createServer } = require('node:http');
const { readFile } = require('node:fs/promises');
const { resolve, extname } = require('node:path');
const assert = require('node:assert/strict');
const html='<!doctype html><meta charset="utf-8"><style>button{align-items:center;height:32px;overflow:hidden}body{background:#948e82}</style><link rel="stylesheet" href="/styles/tokens.css"><link rel="stylesheet" href="/styles/otherside.css"><link rel="stylesheet" href="/styles/shell.css"><link rel="stylesheet" href="/styles/hud2.css"><link rel="stylesheet" href="/styles/cartografia.css"><link rel="stylesheet" href="/styles/arcade.css"><link rel="stylesheet" href="/styles/horizon.css"><link rel="stylesheet" href="/styles/baralho.css"><div id="osc-root"></div>';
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
   const listeners=new Map();
   window.Hooks={
     on(k,f){if(!listeners.has(k))listeners.set(k,[]);listeners.get(k).push(f)},
     callAll(k,...a){for(const fn of listeners.get(k)??[])fn(...a)}
   };
   window.foundry={utils:{deepClone:structuredClone,getProperty:(o,k)=>k.split('.').reduce((v,p)=>v?.[p],o)},applications:{api:{}}};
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
 await page.evaluate(()=>{
    const tray=document.createElement('details');
    tray.className='osc-benefits';
    tray.innerHTML='<summary>Acampamento · 1</summary><div>Aulas de combate<button>Marcar como usado</button></div>';
    document.querySelector('#osc-root').append(tray);
    test.Results.cur={title:'Cain_13 → Véspera — Fragmentação de Assalto',total:14,rows:[{name:'Íris do Degelo',result:'hit',label:'Aplicar dano'}]};
    test.Results.render();
 });
 for(const width of [1366,1920]){
   await page.setViewportSize({width,height:width===1366?768:1080});
   await page.evaluate(()=>renderPaperTest());
   for(const open of [false,true]){
     await page.locator('.osc-benefits').evaluate((el,v)=>el.open=v,open);
     const tray=await page.locator('.osc-benefits').boundingBox(),result=await page.locator('.osc-ap').boundingBox();
     assert.ok(result.x+result.width<=tray.x,JSON.stringify({width,tray,result}));
     assert.ok(await page.locator('[data-res=apply]').evaluate(el=>{
       const r=el.getBoundingClientRect();
       return el.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));
     }));
   }
 }
 await page.evaluate(()=>{document.querySelector('.osc-benefits').remove();test.Results.close()});
 const clock=await page.locator('.pp-time').boundingBox(),party=await page.locator('.pp-party').boundingBox();
 assert.ok(clock.x+clock.width<party.x);
 assert.equal(await page.locator('.pp-foe[data-tier=supreme]').count(),1);
 assert.equal(await page.locator('.pp-foe[data-tier=elite]').count(),1);
 assert.equal(await page.locator('.pp-foe[data-tier=soldier]').count(),2);
 assert.equal(await page.locator('.pp-party .pp-track').evaluateAll(es=>es.every(e=>e.clientWidth>8)),true);
 assert.equal(await page.evaluate(()=>originalToken.renderable),false);
 await click('[data-sh=paper]');
 await page.waitForSelector('.pp-menu [data-act=openforge]');
 assert.equal(await page.locator('.pp-menu [data-act=openforge]').count(),1);
 await click('[data-sh=paper]');
 assert.equal(await page.locator('.pp-spell').count(),12);
 await click('.pp-spell');
 await click('.pp-actions [data-act=executeAction]');
 await capture('escolha');
 assert.equal(await page.locator('.pp-targets details').count(),2);
 await click('.pp-targets details:nth-child(2) summary');
 await click('.pp-targets [data-key="6"]');
 await page.waitForSelector('.pp-targets [data-key="6"][aria-pressed=true]');
 assert.equal(await page.locator('.pp-targets details[open]').count(),2);
 await page.waitForTimeout(620);
 await capture('giro');
 assert.equal(await page.locator('.pp-unit.front.marked').count(),1);
 await page.evaluate(()=>{
   config.attackSpeed=90;
   for(const id of ['fu-azure-compendia','sequencer'])game.modules.set(id,{active:true});
   window.strike=(actor,target,result)=>Hooks.callAll('createChatMessage',{
     getFlag:(_,k)=>k==='Check'?{actorUuid:'Actor.'+actor,additionalData:{targets:[{uuid:'Actor.'+target,result}]}}:null
   });
   test.Stage.picking=null;
   strike(0,5,'hit');
 });
 await page.waitForSelector('.pp-fx.spark[data-target="5"]');
 assert.ok(await page.evaluate(()=>{
    const r=document.querySelector('.pp-unit[data-id="5"] img').getBoundingClientRect();
    const spark=document.querySelector('.pp-fx.spark').getBoundingClientRect();
    return Math.abs(r.x+r.width/2-spark.x-spark.width/2)<4;
 }));
 await page.evaluate(()=>{game.combat.combatant=game.combat.combatants[5];renderPaperTest()});
 await capture('criatura');
 await click('.pp-spell');
 await capture('prever');
 await click('.pp-actions [data-act=executeAction]');
 await click('.pp-member');
 await page.waitForSelector('.pp-person');
 await page.evaluate(()=>{test.Stage.picking=null;strike(5,0,'hit')});
 await page.waitForSelector('.pp-fx.hit[data-target="0"]');
 await page.evaluate(()=>{
   const a=game.combat.combatants[0].actor;
   Hooks.callAll('preUpdateActor',a);
   Hooks.callAll('projectfu.events.damage',{actor:a,damageContext:{damageType:'ice'}});
   a.system.resources.hp.value-=8;
   Hooks.callAll('updateActor',a,{system:{resources:a.system.resources}});
 });
 await page.waitForSelector('.pp-fx.damage[data-target="0"]');
 assert.equal(await page.locator('.pp-fx.damage.el-ice').textContent(),'-8 PVGELO');
 await page.evaluate(()=>{
   const a=game.combat.combatants[5].actor;
   Hooks.callAll('preUpdateActor',a);
   Hooks.callAll('projectfu.events.damage',{target:{actor:a},type:'bolt'});
   a.system.resources.hp.value-=10;
   Hooks.callAll('updateActor',a,{system:{resources:a.system.resources}});
 });
 await page.waitForSelector('.pp-fx.damage.el-bolt[data-target="5"]');
 assert.equal(await page.locator('.pp-fx.damage.el-bolt small').textContent(),'RAIO');
 await page.evaluate(()=>{
   const a=game.combat.combatants[5].actor;
   a.statuses.add('poisoned');
   Hooks.callAll('createActiveEffect',{parent:a,statuses:new Set(['poisoned'])});
 });
 await page.waitForSelector('.pp-fx.status[data-target="5"]');
 assert.equal(await page.locator('.pp-foe[data-tier=supreme] .pp-condition').textContent(),'ENVENENADO');
 await page.evaluate(()=>{
   const cs=game.combat.combatants;
   Hooks.callAll('projectfu.events.spell',{actor:cs[5].actor,item:{name:'Glacies',type:'spell',id:'glacies'},
     targets:cs.slice(0,3).map(c=>({actor:c.actor}))});
 });
 await page.waitForSelector('.pp-fx.frost');
 assert.equal(await page.locator('.pp-person').count(),3);
 await page.waitForSelector('.pp-fx.crystal[data-target="2"]');
 for(const id of ['0','1','2'])assert.equal(await page.locator('.pp-fx.crystal[data-target="'+id+'"]').count(),7);
 await shot('glacies');
 await page.evaluate(()=>{game.combat.combatants[5].actor.statuses.clear();test.Stage.lastTargets.clear();renderPaperTest()});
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
 assert.ok(await page.locator('.pp-party').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
 assert.ok(await page.locator('.pp-member .pp-track').evaluateAll(es=>es.every(el=>el.clientWidth>5)));
 for(const role of ['gm','owner','watch','obs','manual']){
   for(const phase of ['ready','hero','foe','hidden']){
     await page.evaluate(([role,phase])=>{
       const c=game.combat;
       c.isTurnStarted=phase!=='ready';
       c.combatant=phase==='ready'?null:c.combatants[phase==='foe'?5:0];
       c.combatants[0].hidden=phase==='hidden';
       c.combatants[0].actor.isOwner=role==='owner'||role==='gm';
       game.user.isGM=['gm','manual'].includes(role);
       config.streamUser=role==='obs'?game.user.id:'';
       config.streamMode=role==='manual';
       renderPaperTest();
     },[role,phase]);
     if(['obs','manual'].includes(role))
       assert.equal(await page.locator('.pp-stage button,.pp-tools,.pp-local,.pp-menu').count(),0,role+phase);
     if(role!=='gm'&&phase==='hidden')assert.equal(await page.locator('.pp-person,.pp-member[data-id="0"]').count(),0,role);
     assert.equal(await page.locator('.pp-mode[data-sec=combat] [data-act=start]').count(),0);
     await shot(phase+'-'+role);
   }
 }
 await page.evaluate(()=>{config.streamUser='';config.streamMode=false;game.user.isGM=false;game.combat.combatants[0].hidden=false;config.tableLayout='original';renderPaperTest()});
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
   window.broadcastTest=root;
   window.campState=state;
   campTest();
 });
 assert.equal(await page.locator('.pp-threat label').count(),5);
 assert.equal(await page.locator('.pp-threat :checked').inputValue(),'12');
 assert.match(await page.locator('.pp-rest').innerText(),/acampamento/);
 await page.evaluate(()=>{campState.rested=true;campState.picks[0]={act:'Cozinhar · efeito privado'};campTest()});
 assert.equal(await page.locator('.pp-rest').innerText(),'Luna_gacha0612 · Cozinhar');
 await page.setViewportSize({width:1920,height:1080});
 await page.evaluate(async()=>{
    const {Interlude}=await import('/scripts/features/interlude/interlude.mjs');
    const {travelHand}=await import('/scripts/features/baralho/travel.mjs');
    broadcastTest.remove();
    document.querySelector('.pp-threat').parentElement.remove();
    config.streamMode=false;config.bigText=false;
    const heroes=game.combat.combatants.slice(0,4).map(c=>c.actor);
    const owner=heroes[0];
    owner.isOwner=true;
    const get=owner.getFlag;
    owner.getFlag=(m,k)=>k==='campTraining'?['combat','dream']:get(m,k);
    game.combat=null;
    document.querySelector('#sidebar').style.display='none';
    document.querySelector('#scene-controls').style.display='none';
    const root=document.createElement('div');
    root.className='osc-il';
    document.querySelector('#osc-root').append(root);
    const st={rested:true,picks:{},place:'ermos'};
    config.interlude=st;
    const view={root,st:()=>st,visible:()=>true,_benefits(){},heroes:()=>heroes,selection:owner.id,_ownForms:Interlude._ownForms};
    test.Shell.register('interlude',{priority:40,active:()=>true,paperParty:()=>heroes,strip:()=>({label:'Grupo descansado',right:'Ermos'})});
    renderPaperTest();
    Interlude.refresh.call(view);
    window.setupRest=()=>{
      owner.getFlag=(m,k)=>k==='campTraining'?[]:get(m,k);
      Interlude.refresh.call(view);
    };
    window.showTrip=()=>{
       game.user.isGM=true;
       test.Shell.register('explore',{priority:80,active:()=>true,paperParty:()=>heroes,strip:()=>({scene:'Vale de Raska',right:'Dia 3 · Tarde'}),gm:()=>({items:['Rolar viagem','Avançar período','Acampar','Editor do mapa','Travar mapa','Ver como jogador'].map((label,i)=>({label,x:String(i),main:!i}))})});
       root.className='osc-exp';
       root.innerHTML='<div class="osc-z4 osc-xev">'+travelHand(8,{})+'<div class="osc-xev-btns"><button data-x="cancel-plan">Voltar</button></div></div>';
       renderPaperTest();
    };
 });
 await capture('camp');
 assert.equal(await page.locator('.pp-brief').count(),2);
 await click('.pp-activities [data-activity] summary');
 await capture('campOpen');
 await page.evaluate(()=>setupRest());
 await capture('repertorio');
 assert.ok(await page.locator('.camp-library').evaluate(el=>{
    const grid=el.querySelector('.camp-grid').getBoundingClientRect(),preview=el.querySelector('aside').getBoundingClientRect();
    return grid.right<=preview.left&&el.scrollWidth<=el.clientWidth+1;
 }));
 await page.evaluate(()=>{
    const box=document.querySelector('.pp-activities');
    box.className='osc-camp-sheet';
    box.parentElement.className='osc-camp';
 });
 const colors=await page.locator('.camp-library').evaluate(el=>['aside','.camp-preview strong','label'].map(x=>{
   const s=getComputedStyle(el.querySelector(x));
   return [s.backgroundColor,s.color];
 }));
 assert.equal(colors[0][0],'rgb(255, 247, 232)');
 assert.equal(colors[1][1],'rgb(87, 46, 133)');
 assert.equal(colors[2][0],'rgb(255, 247, 232)');
 await page.evaluate(()=>showTrip());
 await capture('trip');
 await page.setViewportSize({width:1366,height:768});
 await page.evaluate(()=>{document.querySelector('#sidebar').style.display='block';renderPaperTest()});
 await capture('tripSmall');
 await click('.pp-threat label:nth-child(5)');
 assert.equal(await page.locator('.pp-threat :checked').last().inputValue(),'20');
 await page.evaluate(async()=>{
   const settings=await import('/scripts/settings.mjs');
   const {renderPreparation}=await import('/scripts/staging.mjs');
   const {Explore}=await import('/scripts/explore.mjs');
   const {Interlude}=await import('/scripts/features/interlude/interlude.mjs');
   const registry=new Map();
   window.writes=[];
   Object.assign(game.settings,{settings:registry,register:(m,k,v)=>{registry.set(m+'.'+k,v);config[k]??=v.default},
      set:async(m,k,v)=>{writes.push(k);config[k]=v}});
   game.users=[{id:'obs',name:'OBS',isGM:false}];
   settings.registerSettings(()=>{});
   settings.registerSessionSettings({});
   settings.registerBroadcastSettings(()=>{},()=>{});
   const root=document.querySelector('#osc-root');
   root.querySelector('.osc-exp')?.remove();
   const map=document.createElement('div'),camp=document.createElement('div');
   map.className='osc-exp';camp.className='osc-il';root.append(map,camp);
   const heroes=test.Shell.modes.get('explore').paperParty();
   heroes.forEach(a=>{a.hasPlayerOwner=true});
   const state={routeDie:10,log:[],terrain:{},threat:{}};
   const dg={name:'Santuário',theme:'ruina',rooms:[{title:'Galeria',text:'Um portal',revealed:true,kind:'perigo'}],cur:0,clocks:[]};
   canvas.scene={id:'s',name:'Vale de Raska',getFlag:()=>null};
   game.combats=new Map([['c',{combatants:[],scene:canvas.scene}]]);
   const view=Object.assign(Object.create(Explore),{root:map,state:()=>state,clock:()=>({day:2,label:'Tarde',per:1}),
     heroes:()=>heroes,isMap:()=>true,partyHex:()=>null,_voters:()=>[],_tally:()=>new Map(),votes:new Map(),
     _dgCt:()=>({dg:{...dg,rooms:[{...dg.rooms[0],gm:'SEGREDO'}]},ct:{name:dg.name}}),_dgRoomExtra:()=>''});
   const rest=Object.assign(Object.create(Interlude),{root:camp,heroes:()=>heroes,visible:()=>config.interlude.on});
   test.Shell.modes.delete('interlude');
   view._registerShell();
   test.Shell.register('interlude',{priority:40,active:()=>config.interlude.on,gm:()=>({items:[{il:'set-safe',label:'Local seguro'}]}),onClick:e=>{window.campAction=e.target.closest('[data-il]').dataset.il},paperParty:()=>heroes,strip:()=>({label:'Acampamento',right:'Ermos'})});
   window.sceneTest=(role,scene)=>{
     game.user.isGM=['gm','manual','preview'].includes(role);
     config.streamMode=role==='manual';config.streamUser=role==='obs'?game.user.id:'';
     config.staging=scene==='prep'?{combat:'c',scene:'s'}:{};
     config.interlude={on:scene.startsWith('rest'),picks:{},rested:scene==='rested'};
     view.asPlayer=role==='preview';
     view.editor=scene==='editor';
     view.planning=scene==='plan';
     view.event=['perigo','descoberta'].includes(scene)?{kind:scene,top:'Viagem',title:scene,sub:'Um caminho',ct:{note:'SEGREDO'}}:null;
     state.dg=scene==='dungeon'?dg:null;
     view.isMap=()=>!config.interlude.on && scene!=='prep';
     renderPaperTest();view.refresh();rest.refresh();renderPreparation();test.Shell.render();
   };
   window.backTest=()=>{
     sceneTest('gm','map');
     view.isMap=()=>false;
     canvas.scene.getFlag=(_,k)=>k==='stageKind'?'arena':null;
     game.scenes=[{id:'original',getFlag:()=>({on:true})}];
     view.refresh();
   };
   sceneTest('gm','map');
 });
 await click('[data-sh=paper]');
 await click('.pp-menu [data-act=settings]');
 await capture('settings');
 assert.equal(await page.locator('.pp-settings [name=tableLayout]').count(),1);
 assert.deepEqual(await page.evaluate(()=>{
   const keys=[...game.settings.settings].filter(([,cfg])=>cfg.config).map(([key])=>key.split('.').at(-1));
   return keys.filter(key=>!document.querySelector('.pp-settings [name="'+key+'"]'));
 }),[]);
 for(const tab of await page.locator('.pp-settings nav button').all()){
   await tab.click();
   const active=page.locator('.pp-settings section:not([hidden])');
   assert.equal(await active.count(),1);
   assert.equal(await active.evaluate(el=>el.scrollWidth<=el.clientWidth+1),true,await tab.innerText());
   await shot('tab-'+await tab.getAttribute('data-tab'));
 }
 await click('.pp-settings [data-tab="1"]');
 await page.selectOption('[name=tableLayout]','original');
 await click('.pp-settings footer [data-close]');
 assert.deepEqual(await page.evaluate(()=>writes),[]);
 await page.evaluate(()=>sceneTest('player','map'));
 await click('.pp-local');
 assert.equal(await page.locator('.pp-settings [data-scope=Mesa]').count(),0);
 await click('.pp-settings [name=bigText]');
 await click('.pp-settings [type=submit]');
 assert.deepEqual(await page.evaluate(()=>writes),['bigText']);
 for(const role of ['gm','player','manual','obs','preview']){
   for(const scene of ['map','editor','plan','perigo','descoberta','dungeon','rest','rested','prep']){
     if(role==='preview' && ['rest','rested','prep'].includes(scene))continue;
     await page.evaluate(([role,scene])=>sceneTest(role,scene),[role,scene]);
     const result=await page.evaluate(()=>({
       secret:document.querySelector('#osc-root').innerHTML.includes('SEGREDO'),
       gm:!!document.querySelector('.pp-tools'),
       controls:document.querySelectorAll('.osc-exp button,.osc-il button,#osc-prep button,.pp-local').length,
       wait:!!document.querySelector('#osc-prep.waiting')
     }));
     const id=scene+'-'+role;
     assert.equal(result.secret,role==='gm'&&['perigo','descoberta','dungeon'].includes(scene),id);
     if(['obs','manual'].includes(role)){assert.equal(result.gm,false,id);assert.equal(result.controls,0,id)}
     if(scene==='prep')assert.equal(result.wait,role!=='gm',id);
     if(['perigo','descoberta','dungeon'].includes(scene)){
       assert.equal(await page.locator('.osc-xev').isVisible(),true,id);
       assert.equal(await page.locator('.osc-xev').evaluate(el=>getComputedStyle(el).opacity),'1',id);
     }
     await shot(id);
   }
 }
 await page.evaluate(()=>sceneTest('gm','rest'));
 await click('[data-sh=paper]');
 await click('.pp-menu [data-il=set-safe]');
 assert.equal(await page.evaluate(()=>window.campAction),'set-safe');
 await page.evaluate(()=>backTest());
 await page.waitForSelector('.osc-exp-back [data-v=original]');
 assert.ok(await page.locator('.osc-exp-back button').evaluate(el=>getComputedStyle(el).pointerEvents==='auto'));
 assert.deepEqual(errors,[]);
 console.log('Baralho OK');
 }finally{if(br)await br.close();srv.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
