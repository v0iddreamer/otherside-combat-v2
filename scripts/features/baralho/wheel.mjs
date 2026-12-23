// Coordenadas de tela: a frente é o ponto inferior da elipse.
export const turnTo=(phase,index,n)=>phase+((n-index-phase)%n+n)%n;
export function position(i,phase,n){
  if(n===1)return {x:23,y:75,size:55,depth:1};
  const a=(i+phase)*2*Math.PI/n;
  const depth=(1+Math.cos(a))/2;
  return {x:(n===2?54-25*Math.sin(a)-24*depth:40-25*Math.sin(a)-6*depth),y:43+32*depth,
    size:Math.max(10,17-Math.max(0,n-4))+28*depth*depth,depth};
}
const masked=new Map();
let frame,angle=0,goal=0,signature='',nodes=[],front;
function restore(keep=new Set()){
  for(const [obj,value] of masked) if(!keep.has(obj)){
    if(!obj.destroyed) obj.renderable=value;
    masked.delete(obj);
  }
}
export function clearWheel(){
  cancelAnimationFrame(frame);
  restore();
  signature='';
  nodes=[];
  front=null;
}
export function anchor(id){
  return nodes.find(n=>n.id===id)?.img;
}
function paint(){
  nodes.forEach(({el},i)=>{
    const {x,y,size,depth}=position(i,angle,nodes.length);
    const color=Math.pow(depth,8);
    el.style.cssText='left:'+x+'%;top:'+y+'%;height:'+size+'%;z-index:'+Math.round(depth*100)+';--gray:'+(1-color)*.92+';--shade:'+(.68+color*.32);
  });
}
export function wheel(host,foes,focus,selected,allow,stream,calm,all=foes){
  const keep=new Set();
  for(const {c} of all){
    const token=c.token?.object??canvas.tokens?.get?.(c.tokenId);
    for(const obj of [token,token?.mesh]){
      if(!obj || obj.destroyed || typeof obj.renderable!=='boolean')continue;
      if(!masked.has(obj))masked.set(obj,obj.renderable);
      obj.renderable=false;
      keep.add(obj);
    }
  }
  restore(keep);
  const key=JSON.stringify([stream,foes.map(f=>[f.c.id,f.img,f.name,f.flip])]);
  const index=Math.max(0,foes.findIndex(f=>f.c.id===focus));
  const n=foes.length;
  if(key!==signature||nodes[0]?.el.parentElement!==host){
    cancelAnimationFrame(frame);
    signature=key;
    host.replaceChildren();
    angle=goal=-index;
    front=focus;
    nodes=foes.map(({c,img,name,flip})=>{
      const el=document.createElement(stream?'div':'button');
      el.type='button';el.className='pp-unit';el.title=name;
      const picture=document.createElement('img');
      picture.alt=name;picture.src=img||'icons/svg/mystery-man.svg';
      picture.onerror=()=>{picture.onerror=null;picture.src='icons/svg/mystery-man.svg'};
      if(flip)picture.style.transform='scaleX(-1)';
      el.append(picture);
      host.append(el);
      return {el,id:c.id,img:picture};
    });
    paint();
  }
  if(!n)return;
  nodes.forEach(({el,id},i)=>{
    const marked=selected.has(foes[i].key);

    el.classList.toggle('marked',marked);
    el.classList.toggle('front',id===focus);
    if(!stream)el.dataset.act=allow?'toggle':'ppfocus';
    el.dataset.id=id;
    el.dataset.key=foes[i].key;
    el.setAttribute('aria-pressed',String(marked));
  });
  if(front===focus)return;
  front=focus;
  cancelAnimationFrame(frame);
  const start=angle;
  goal=turnTo(angle,index,n);
  const t=performance.now(),duration=240+340*(goal-angle)/n;
  function animate(now){
    const f=calm?1:Math.min(1,Math.max(0,(now-t)/duration));
    angle=f===1?goal:start+(goal-start)*f*f*(3-2*f);
    paint();
    if(f<1)frame=requestAnimationFrame(animate);
  }
  animate(t);
}
