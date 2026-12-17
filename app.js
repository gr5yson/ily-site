(function(){
  'use strict';
  var $=function(i){return document.getElementById(i)};
  var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  var intro=$('intro'),main=$('main'),pill=$('pill'),k=$('k'),place=$('place'),sub=$('sub'),cipher=$('cipher'),rp=$('rp');
  var circles=[].slice.call(document.querySelectorAll('#route circle'));
  var viaKey=false,done=false,started=false,gen=0,timers=[],enc='',mode='real',loopRaf=0,lastL=0,entered=false;

  /* tiny seeded random so the night looks the same every visit */
  function rng(a){return function(){a|=0;a=a+0x6D2B79F5|0;var t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}

  /* ───────── the lamp's position, shared by the world and the snow ───────── */
  var lampX=0,lampY=0;
  function measureLamp(){
    var r=$('lamp').getBoundingClientRect();
    lampX=r.left+r.width/2;lampY=r.top+r.height*.169;
  }

  /* ───────── world: stars, ridges, houses, snowfield ───────── */
  var NS='http://www.w3.org/2000/svg',svg=$('world');
  function el(n,a,p){var e=document.createElementNS(NS,n);for(var k in a)e.setAttribute(k,a[k]);if(p)p.appendChild(e);return e}
  function pine(g,x,base,hh,col,r){
    var w=hh*.34,y=base,s='';
    for(var t=0;t<3;t++){var th=hh*(.46-t*.06),tw=w*(1-t*.22),ty=y-hh*(t*.27);
      s+=(t?'L':'M')+(x-tw)+' '+ty+' L'+x+' '+(ty-th)+' L'+(x+tw)+' '+ty+' '}
    return s+'Z '
  }
  function world(){
    measureLamp();
    var w=innerWidth,h=innerHeight,u=Math.min(w,h*1.25)/900,R=rng(11);
    svg.setAttribute('viewBox','0 0 '+w+' '+h);svg.innerHTML='';
    var defs=el('defs',{},svg);
    var g1=el('linearGradient',{id:'far',x1:0,y1:0,x2:0,y2:1},defs);
    el('stop',{offset:0,'stop-color':'#232a52'},g1);el('stop',{offset:1,'stop-color':'#141a38'},g1);
    var g2=el('linearGradient',{id:'near',x1:0,y1:0,x2:0,y2:1},defs);
    el('stop',{offset:0,'stop-color':'#0f1530'},g2);el('stop',{offset:1,'stop-color':'#080c1d'},g2);
    var g3=el('linearGradient',{id:'field',x1:0,y1:0,x2:0,y2:1},defs);
    el('stop',{offset:0,'stop-color':'#3a4673'},g3);el('stop',{offset:.35,'stop-color':'#1b2347'},g3);el('stop',{offset:1,'stop-color':'#0b1029'},g3);
    var pool=el('radialGradient',{id:'pool',cx:.5,cy:.5,r:.5},defs);
    el('stop',{offset:0,'stop-color':'#ffd48a','stop-opacity':.85},pool);
    el('stop',{offset:.45,'stop-color':'#ff9f43','stop-opacity':.28},pool);
    el('stop',{offset:1,'stop-color':'#ff9f43','stop-opacity':0},pool);
    var bl=el('filter',{id:'wb',x:'-100%',y:'-100%',width:'300%',height:'300%'},defs);el('feGaussianBlur',{stdDeviation:3},bl);

    /* stars */
    var gs=el('g',{class:'par','data-d':'.012'},svg),n=Math.round(w*h/7000);
    for(var i=0;i<n;i++){var y=R()*h*.6;
      el('circle',{cx:R()*w,cy:y,r:.35+R()*1.05,fill:'#dfe9ff',opacity:(.15+R()*.7)*(1-y/(h*.7)),class:R()<.12?'tw':'',style:'animation-delay:'+(R()*4).toFixed(2)+'s'},gs)}

    /* far ridge */
    var gf=el('g',{class:'par','data-d':'.018'},svg),fb=h*.68,d='M-60 '+h+' L-60 '+fb;
    function ridge(x,base,amp,ph){return base-(Math.sin(x*.004+ph)*.5+Math.sin(x*.011+ph*2)*.3+Math.sin(x*.027+ph)*.12)*amp}
    var fa=h*.06;
    for(x=-60;x<=w+60;x+=10)d+=' L'+x+' '+ridge(x,fb,fa,1.3);
    d+=' L'+(w+60)+' '+h+'Z';el('path',{d:d,fill:'url(#far)'},gf);
    var t='',x;
    for(x=-40;x<w+40;x+=(15+R()*18)*u*1.3){t+=pine(null,x,ridge(x,fb,fa,1.3)+4,(26+R()*40)*u*1.5)}
    el('path',{d:t,fill:'#10163a'},gf);
    /* houses with lit windows */
    var hs=w>760?[.42,.51,.6,.9]:[.1,.3,.62,.88];
    hs.forEach(function(p,j){
      var hx=p*w,hy=ridge(hx,fb,fa,1.3)+6,hw=(34+R()*16)*u*1.4,hh=hw*.55;
      el('rect',{x:hx-hw/2,y:hy-hh,width:hw,height:hh,fill:'#0c1128'},gf);
      el('path',{d:'M'+(hx-hw*.62)+' '+(hy-hh)+' L'+hx+' '+(hy-hh-hw*.42)+' L'+(hx+hw*.62)+' '+(hy-hh)+'Z',fill:'#0a0f22'},gf);
      el('path',{d:'M'+(hx-hw*.62)+' '+(hy-hh)+' L'+hx+' '+(hy-hh-hw*.42)+' L'+(hx+hw*.62)+' '+(hy-hh)+' L'+(hx+hw*.5)+' '+(hy-hh-1)+' L'+hx+' '+(hy-hh-hw*.34)+' L'+(hx-hw*.5)+' '+(hy-hh-1)+'Z',fill:'#8fa3d6',opacity:.55},gf);
      var ww=hw*.16,nwin=2;
      for(var q=0;q<nwin;q++){
        var wx=hx-hw*.3+q*hw*.38,wy=hy-hh*.78;
        el('rect',{x:wx-ww,y:wy-ww*.6,width:ww*3.4,height:ww*3.4,fill:'#ff9f43',opacity:.5,filter:'url(#wb)',class:'win',style:'animation-delay:'+(j*1.3+q).toFixed(1)+'s'},gf);
        el('rect',{x:wx,y:wy,width:ww*1.4,height:ww*1.6,fill:'#ffd48a',class:'win',style:'animation-delay:'+(j*1.3+q).toFixed(1)+'s'},gf);
      }
    });

    /* near ridge */
    var gn=el('g',{class:'par','data-d':'.04'},svg),nb=h*.8,na=h*.045;d='M-80 '+h+' L-80 '+nb;
    for(x=-80;x<=w+80;x+=10)d+=' L'+x+' '+ridge(x,nb,na,4.1);
    d+=' L'+(w+80)+' '+h+'Z';el('path',{d:d,fill:'url(#near)'},gn);
    t='';
    for(x=-60;x<w+60;x+=(26+R()*30)*u*1.3){t+=pine(null,x,ridge(x,nb,na,4.1)+6,(44+R()*56)*u*1.5)}
    el('path',{d:t,fill:'#070b1b'},gn);

    /* snowfield, with the lamp's pool of light */
    var fy=h*.865;
    d='M0 '+h+' L0 '+fy;
    for(x=0;x<=w;x+=12)d+=' L'+x+' '+(fy-Math.sin(x*.006+.8)*h*.012-Math.sin(x*.017)*h*.006);
    d+=' L'+w+' '+h+'Z';
    el('path',{d:d,fill:'url(#field)'},svg);
    var pr=Math.max(w,h)*.3;
    el('ellipse',{cx:lampX,cy:h*.945,rx:pr,ry:pr*.22,fill:'url(#pool)',style:'mix-blend-mode:screen'},svg);
  }

  /* pointer: a little parallax, and wind for the snow */
  var wind=0,windT=0;
  function point(x){
    var p=x/innerWidth-.5;windT=p*1.4;
    [].forEach.call(svg.querySelectorAll('.par'),function(g){g.style.transform='translateX('+(-p*parseFloat(g.getAttribute('data-d'))*innerWidth).toFixed(1)+'px)'});
  }
  if(!reduce){
    addEventListener('pointermove',function(e){point(e.clientX)},{passive:true});
    addEventListener('deviceorientation',function(e){if(e.gamma!=null)point(innerWidth*(.5+Math.max(-30,Math.min(30,e.gamma))/80))},{passive:true});
  }

  /* ───────── snow: cold white in the dark, amber inside the lamp's light ───────── */
  var sc=$('snow'),sx=sc.getContext('2d'),F=[],W=0,H=0,lastT=0;
  function size(){
    var d=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;sc.width=W*d;sc.height=H*d;sx.setTransform(d,0,0,d,0,0);
    var n=Math.min(260,Math.round(W*H/6500));F=[];
    for(var i=0;i<n;i++){var z=Math.pow(Math.random(),1.6);
      F.push({x:Math.random()*W,y:Math.random()*H,z:z,r:.6+z*2.6,v:.3+z*1.25,s:Math.random()*6.28})}
    if(reduce)frame(0);
  }
  function frame(t){
    var dt=Math.min((t-lastT)/16.7,3)||1;lastT=t;
    wind+=(windT-wind)*.03;
    sx.clearRect(0,0,W,H);
    var LR=Math.min(W,H)*(W>760?.55:.62),cold=new Path2D(),warm=new Path2D(),hot=new Path2D();
    for(var i=0;i<F.length;i++){var f=F[i];
      if(!reduce){
        f.y+=f.v*dt;f.x+=(Math.sin(t/1800+f.s)*.35+wind*(.4+f.z*1.6))*dt;
        if(f.y>H+6){f.y=-6;f.x=Math.random()*W}
        if(f.x>W+6)f.x=-6;else if(f.x<-6)f.x=W+6;
      }
      var dx=f.x-lampX,dy=f.y-lampY,dd=Math.sqrt(dx*dx+dy*dy);
      var P=dd<LR*.45?hot:dd<LR?warm:cold,r=f.r*(dd<LR?1.15:1);
      P.moveTo(f.x+r,f.y);P.arc(f.x,f.y,r,0,6.283);
    }
    sx.globalAlpha=.6;sx.fillStyle='#cfe0ff';sx.fill(cold);
    sx.globalAlpha=.85;sx.fillStyle='#ffe0a6';sx.fill(warm);
    sx.globalAlpha=1;sx.fillStyle='#fff4d6';sx.fill(hot);
    if(!reduce)requestAnimationFrame(frame);
  }
  size();
  var rz;addEventListener('resize',function(){clearTimeout(rz);rz=setTimeout(function(){size();world();paint()},120)});

  /* ───────── intro: dotted map, computed once, two colours that cross-fade ───────── */
  var c1=$('map'),c2=$('map2');
  function noise(x,y){var s=Math.sin(x*12.9898+y*78.233)*43758.5453;return s-Math.floor(s)}
  function smooth(x,y){var xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf);
    var a=noise(xi,yi),b=noise(xi+1,yi),c=noise(xi,yi+1),d=noise(xi+1,yi+1);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v}
  function fbm(x,y){return smooth(x,y)*.55+smooth(x*2.1,y*2.1)*.3+smooth(x*4.3,y*4.3)*.15}
  function build(w,h,step){
    var Rr=Math.max(w,h)*.62,ox=w*.5,oy=h*.4,B=[[],[],[],[],[],[],[],[]];
    for(var y=-Rr;y<Rr;y+=step){for(var x=-Rr;x<Rr;x+=step){
      var d=Math.hypot(x,y);if(d>Rr)continue;
      var px=ox+x,py=oy+y;if(px<-5||px>w+5||py<0||py>h)continue;
      var kk=d/Rr,land=fbm((x+Rr)/Rr*2.2+3,(y+Rr)/Rr*2.2+1)>.5?1:0;
      B[land*4+Math.min(3,(kk*4)|0)].push(px,py);
    }}
    return B;
  }
  function draw(c,B,color,w,h,sc){
    var dpr=Math.min(devicePixelRatio||1,2),x=c.getContext('2d');
    c.width=w*dpr;c.height=h*dpr;x.setTransform(dpr,0,0,dpr,0,0);x.fillStyle=color;
    for(var i=0;i<8;i++){
      var P=B[i];if(!P.length)continue;
      var land=i>3,kb=(i%4+.5)/4,r=(land?1.6:.55)*(1-kb*.55)*sc;
      x.globalAlpha=(land?.85:.22)*(1-kb*.7);x.beginPath();
      for(var j=0;j<P.length;j+=2){x.moveTo(P[j]+r,P[j+1]);x.arc(P[j],P[j+1],r,0,6.283)}
      x.fill();
    }
    x.globalAlpha=1;
  }
  function paint(){
    var w=c1.clientWidth,h=c1.clientHeight;if(!w||!h)return;
    var step=Math.max(6,Math.min(w,h)/70),B=build(w,h,step);
    draw(c1,B,'#ffd9a0',w,h,step/6);draw(c2,B,'#9fd0ff',w,h,step/6);
  }

  /* ───────── the visitor's own place, read on their device from the time zone ───────── */
  var loc=(function(){try{var tz=Intl.DateTimeFormat().resolvedOptions().timeZone||'';
    return{tz:tz||'unknown',city:(tz.split('/').pop()||'somewhere').replace(/_/g,' ')}}catch(e){return{tz:'unknown',city:'somewhere'}}})();

  var NOISE='0123456789abcdefghijklmnopqrstuvwxyz#%&*+~',HEX='0123456789abcdef';
  function rs(n,set){var s='';for(var i=0;i<n;i++)s+=set[Math.floor(Math.random()*set.length)];return s}
  function scr(e,final,dur,set){
    var g=gen,t0=performance.now();
    (function tick(t){
      if(g!==gen)return;
      var p=Math.min((t-t0)/dur,1),n=Math.floor(p*final.length);
      e.textContent=final.slice(0,n)+rs(final.length-n,set);
      if(p<1)requestAnimationFrame(tick);else e.textContent=final;
    })(t0);
  }
  function sha(str,cb){
    try{crypto.subtle.digest('SHA-256',new TextEncoder().encode(str)).then(function(b){
      cb([].map.call(new Uint8Array(b),function(x){return('0'+x.toString(16)).slice(-2)}).join(''))
    }).catch(function(){cb(rs(64,HEX))})}catch(e){cb(rs(64,HEX))}
  }
  function loop(t){if(t-lastL>60){lastL=t;if(mode==='real')cipher.textContent=rs(24,HEX)}loopRaf=requestAnimationFrame(loop)}
  function later(fn,ms){timers.push(setTimeout(fn,ms))}

  function secure(){
    pill.className='pill ice';intro.classList.add('secure','ready');
    $('shackle').setAttribute('d','M8 11V8a4 4 0 0 1 8 0v3');
    k.className='k';k.textContent='Secure connection';done=true;
  }
  function run(){
    sha(loc.tz,function(h){enc=h.slice(0,24)});
    scr(place,loc.city,650,NOISE);sub.textContent=loc.tz;
    mode='real';loopRaf=requestAnimationFrame(loop);
    later(function(){k.className='k w';k.textContent='Creating secure connection';pill.className='pill'},250);
    rp.style.transition='stroke-dashoffset 1.7s ease-in-out,stroke .5s';rp.style.strokeDashoffset='0';
    circles.forEach(function(c,i){later(function(){c.style.opacity=1},150+i*420)});
    later(function(){mode='enc';scr(place,'ily',800,NOISE);scr(sub,'Location sealed',800,NOISE);scr(cipher,enc||rs(24,HEX),800,HEX)},1400);
    later(function(){cancelAnimationFrame(loopRaf);secure()},2300);
  }
  function skip(){
    gen++;timers.forEach(clearTimeout);cancelAnimationFrame(loopRaf);
    rp.style.transition='none';rp.style.strokeDashoffset='0';circles.forEach(function(c){c.style.opacity=1});
    place.textContent='ily';sub.textContent='Location sealed';cipher.textContent=enc||rs(24,HEX);secure();
  }

  /* ───────── music ───────── */
  var song=$('song'),snd=$('snd'),fade=0;
  function fadeIn(){
    var v=0;song.volume=0;clearInterval(fade);
    fade=setInterval(function(){v=Math.min(.85,v+.05);try{song.volume=v}catch(e){}if(v>=.85)clearInterval(fade)},120);
  }
  snd.addEventListener('click',function(){
    song.muted=!song.muted;
    snd.setAttribute('aria-pressed',song.muted);snd.setAttribute('aria-label',song.muted?'Unmute music':'Mute music');
    if(!song.muted&&song.paused){try{song.play()}catch(e){}}
  });

  function go(){
    if(entered)return;entered=true;
    try{var pr=song.play();if(pr&&pr.catch)pr.catch(function(){});fadeIn()}catch(e){}
    measureLamp();
    intro.classList.add('out');main.classList.add('on');main.removeAttribute('aria-hidden');
    setTimeout(function(){intro.style.display='none';var b=document.querySelector('.btn');if(b&&viaKey)b.focus({preventScroll:true})},620);
  }
  function act(){done?go():skip()}
  intro.addEventListener('click',act);
  intro.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();viaKey=true;act()}});

  /* ───────── who's around (Discord's public invite counts; hidden if unavailable) ───────── */
  (function(){
    if(!window.fetch)return;
    var ac=window.AbortController?new AbortController():null,to=setTimeout(function(){ac&&ac.abort()},5000);
    fetch('https://discord.com/api/v9/invites/x2KWxr76WK?with_counts=true',ac?{signal:ac.signal}:{})
      .then(function(r){return r.ok?r.json():Promise.reject()})
      .then(function(j){
        var on=j.approximate_presence_count,all=j.approximate_member_count;
        if(!on&&!all)return;
        $('presenceText').textContent=(on?on.toLocaleString()+' by the lamp now':'')+(on&&all?' · ':'')+(all?all.toLocaleString()+' members':'');
        $('presence').hidden=false;
      }).catch(function(){}).then(function(){clearTimeout(to)});
  })();

  function start(){if(started)return;started=true;world();paint();run();if(reduce)frame(0);else requestAnimationFrame(frame)}
  intro.focus({preventScroll:true});
  if(document.fonts&&document.fonts.ready){document.fonts.ready.then(start);setTimeout(start,700)}else start();
})();
