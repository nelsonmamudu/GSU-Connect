/* GSU Connect · Liquid Glass FX layer. Load AFTER liquid-glass.js and liquid-glass-fx.css. No dependencies.
   What it adds (all follow how Apple's Liquid Glass behaves):
   1. TOUCH: a pressed glass button/link lifts (scale up), its lensing gets stronger, a specular highlight follows
      the finger, then it springs back with a small overshoot. Applies to every .lg that is a <button>, <a>,
      [role=button] or has data-press.
   2. TILT: the bright rim angle shifts a little as the phone tilts (where the device allows it).
   3. SHEETS: a glass sheet that morphs out of the link that opened it, "materialises" by growing its lensing
      (not by fading), can be dragged down to dismiss, and turns more opaque as you read (long text needs it).
      Open:  <a data-sheet="privacy">  opens  <div class="lg-scrim" id="sheet-privacy" hidden> ... </div>
      Close: any [data-close], the dimmed area, Escape, or drag the header down.  API: LGFX.open(scrim, originEl), LGFX.close(scrim). */
(function(){
 if(window.LGFX)return;
 var SEL='.lg,.glass',root=document.documentElement,RM=matchMedia('(prefers-reduced-motion: reduce)').matches;

 /* spring curve as CSS linear(): stiffness 190, damping 13 (about 18% overshoot) */
 if(window.CSS&&CSS.supports&&CSS.supports('transition-timing-function','linear(0,1)')){
  var k=190,c=13,x=0,v=0,dt=1/120,p=[0],n=0,t;
  for(t=0;t<1.6;t+=dt){v+=(-k*(x-1)-c*v)*dt;x+=v*dt;n++;if(n%3===0)p.push(+x.toFixed(3));if(t>.25&&Math.abs(x-1)<.0015&&Math.abs(v)<.01)break}
  p.push(1);root.style.setProperty('--lg-spring','linear('+p.join(',')+')');root.style.setProperty('--lg-spring-t',t.toFixed(2)+'s');
 }

 /* animate the refraction strength of one glass element: k = multiplier (1 = normal, 0 = flat) */
 function lens(el,to,ms,from){
  var f=el._f;if(!f||RM)return;var ms_=f.querySelectorAll('feDisplacementMap');if(!ms_.length)return;
  if(el._lf!==f){el._lf=f;el._ls=[].map.call(ms_,function(m){return +m.getAttribute('scale')});el._lk=1}
  if(from!=null)el._lk=from;
  cancelAnimationFrame(el._lr);var a=el._lk,t0=performance.now(),d=ms||200;
  (function s(now){var u=Math.min(1,(now-t0)/d),kk=a+(to-a)*(1-Math.pow(1-u,3));el._lk=kk;
   [].forEach.call(ms_,function(m,i){m.setAttribute('scale',el._ls[i]*kk)});if(u<1)el._lr=requestAnimationFrame(s)})(t0);
 }

 /* 1. touch */
 var cur=null;
 /* gel feel: the glass leans toward the finger and stretches a little along the direction of the touch */
 function spot(g,e){var r=g.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top,dx=Math.max(-1,Math.min(1,(x/r.width-.5)*2)),dy=Math.max(-1,Math.min(1,(y/r.height-.5)*2)),S=g.style;
  S.setProperty('--mx',x+'px');S.setProperty('--my',y+'px');
  S.setProperty('--lg-tx',(dx*4).toFixed(1)+'px');S.setProperty('--lg-ty',(dy*3).toFixed(1)+'px');
  S.setProperty('--lg-sx',(1.04+Math.abs(dx)*.04).toFixed(3));S.setProperty('--lg-sy',(1.04+Math.abs(dy)*.03-Math.abs(dx)*.02).toFixed(3))}
 addEventListener('pointerdown',function(e){
  var g=e.target.closest&&e.target.closest('button,a,[role=button],[data-press]');
  if(!g||!g.matches(SEL)||g.disabled||e.button>0)return;
  cur=g;g.classList.add('lg-down');spot(g,e);lens(g,1.4,160);
 },true);
 addEventListener('pointermove',function(e){if(cur)spot(cur,e)});
 function up(){if(!cur)return;cur.classList.remove('lg-down');lens(cur,1,320);cur=null}
 addEventListener('pointerup',up);addEventListener('pointercancel',up);

 /* 2. tilt */
 if(!RM&&window.DeviceOrientationEvent){var tq=0;addEventListener('deviceorientation',function(e){
  if(e.gamma==null||tq)return;var g=e.gamma;tq=requestAnimationFrame(function(){tq=0;root.style.setProperty('--lg-tilt',Math.max(-28,Math.min(28,g*.7)).toFixed(1)+'deg')})})}

 /* 3. sheets */
 function prog(sh){var b=sh.querySelector('.lg-body'),m=b.scrollHeight-b.clientHeight;
  sh.style.setProperty('--lg-p',m>0?(b.scrollTop/m).toFixed(3):0);sh.style.setProperty('--lg-read',Math.min(1,b.scrollTop/140).toFixed(3))}
 function open(sc,origin){
  var sh=sc&&sc.querySelector('.lg-sheet');if(!sh||!sc.hidden)return;
  sc.hidden=false;root.classList.add('lg-lock');sc._o=origin||null;
  /* the page behind the sheet is inert while it is open, so nothing outside the dialog can be tapped or focused */
  var app=document.getElementById('root');
  if(app){app.setAttribute('inert','');app.setAttribute('aria-hidden','true')}
  if(window.LiquidGlass&&LiquidGlass.refresh)LiquidGlass.refresh(); /* build the sheet's glass now that it has a size */
  var o=origin&&origin.getBoundingClientRect(),s=sc.getBoundingClientRect();
  sh.style.setProperty('--lg-ox',o?(o.left+o.width/2-s.left-sh.offsetLeft)+'px':'50%');
  sh.style.setProperty('--lg-oy',o?(o.top+o.height/2-s.top-sh.offsetTop)+'px':'100%');
  sh.querySelector('.lg-body').scrollTop=0;prog(sh);
  sc.classList.remove('lg-in');void sc.offsetWidth;sc.classList.add('lg-in');
  lens(sh,1,520,0);
  setTimeout(function(){sh.focus&&sh.focus({preventScroll:true})},60);
 }
 function close(sc){
  if(!sc||sc.hidden)return;var sh=sc.querySelector('.lg-sheet');
  sc.classList.remove('lg-in');lens(sh,0,200);sh.style.setProperty('--lg-y','0px');
  setTimeout(function(){sc.hidden=true;root.classList.remove('lg-lock');
   var app=document.getElementById('root');if(app){app.removeAttribute('inert');app.removeAttribute('aria-hidden')}
   var o=sc._o;if(o&&o.focus)o.focus({preventScroll:true})},240);
 }
 addEventListener('scroll',function(e){var b=e.target;if(b.classList&&b.classList.contains('lg-body'))prog(b.closest('.lg-sheet'))},true);
 document.addEventListener('click',function(e){
  var t=e.target.closest('[data-sheet]');
  if(t){e.preventDefault();open(document.getElementById('sheet-'+t.dataset.sheet),t);return}
  var c=e.target.closest('[data-close]');if(c){close(c.closest('.lg-scrim'));return}
  if(e.target.classList&&e.target.classList.contains('lg-scrim'))close(e.target);
 });
 addEventListener('keydown',function(e){
  if(e.key==='Escape'){[].forEach.call(document.querySelectorAll('.lg-scrim:not([hidden])'),close);return}
  if(e.key!=='Tab')return;
  /* keep Tab / Shift+Tab inside the open policy sheet */
  var sc=document.querySelector('.lg-scrim:not([hidden])');if(!sc)return;
  var f=sc.querySelectorAll('button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])');
  if(!f.length)return;
  var first=f[0],last=f[f.length-1],a=document.activeElement,inside=sc.contains(a);
  var onSheet=!!(a&&a.classList&&a.classList.contains('lg-sheet'));
  if(e.shiftKey&&(!inside||onSheet||a===first)){e.preventDefault();last.focus()}
  else if(!e.shiftKey&&(!inside||a===last)){e.preventDefault();first.focus()}
 });

 /* drag the header down to dismiss (rubber-band, then spring back or close) */
 var dr=null;
 addEventListener('pointerdown',function(e){
  var h=e.target.closest&&e.target.closest('[data-drag]');if(!h||e.target.closest('button,a'))return;
  var sh=h.closest('.lg-sheet');dr={sh:sh,y:e.clientY,t:e.timeStamp,dy:0};sh.classList.add('lg-drag');
 });
 addEventListener('pointermove',function(e){if(!dr)return;dr.dy=Math.max(0,e.clientY-dr.y);dr.sh.style.setProperty('--lg-y',dr.dy*.92+'px')});
 function end(e){if(!dr)return;var d=dr;dr=null;d.sh.classList.remove('lg-drag');
  if(d.dy>120||d.dy/Math.max(1,e.timeStamp-d.t)>.7)close(d.sh.closest('.lg-scrim'));else d.sh.style.setProperty('--lg-y','0px')}
 addEventListener('pointerup',end);addEventListener('pointercancel',end);

 /* 4. glass toggle with a sliding liquid highlight: container [data-seg] holding <i class="lg-thumb"> and buttons; mark the chosen button with class "on" */
 function seg(c){var t=c.querySelector('.lg-thumb');if(!t)return;
  function mv(){var b=c.querySelector('.on');if(!b||!b.offsetWidth)return;t.style.width=b.offsetWidth+'px';t.style.transform='translateX('+b.offsetLeft+'px)';t.classList.remove('mv');void t.offsetWidth;t.classList.add('mv')}
  c.addEventListener('click',function(){requestAnimationFrame(mv)});c._mv=mv;mv()}
 function segs(n){(n||document).querySelectorAll('[data-seg]').forEach(function(c){if(!c._mv)seg(c);else c._mv()})}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',function(){segs()});else segs();
 window.LGFX={open:open,close:close,seg:segs};
})();
