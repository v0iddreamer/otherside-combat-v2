// A roda é HTML. Nunca misture as coordenadas dos tokens PIXI ocultos com as da mesa.
export function center(el){
  const r=el?.getBoundingClientRect();
  if(!r?.width||!r.height)return null;
  const h=el.naturalWidth?Math.min(r.height,r.width*el.naturalHeight/el.naturalWidth):r.height;
  return {x:r.left+r.width/2,y:r.bottom-h/2};
}
function stamp(host,p,id,kind,text,duration,frames){
  const el=document.createElement('span'),r=host.getBoundingClientRect();
  el.className='pp-fx '+kind;
  el.dataset.target=id;
  el.textContent=text;
  el.style.left=(p.x-r.left)+'px';
  el.style.top=(p.y-r.top)+'px';
  host.append(el);
  if(frames&&!calm(host)){
    const animation=el.animate(frames,{duration,easing:'ease-out'});
    animation.onfinish=animation.oncancel=()=>el.remove();
  }else setTimeout(()=>el.remove(),duration);
  return el;
}
const calm=host=>host.parentElement?.dataset.calm==='1';
const rise=[{transform:'translateY(-8px)'},{offset:.7,opacity:1},{transform:'translateY(-70px)',opacity:0}];
export function pulse(host,point,id,label,kind){
  const el=point(id),p=center(el);
  if(!p)return;
  if(kind==='mp')p.y+=28;
  if(kind==='status')p.y-=38;
  const number=stamp(host,p,id,kind,label,1100,rise);
  if(calm(host)||kind==='mp'||kind==='status')return number;
  const shift=kind==='miss'?[0,34,0]:kind==='hit'?[0,-8,7,-4,2,0]:[0,-3,0];
  el.animate(shift.map(x=>({translate:x+'px 0'})),{duration:300});
  return number;
}
export function strike(host,point,source,targets,rate,crit,ice){
  // A troca de alvo pode recriar os retratos e mover a roda durante o voo.
  for(const [i,{id,result}] of targets.entries()){
    const start=performance.now()+i*95/rate;
    let bolt;
    function frame(now){
      if(!host.isConnected)return;
      if(now<start)return requestAnimationFrame(frame);
      const dst=center(point(id));
      if(!dst){bolt?.remove();return}
      const src=center(point(source));
      const f=calm(host)||!src||source===id?1:Math.min(1,(now-start)/Math.max(590,380/rate));
      if(f<1){
        const r=host.getBoundingClientRect();
        bolt??=stamp(host,src,id,ice?'bolt frost':'bolt',ice?'❄':'',1400);
        const dx=dst.x-src.x,dy=dst.y-src.y;
        bolt.style.left=(src.x+dx*f-r.left)+'px';
        bolt.style.top=(src.y+dy*f-r.top)+'px';
        bolt.style.rotate=Math.atan2(dy,dx)+'rad';
        return requestAnimationFrame(frame);
      }
      bolt?.remove();
      const outcome=typeof result==='function'?result():result;
      const miss=outcome==='miss';
      if(!miss&&!calm(host))stamp(host,dst,id,'spark','',400/rate,[{scale:.18},{scale:1.4,opacity:0}]);
      if(ice&&!miss&&!calm(host)){
        for(let j=0;j<7;j++){
          const a=j*Math.PI*2/7;
          stamp(host,dst,id,'crystal','❄',650/rate,[{scale:.3},{offset:.55,opacity:1},{transform:'translate('+Math.cos(a)*95+'px,'+Math.sin(a)*95+'px) rotate(80deg)',opacity:0}]);
        }
      }
      if(outcome!=='cast')pulse(host,point,id,miss?'Esquiva':crit?'Crítico':outcome==='hit'?'Acerto':'Efeito',miss?'miss':'hit');
    }
    requestAnimationFrame(()=>requestAnimationFrame(frame));
  }
}
