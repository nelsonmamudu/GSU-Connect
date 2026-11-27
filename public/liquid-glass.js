/* GSU Connect · Liquid Glass engine. No dependencies.
   Add class="lg" to a floating element and it becomes glass (also works for elements added later).
   Optional per element: data-lg-amp="14" (refraction strength in px), data-lg-bevel="26" (rim width in px).
   The short forms data-amp / data-bevel are accepted too.
   setLevel(0..1) = clear..tinted (remembered on the device); refresh(true) rebuilds after a theme change.
   Tiers: SVG refraction (Chromium / Android WebView) -> blur (older WebView) -> solid tint.
   LiquidGlass.refresh() re-scans the page; LiquidGlass.tier says which tier is active. */
(function(){
 if(window.LiquidGlass)return;
 var NS='http://www.w3.org/2000/svg',UA=navigator.userAgent,root=document.documentElement;
 var BLUR=!!(window.CSS&&CSS.supports&&(CSS.supports('backdrop-filter','blur(1px)')||CSS.supports('-webkit-backdrop-filter','blur(1px)')));
 var SVG=BLUR&&/Chrome\/|Chromium\//.test(UA)&&!/CriOS|FxiOS|EdgiOS/.test(UA);
 var tier=SVG?'svg':BLUR?'blur':'solid';
 root.classList.add('lg-'+tier);
 var defs,uid=0;
 /* adaptive: in dark mode bright spots behind the glass (like the orb) are gently compressed so text on top stays readable */
 function isDark(){var t=root.getAttribute('data-theme');return t?t==='dark':matchMedia('(prefers-color-scheme: dark)').matches}
 var KEY='gc-glass-level';
 function setLevel(k,save){k=Math.max(0,Math.min(1,+k||0));root.style.setProperty('--lg-k',k);if(save!==false)try{localStorage.setItem(KEY,k)}catch(e){}}
 try{var sv=localStorage.getItem(KEY);if(sv!==null)setLevel(sv,false)}catch(e){}
 var ro=window.ResizeObserver?new ResizeObserver(function(es){es.forEach(function(e){build(e.target)})}):null;

 function getDefs(){
  if(defs&&defs.isConnected)return defs;
  var s=document.createElementNS(NS,'svg');
  s.setAttribute('width','0');s.setAttribute('height','0');s.setAttribute('aria-hidden','true');
  s.style.cssText='position:absolute;width:0;height:0;pointer-events:none';
  defs=document.createElementNS(NS,'defs');s.appendChild(defs);(document.body||root).appendChild(s);
  return defs;
 }
 function sweep(){
  if(!defs)return;
  [].slice.call(defs.children).forEach(function(f){if(!f._el||!f._el.isConnected)f.remove()});
 }

 /* Build the displacement map (rounded-rect signed distance field, toric rim profile 1 - sqrt(1 - u^2))
    and an SVG filter: small blur, 3 displacement passes at slightly different scales (R/G/B dispersion),
    then 1.7x saturation. */
 function build(el){
  if(!SVG||!el.isConnected)return;
  var w=Math.round(el.offsetWidth),h=Math.round(el.offsetHeight);if(!w||!h)return;
  var r=Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius)||0,w/2,h/2);
  var bevel=Math.min(r*.95||12,+(el.getAttribute('data-lg-bevel')||el.getAttribute('data-bevel'))||26);
  var amp=+(el.getAttribute('data-lg-amp')||el.getAttribute('data-amp'))||14;
  el.classList.toggle('lg-sm',Math.min(w,h)<64);
  var key=[w,h,r,bevel,amp].join('x');
  if(el._k!==key||!el._f||!el._f.isConnected){
   var c=document.createElement('canvas');c.width=w;c.height=h;
   var x=c.getContext('2d'),im=x.createImageData(w,h),B=im.data;
   for(var j=0;j<h;j++)for(var i=0;i<w;i++){
    var px=i+.5-w/2,py=j+.5-h/2,qx=Math.abs(px)-(w/2-r),qy=Math.abs(py)-(h/2-r);
    var ox=Math.max(qx,0),oy=Math.max(qy,0);
    var d=-(Math.hypot(ox,oy)+Math.min(Math.max(qx,qy),0)-r),nx=0,ny=0,m=0;
    if(d>0&&d<bevel){
     var u=1-d/bevel;m=1-Math.sqrt(1-u*u);
     if(ox>0||oy>0){var l=Math.hypot(ox,oy);nx=ox/l*Math.sign(px);ny=oy/l*Math.sign(py)}
     else if(qx>qy){nx=Math.sign(px)}else{ny=Math.sign(py)}
    }
    var k=(j*w+i)*4;B[k]=128-127*m*nx;B[k+1]=128-127*m*ny;B[k+2]=128;B[k+3]=255;
   }
   x.putImageData(im,0,0);
   var S=amp*2,dd=.05,f=document.createElementNS(NS,'filter');
   f.id='lg'+(++uid);f._el=el;
   f.setAttribute('filterUnits','userSpaceOnUse');f.setAttribute('x',0);f.setAttribute('y',0);
   f.setAttribute('width',w);f.setAttribute('height',h);f.setAttribute('color-interpolation-filters','sRGB');
   var dp=function(s,o){return '<feDisplacementMap in="b" in2="m" scale="'+s+'" xChannelSelector="R" yChannelSelector="G" result="'+o+'"/>'};
   f.innerHTML='<feGaussianBlur in="SourceGraphic" stdDeviation="1.3" result="b"/>'+
    '<feImage href="'+c.toDataURL()+'" x="0" y="0" width="'+w+'" height="'+h+'" preserveAspectRatio="none" result="m"/>'+
    dp(S*(1+dd),'r0')+'<feColorMatrix in="r0" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="r"/>'+
    dp(S,'g0')+'<feColorMatrix in="g0" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="g"/>'+
    dp(S*(1-dd),'b0')+'<feColorMatrix in="b0" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="bl"/>'+
    '<feBlend in="r" in2="g" mode="screen" result="rg"/><feBlend in="rg" in2="bl" mode="screen" result="rgb"/>'+
    '<feColorMatrix in="rgb" type="saturate" values="1.7"/>'+(isDark()?'<feComponentTransfer><feFuncR type="table" tableValues="0 .24 .48 .7 .86"/><feFuncG type="table" tableValues="0 .24 .48 .7 .86"/><feFuncB type="table" tableValues="0 .24 .48 .7 .86"/></feComponentTransfer>':'');
   if(el._f)el._f.remove();
   getDefs().appendChild(f);el._f=f;el._k=key;
  }
  el.style.backdropFilter='url(#'+el._f.id+')';
 }

 function init(el){
  if(el._lg)return;el._lg=1;
  if(getComputedStyle(el).position==='static')el.style.position='relative'; /* the rim needs a positioned parent */
  if(ro)ro.observe(el);
  build(el);
 }
 function scan(n){
  if(n.nodeType!==1)return;
  if(n.classList.contains('lg'))init(n);
  if(n.querySelectorAll)n.querySelectorAll('.lg').forEach(init);
 }
 var mo=new MutationObserver(function(ms){
  var removed=0;
  ms.forEach(function(m){
   if(m.type==='attributes'){if(m.target.classList.contains('lg'))init(m.target)}
   else{m.addedNodes.forEach(scan);if(m.removedNodes.length)removed=1}
  });
  if(removed)setTimeout(sweep,300);
 });
 function start(){
  getDefs();
  document.querySelectorAll('.lg').forEach(init);
  mo.observe(root,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});
 }
 window.LiquidGlass={
  tier:tier,
  setLevel:setLevel,getLevel:function(){return +(root.style.getPropertyValue('--lg-k')||.5)},
  refresh:function(force){document.querySelectorAll('.lg').forEach(function(e){if(force)e._k=null;e._lg?build(e):init(e)})}
 };
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();
