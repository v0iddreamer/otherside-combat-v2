const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
if(require.main===module){
  process.env.LEQUE_TEST='1';
  require('./verify-combat.cjs');
}

async function capture(page,dir){
  await fs.mkdir(dir,{recursive:true});
  await page.addStyleTag({content:`
    * , *::before, *::after{animation:none!important;transition:none!important}
    body{background:linear-gradient(135deg,#35394f,#746775)!important}
    #sidebar{background:#141529}#scene-controls{background:#192046}
  `});
  await page.evaluate(()=>{
    window.members=[...game.combat.combatants];
    window.members[1].name=window.members[1].actor.name='Guardião das Estrelas do Norte';
    window.members[2].actor.img='';
    config.bigText=true;
  });
  for(const [width,height] of [[1920,1080],[2560,1600]]){
    await page.setViewportSize({width,height});
    for(const layout of ['original','horizon'])for(const side of [0,320])
    for(const role of ['mestre','jogador','espera','obs'])for(const size of [3,4,6]){
      await page.evaluate(({layout,side,role,size})=>{
        config.tableLayout=layout;config.streamMode=role==='obs';
        game.user.isGM=role==='mestre';
        game.user.character=role==='jogador'?members[0].actor:role==='espera'?members[1].actor:null;
        document.querySelector('#sidebar').style.width=side+'px';
        const group=members.slice(0,Math.min(size,4));
        for(let i=4;i<size;i++){
          const id='p'+i;
          group.push({...members[3],id,name:id,actor:{...members[3].actor,id,uuid:'Actor.'+id,name:'Herói '+(i+1)}});
        }
        for(const c of group)c.actor.isOwner=game.user.isGM||game.user.character===c.actor;
        game.combat.combatants.splice(0,99,...group,...members.slice(4));
        test.Shell.render();test.Stage.refresh();
      },{layout,side,role,size});
      await page.evaluate(async()=>{await document.fonts.ready;for(let i=0;i<5;i++)await new Promise(requestAnimationFrame)});
      await page.mouse.move(5,5);
      await page.screenshot({path:path.join(dir,[layout,width,side,role,size].join('-')+'.png'),animations:'disabled'});
    }
  }
  console.log('96 capturas em '+dir);
}
exports.verify=async(page,br)=>{
  if(process.env.HUD_CAPTURE)await capture(page,process.env.HUD_CAPTURE);
  if(!process.env.LEQUE_BASE)await exercise(page,br);
};

async function exercise(page,br){
  await page.evaluate(async()=>{
    game.user.isGM=true;game.users.activeGM=game.user;
    config.streamMode=false;config.tableLayout='leque';config.hud2Theme='azul';
    game.settings.set=async(_,k,v)=>{config[k]=v;test.Stage.refresh()};
    foundry.utils.getRoute=s=>'/mesa/'+s;
    foundry.utils.deepClone=x=>structuredClone(x);
    foundry.applications.apps={FilePicker:{implementation:{
      async uploadPersistent(id,dir,file,body,opts){
        if(dir!==''||opts.notify||id!=='otherside-combat-v2')throw Error('destino');
        window.upload={name:file.name,data:await file.text()};
        return {path:'modules/'+id+'/storage/'+file.name};
      }
    }}};
    test.Shell._horizonFold=false;test.Shell.gearOpen=true;
    test.Stage.render();test.Shell.render();
  });
  const root=page.locator('#osc-root');
  await page.setViewportSize({width:1920,height:1080});await page.waitForTimeout(400);
  if(process.env.LEQUE_SHOT)await page.screenshot({path:process.env.LEQUE_SHOT});
  await page.click('.lq-master');
  assert.equal(await root.getAttribute('data-leque-style'),'pinceladas');
  assert.equal(await root.getAttribute('data-hud2-theme'),null);
  await page.click('.osc-z3-gear [data-act=personal]');
  await page.selectOption('[name=lequeStyle]','pixel');
  assert.equal(await page.locator('[name=lequeTexture]').isVisible(),false);
  await page.click('[data-a=cancel]');
  assert.equal(await root.getAttribute('data-leque-style'),'pinceladas');
  await page.click('.osc-z3-gear [data-act=personal]');
  await page.selectOption('[name=lequeTexture]','giz');
  await page.selectOption('[name=lequePalette]','mata');
  await page.click('[data-a=save]');
  await page.waitForFunction(()=>test.Stage.root.dataset.lequeTx==='giz');
  assert.equal(await root.evaluate(el=>el.style.getPropertyValue('--lq-b')),'#0d6b52');
  await page.click('[data-act=obsprobe]');
  const write=async n=>{
    await page.fill('.osc-lq-probe input[type=number]',String(n));
    await page.click('.osc-lq-probe button[type=submit]');
    await page.waitForFunction(n=>window.upload?.data===String(n),n);
    return page.inputValue('.osc-lq-probe [name=link]');
  };
  const url=await write(1);
  const key=new URL(url).searchParams.get('k');
  assert.match(key,/^[a-zA-Z0-9]{16}$/);
  assert.equal(new URL(url).pathname,'/mesa/modules/otherside-combat-v2/obs/retratos.html');
  const obs=await br.newPage({viewport:{width:520,height:580}});
  let reads=0,down=false;
  await obs.route('**/*',async route=>{
    const name=new URL(route.request().url()).pathname.split('/').at(-1);
    if(name==='obs-teste-'+key+'.json'){
      reads++;
      const f=await page.evaluate(()=>upload);
      assert.equal(name,f.name);
      return route.fulfill({status:down?404:200,contentType:'application/json',body:f.data});
    }
    if(!['retratos.html','teste.css','teste.js','Jersey10.woff2'].includes(name))return route.abort();
    return route.fulfill({path:path.resolve(__dirname,'../..',name.endsWith('.woff2')?'fonts':'obs',name)});
  });
  await obs.goto(url);
  await obs.waitForSelector('output:visible',{timeout:4000});
  assert.equal(await obs.textContent('output'),'1');
  await obs.waitForTimeout(1100);
  assert.equal(await write(2),url);
  await obs.waitForFunction(()=>document.querySelector('output').textContent==='2',null,{timeout:3500});
  down=true;
  await obs.waitForTimeout(1300);
  assert.equal(await obs.textContent('output'),'2');
  const count=reads;
  await obs.goto(url.replace(key,'invalid'));
  await obs.waitForTimeout(1100);
  assert.equal(reads,count);
  await obs.close();
  await page.evaluate(()=>{
    document.querySelector('.osc-lq-probe').close();
    config.tableLayout='original';game.user.isGM=false;
    test.Shell.render();test.Stage.render();
  });
  assert.equal(await root.getAttribute('data-layout'),null);
  assert.equal(await root.getAttribute('data-hud2-theme'),'azul');
  assert.equal(await page.locator('[data-act=obsprobe]').count(),0);
  console.log('Leque · prévia, permissões, prefixo, leitura anônima, regravação, queda e chave inválida OK');
}
