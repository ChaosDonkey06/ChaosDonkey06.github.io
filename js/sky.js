/* Idle sky: after a few seconds without input the page turns into a night sky; any input brings it back. */
(function(){
  var cv=document.getElementById("night"), ctx=cv.getContext("2d"), root=document.documentElement;
  var reduce=window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var IDLE=8000, timer=0, fadeT=0, idle=false, raf=0, W=0, H=0, stars=[], shoot=[], next=2000;
  function build(){
    var d=window.devicePixelRatio||1;
    W=window.innerWidth;H=window.innerHeight;cv.width=W*d;cv.height=H*d;ctx.setTransform(d,0,0,d,0,0);
    var n=Math.round(W*H/3200), s=11;
    function rnd(){s=(s*16807)%2147483647;return s/2147483647}
    stars=[];
    for(var i=0;i<n;i++)stars.push({x:rnd()*W,y:rnd()*H,r:0.4+Math.pow(rnd(),4)*2.0,p:rnd()*6.28,k:0.5+rnd()*1.8});
    paint(0);
  }
  function paint(t){
    ctx.clearRect(0,0,W,H);ctx.fillStyle="#fff";
    stars.forEach(function(s){ctx.globalAlpha=reduce?0.85:0.35+0.65*(0.5+0.5*Math.sin(t/1000*s.k+s.p));ctx.beginPath();ctx.arc(s.x,s.y,s.r,0,6.2832);ctx.fill()});
    ctx.globalAlpha=1;
    if(reduce)return;
    if(t>next){shoot.push({x:Math.random()*W*0.6,y:Math.random()*H*0.4,vx:8+Math.random()*4,vy:3+Math.random()*2.5,life:1});next=t+3500+Math.random()*4000}
    shoot=shoot.filter(function(m){return m.life>0});
    shoot.forEach(function(m){m.x+=m.vx;m.y+=m.vy;m.life-=0.012;var g=ctx.createLinearGradient(m.x,m.y,m.x-m.vx*9,m.y-m.vy*9);g.addColorStop(0,"rgba(255,255,255,"+m.life+")");g.addColorStop(1,"rgba(255,255,255,0)");ctx.strokeStyle=g;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(m.x,m.y);ctx.lineTo(m.x-m.vx*9,m.y-m.vy*9);ctx.stroke()});
  }
  function loop(t){paint(t);raf=idle?requestAnimationFrame(loop):0}
  function fade(){if(reduce)return;root.classList.add("fade");clearTimeout(fadeT);fadeT=setTimeout(function(){root.classList.remove("fade")},1500)}
  function goIdle(){if(root.classList.contains("cover-on"))return;idle=true;fade();root.classList.add("idle");if(!raf&&!reduce)raf=requestAnimationFrame(loop)}
  function wake(){
    if(idle){idle=false;fade();root.classList.remove("idle")}
    clearTimeout(timer);timer=setTimeout(goIdle,IDLE);
  }
  ["mousemove","mousedown","keydown","wheel","touchstart","pointerdown","scroll"].forEach(function(e){window.addEventListener(e,wake,{passive:true})});
  window.addEventListener("resize",build);
  build();wake();
})();
