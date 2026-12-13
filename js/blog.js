/* Blog: the <article class="post"> elements are the source. The feed, topics, reading times, figures and older/newer links are built from them. */
(function(){
  var MONTHS=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  function esc(s){return String(s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c]})}
  function fmt(iso){var p=iso.split("-");return (+p[2])+" "+MONTHS[+p[1]-1]+" "+p[0]}
  function f1(n){return n.toFixed(1)}
  function pts(a){return a.map(function(q){return f1(q[0])+","+f1(q[1])}).join(" ")}
  function rng(seed){var s=seed;return function(){s=s*16807%2147483647;return (s-1)/2147483646}}

  /* small drawings that stand in for each post's picture */
  var FIG={
    seasonal:function(w,h,lab){
      var r=rng(42),p=16,y0=h-20,top=lab?46:18,ph=y0-top,n=36,bw=(w-2*p)/n,amp=[0.75,1,0.6],o="",line=[];
      for(var i=0;i<n;i++){
        var rain=Math.min(1,Math.max(0.06,0.5+0.42*Math.sin(2*Math.PI*(i-2)/12)+0.2*(r()-0.5))),bh=rain*ph*0.5;
        o+='<rect class="f-bar" x="'+f1(p+i*bw+1.5)+'" y="'+f1(y0-bh)+'" width="'+f1(Math.max(1,bw-3))+'" height="'+f1(bh)+'"/>';
        var c=0.06+0.86*Math.pow(Math.max(0,Math.sin(2*Math.PI*(i-5)/12)),1.8)*amp[Math.floor(i/12)]+0.05*r();
        line.push([p+i*bw+bw/2,y0-c*ph]);
      }
      o+='<line class="f-ax" x1="'+p+'" y1="'+y0+'" x2="'+(w-p)+'" y2="'+y0+'"/><polyline class="f-ln" points="'+pts(line)+'"/>';
      return [o,"cases ~ rain(t−2) + temp(t)"];
    },
    births:function(w,h,lab){
      var x0=18,x1=w-18,y0=h-20,top=lab?46:18,ph=y0-top,v=[655,665,677,659,669,661,648,657,649,643,629,617,574,516,454,442],o="",a=[],e=[];
      var X=function(i){return x0+i/15*(x1-x0)},Y=function(b){return y0-(b-400)/300*ph};
      o+='<line class="f-ax" x1="'+x0+'" y1="'+y0+'" x2="'+x1+'" y2="'+y0+'"/>';
      v.forEach(function(b,i){a.push([X(i),Y(b)])});
      [643,661,671,671,670,667,663].forEach(function(b,i){e.push([X(i+9),Y(b)])});
      o+='<polyline class="f-dash" fill="none" points="'+pts(e)+'"/><polyline class="f-ln" points="'+pts(a)+'"/><circle class="f-dot" cx="'+f1(X(15))+'" cy="'+f1(Y(442))+'" r="5"/>';
      return [o,"births, 2010–2025"];
    },
    decay:function(w,h,lab){
      var x0=18,x1=w-18,y0=h-20,top=lab?46:18,ph=y0-top,thr=f1(y0-0.3*ph),o="";
      o+='<line class="f-ax" x1="'+x0+'" y1="'+y0+'" x2="'+x1+'" y2="'+y0+'"/><line class="f-ax" x1="'+x0+'" y1="'+top+'" x2="'+x0+'" y2="'+y0+'"/>';
      o+='<line class="f-dash" x1="'+x0+'" y1="'+thr+'" x2="'+x1+'" y2="'+thr+'"/>';
      [0.7,1.2,2,3.4].forEach(function(k,j){
        var a=[];for(var i=0;i<=48;i++){var t=i/48;a.push([x0+t*(x1-x0),y0-Math.exp(-k*t*2.2)*ph])}
        o+='<polyline class="'+(j===1?"f-ln":"f-ln2")+'" points="'+pts(a)+'"/>';
      });
      return [o,"protection(t) = e^(−wt)"];
    },
    terminal:function(w,h){
      var lines=[["$ python fit.py --boring",0],["subset: 2 of 52 weeks",1],["200 iterations",1],["done in 4.1 s ✓",1],["$ python fit.py",0],["estimated: 9 h 12 min",1]];
      var fs=Math.floor(Math.min(h/10.5,w/(26*0.62))),lh=fs*1.45,y=Math.round(fs*1.8),o='<rect class="f-term" x="0" y="0" width="'+w+'" height="'+h+'"/>';
      lines.forEach(function(l,i){o+='<text class="f-termtx'+(l[1]?" dim":"")+'" x="'+f1(fs*(l[1]?2.2:1))+'" y="'+f1(y+i*lh)+'" font-size="'+fs+'">'+esc(l[0])+'</text>'});
      return [o,""];
    },
    slides:function(w,h,lab){
      var bx=w*0.07,by=lab?54:h*0.16,sw=Math.min(w*0.42,(h-by-h*0.225)/0.5625),sh=sw*0.5625,o="",fs=Math.round(Math.min(h*0.17,w*0.075));
      for(var i=3;i>=0;i--)o+='<rect class="f-slide" x="'+f1(bx+i*w*0.035)+'" y="'+f1(by+i*h*0.055)+'" width="'+f1(sw)+'" height="'+f1(sh)+'" rx="4"/>';
      o+='<rect class="f-bar" x="'+f1(bx+sw*0.08)+'" y="'+f1(by+sh*0.14)+'" width="'+f1(sw*0.6)+'" height="'+f1(sh*0.11)+'" rx="2"/>';
      for(var j=0;j<3;j++)o+='<rect class="f-bar soft" x="'+f1(bx+sw*0.08)+'" y="'+f1(by+sh*(0.4+j*0.16))+'" width="'+f1(sw*(0.74-j*0.14))+'" height="'+f1(sh*0.06)+'" rx="2"/>';
      o+='<text class="f-big" x="'+f1(w*0.93)+'" y="'+f1(by+sh*0.75)+'" text-anchor="end" font-size="'+fs+'">40→22</text>';
      return [o,"slides, before → after"];
    },
    contour:function(w,h,lab){
      var cx=w*0.58,cy=lab?h*0.6:h*0.52,kx=lab?0.062:0.075,ky=lab?0.062:0.07,o="",rot=' transform="rotate(-24 '+f1(cx)+' '+f1(cy)+')"';
      for(var k=5;k>=1;k--)o+='<ellipse class="'+(k===1?"f-ln":"f-ln2")+'" cx="'+f1(cx)+'" cy="'+f1(cy)+'" rx="'+f1(k*w*kx)+'" ry="'+f1(k*h*ky)+'"'+rot+'/>';
      var sx=w*0.14,sy=h*0.84,d=Math.max(5,w*0.012);
      o+='<path class="f-dash" fill="none" d="M'+f1(sx)+' '+f1(sy)+' Q'+f1(w*0.3)+' '+f1(h*0.42)+' '+f1(cx-7)+' '+f1(cy+3)+'"/>';
      o+='<path class="f-ln2" d="M'+f1(sx-d)+' '+f1(sy-d)+' L'+f1(sx+d)+' '+f1(sy+d)+' M'+f1(sx+d)+' '+f1(sy-d)+' L'+f1(sx-d)+' '+f1(sy+d)+'"/>';
      o+='<circle class="f-dot" cx="'+f1(cx)+'" cy="'+f1(cy)+'" r="'+f1(Math.max(4,w*0.008))+'"/>';
      return [o,"log L(β, γ)"];
    },
    checklist:function(w,h,lab){
      var p=w*0.1,top=lab?56:h*0.15,rows=5,gap=(h-top-h*0.08)/rows,s=Math.min(gap*0.56,24),o="",done=[1,1,0,1,0],wid=[0.5,0.38,0.56,0.32,0.46];
      for(var i=0;i<rows;i++){
        var y=top+i*gap;
        o+='<rect class="f-box" x="'+f1(p)+'" y="'+f1(y)+'" width="'+f1(s)+'" height="'+f1(s)+'" rx="3"/>';
        if(done[i])o+='<polyline class="f-ln" points="'+pts([[p+s*0.2,y+s*0.55],[p+s*0.42,y+s*0.78],[p+s*0.82,y+s*0.24]])+'"/>';
        o+='<rect class="f-bar'+(done[i]?" soft":"")+'" x="'+f1(p+s+14)+'" y="'+f1(y+s*0.3)+'" width="'+f1(w*wid[i])+'" height="'+f1(s*0.4)+'" rx="2"/>';
      }
      return [o,"todo.txt"];
    }
  };
  function svg(kind,w,h,lab){
    var f=FIG[kind];if(!f)return "";
    var r=f(w,h,lab);
    return '<svg viewBox="0 0 '+w+' '+h+'" aria-hidden="true" focusable="false">'+r[0]+(lab&&r[1]?'<text class="f-tx" x="16" y="28">'+esc(r[1])+'</text>':"")+'</svg>';
  }

  var posts=[].slice.call(document.querySelectorAll("article.post")).map(function(a){
    var words=(a.querySelector(".body").textContent.match(/\S+/g)||[]).length,mins=Math.max(1,Math.ceil(words/200)),rt=a.querySelector(".rt");
    if(rt)rt.textContent=" · "+mins+" min read";
    return {id:a.id,el:a,date:a.getAttribute("data-date"),fig:a.getAttribute("data-fig"),tags:(a.getAttribute("data-tags")||"").split(/\s+/).filter(Boolean),title:a.querySelector("h1").textContent,dek:a.querySelector(".dek").textContent,mins:mins};
  }).sort(function(x,y){return x.date<y.date?1:x.date>y.date?-1:0});

  var active="",jump=false,current=null,feed=document.getElementById("feed"),filterEl=document.getElementById("filter"),topics=document.getElementById("topics"),blogEl=document.getElementById("blog");
  function tagBtns(tags,toggle){return tags.map(function(t){return '<button type="button" class="tag" data-tag="'+esc(t)+'"'+(toggle?' aria-pressed="'+(t===active)+'"':"")+'>#'+esc(t)+'</button>'}).join("")}
  function renderFeed(){
    var list=posts.filter(function(p){return !active||p.tags.indexOf(active)>=0}),html="",year="";
    list.forEach(function(p,i){
      var lead=!active&&i===0,y=p.date.slice(0,4);
      if(!lead&&y!==year)html+='<p class="year">'+y+'</p>';
      year=y;
      html+='<article class="card'+(lead?" lead":"")+'"><a class="card-a" href="#'+p.id+'"><div class="thumb">'+svg(p.fig,lead?640:320,220,lead)+'</div><div><p class="meta"><time datetime="'+p.date+'">'+fmt(p.date)+'</time> · '+p.mins+' min read</p><h3>'+esc(p.title)+'</h3><p class="ex">'+esc(p.dek)+'</p>'+(lead?'<span class="more">Read the post →</span>':"")+'</div></a><div class="tags">'+tagBtns(p.tags,true)+'</div></article>';
    });
    feed.innerHTML=html;
    filterEl.hidden=!active;
    filterEl.innerHTML=active?'Showing #'+esc(active)+' · <button type="button" data-clear="1">show all</button>':"";
  }
  function renderTopics(){
    var counts={};
    posts.forEach(function(p){p.tags.forEach(function(t){counts[t]=(counts[t]||0)+1})});
    topics.innerHTML=Object.keys(counts).sort(function(a,b){return counts[b]-counts[a]||(a<b?-1:1)}).map(function(t){return '<button type="button" class="tag" data-tag="'+esc(t)+'" aria-pressed="'+(t===active)+'">#'+esc(t)+'<span class="n">'+counts[t]+'</span></button>'}).join("");
  }
  posts.forEach(function(p,i){
    var foot=p.el.querySelector(".post-foot"),newer=posts[i-1],older=posts[i+1],nav="";
    foot.querySelector(".tags").innerHTML=tagBtns(p.tags,false);
    if(older)nav+='<a href="#'+older.id+'"><small>← older</small>'+esc(older.title)+'</a>';
    if(newer)nav+='<a class="nx" href="#'+newer.id+'"><small>newer →</small>'+esc(newer.title)+'</a>';
    foot.querySelector(".pn").innerHTML=nav;
  });
  [].forEach.call(document.querySelectorAll(".figbox[data-fig]"),function(b){b.innerHTML=svg(b.getAttribute("data-fig"),640,280,true)});
  /* palettes page: the swatches, previews and copy buttons are built from this list */
  var PAL=[
    {name:"Okabe–Ito",kind:"categorical",preview:"lines",note:"Eight colors that stay distinct for the most common kinds of color blindness, from Okabe and Ito (2008). My default for lines and groups.",colors:["#E69F00","#56B4E9","#009E73","#F0E442","#0072B2","#D55E00","#CC79A7","#000000"],names:["orange","sky blue","bluish green","yellow","blue","vermillion","reddish purple","black"]},
    {name:"Rainfall",kind:"sequential",preview:"heat",note:"Light to dark blue for amounts that only go up: rainfall, incidence, counts.",colors:["#EEF4FB","#D2E3F3","#A9CBE8","#77ACD9","#4A8BC4","#2A6AA8","#174A80"]},
    {name:"Anomaly",kind:"diverging",preview:"bars",note:"Blue below normal, red above and a quiet grey in the middle. For temperature anomalies and ENSO indices.",colors:["#1F4E8C","#4A7FB5","#8FB3D9","#C9DBEE","#EFEEEA","#F6D2C4","#EA9C86","#D4644B","#A8321E"]},
    {name:"This site",kind:"interface",preview:"ui",note:"The colors this page is built from, in light mode.",colors:["#FFFFFF","#FFFFFF","#1B1B1B","#62666D","#D8D8D3","#1F4F8F","#E1E8F2"],names:["paper","card","ink","muted","line","accent","tint"]},
    {name:"Night sky",kind:"accent",preview:"words",note:"A night-sky palette.",colors:["#050506","#FFFFFF","#FF5D73","#FFD23F","#7BE0A0","#6EC5FF","#C58BFF","#FF9F43"],names:["sky","white","pink","yellow","mint","blue","violet","orange"]},
    {name:"Attractors",kind:"accent",preview:"icons",icons:["blog","papers","talks","palettes","about"],bg:"#ffffff",ink:"#1b1b1b",note:"The colors of the menu icons, borrowed from plots of four chaotic attractors: Rössler, Thomas, Rucklidge and Halvorsen.",colors:["#D44C55","#387CBA","#3F8B77","#C1892E"],names:["blog","papers","talks","palettes"]},
    {name:"Neon edges",kind:"accent",preview:"icons",note:"The fluorescent colors of the small icons in the Now list.",colors:["#CCFF00","#00FFC6","#FF3B5C","#7DF9FF"],names:["chart","books","coffee","cap"]}
  ];
  function pbox(o,bg){return '<svg viewBox="0 0 640 120" aria-hidden="true" focusable="false">'+(bg?'<rect width="640" height="120" fill="'+bg+'"/>':"")+o+'</svg>'}
  var PREV={
    lines:function(cs){
      var o="";
      cs.forEach(function(c,i){
        var r=rng(11+i*7),y=120*(0.16+0.68*i/(cs.length-1)),a=[];
        for(var k=0;k<=24;k++){y=Math.max(10,Math.min(110,y+(r()-0.5)*16));a.push([12+k*616/24,y])}
        o+='<polyline points="'+pts(a)+'" fill="none" stroke="'+c+'" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/>';
      });
      return pbox(o,"#ffffff");
    },
    heat:function(cs){
      var o="",r=rng(5),cw=640/24,ch=30;
      for(var y=0;y<4;y++)for(var x=0;x<24;x++){
        var v=0.5+0.46*Math.sin(2*Math.PI*(x-3)/12)*(0.62+0.13*y)+0.14*(r()-0.5),k=Math.max(0,Math.min(cs.length-1,Math.floor(v*cs.length)));
        o+='<rect x="'+f1(x*cw+1)+'" y="'+f1(y*ch+1)+'" width="'+f1(cw-2)+'" height="'+f1(ch-2)+'" rx="2" fill="'+cs[k]+'"/>';
      }
      return pbox(o,"#ffffff");
    },
    bars:function(cs){
      var o="",r=rng(9),bw=640/48,m=(cs.length-1)/2;
      for(var i=0;i<48;i++){
        var a=Math.max(-1,Math.min(1,0.62*Math.sin(2*Math.PI*i/26)+0.25*Math.sin(2*Math.PI*i/9+1)+0.2*(r()-0.5))),bh=Math.max(1,Math.abs(a)*52);
        o+='<rect x="'+f1(i*bw+1)+'" y="'+f1(a>0?60-bh:60)+'" width="'+f1(bw-2)+'" height="'+f1(bh)+'" fill="'+cs[Math.round(m+a*m)]+'"/>';
      }
      return pbox(o+'<line x1="0" y1="60" x2="640" y2="60" stroke="#8a8f96" stroke-width="1"/>',"#ffffff");
    },
    ui:function(cs){
      return pbox('<rect x="18" y="16" width="380" height="88" rx="8" fill="'+cs[1]+'" stroke="'+cs[4]+'"/><rect x="36" y="32" width="210" height="13" rx="3" fill="'+cs[2]+'"/><rect x="36" y="56" width="320" height="7" rx="3" fill="'+cs[3]+'"/><rect x="36" y="70" width="270" height="7" rx="3" fill="'+cs[3]+'"/><rect x="36" y="86" width="92" height="7" rx="3" fill="'+cs[5]+'"/><rect x="424" y="28" width="104" height="34" rx="17" fill="'+cs[6]+'" stroke="'+cs[5]+'"/><circle cx="584" cy="45" r="18" fill="'+cs[2]+'"/><line x1="424" y1="88" x2="620" y2="88" stroke="'+cs[4]+'" stroke-width="2"/>',cs[0]);
    },
    icons:function(cs,p){
      var ids=p.icons||p.names,n=ids.length,step=Math.min(90,540/Math.max(n-1,1)),x0=(640-((n-1)*step+60))/2,o="";
      ids.forEach(function(id,i){o+='<use href="#i-'+id+'" x="'+f1(x0+i*step)+'" y="30" width="60" height="60"/>'});
      var vars=p.icons?p.names.map(function(nm,i){return "--c-"+nm+":"+cs[i]}).join(";"):"";
      return pbox('<g color="'+(p.ink||"#fff")+'" style="--sw:.8px;'+vars+'">'+o+'</g>',p.bg||"#0a0b0f");
    },
    words:function(cs){
      var o="",r=rng(3),ws=["FIT THE MODEL","PLOT IT FIRST","RERUN IT","SAVE THE SEED","DRINK WATER","STOP TUNING","WRITE IT DOWN"];
      for(var i=0;i<46;i++)o+='<circle cx="'+f1(r()*640)+'" cy="'+f1(r()*120)+'" r="'+f1(0.5+r()*1.3)+'" fill="#ffffff" opacity=".75"/>';
      cs.slice(1).forEach(function(c,i){o+='<text x="'+(20+(i%2)*320)+'" y="'+(30+Math.floor(i/2)*26)+'" fill="'+c+'" font-family="IBM Plex Sans, system-ui, sans-serif" font-weight="600" font-size="21" letter-spacing="-.6">'+ws[i]+'</text>'});
      return pbox(o,cs[0]);
    }
  };
  var palHost=document.getElementById("pals"),palLive=document.getElementById("palstatus");
  palHost.innerHTML=PAL.map(function(p,i){
    var sw=p.colors.map(function(c,j){var nm=p.names?p.names[j]:"";return '<button type="button" class="sw" data-copy="'+c+'" aria-label="Copy '+c+(nm?", "+esc(nm):"")+'"><span class="chip" style="background:'+c+'"></span><span class="hex">'+c+'</span>'+(nm?'<span class="nm">'+esc(nm)+'</span>':"")+'</button>'}).join("");
    return '<article class="pal"><div class="pal-top"><h2>'+esc(p.name)+' <span class="kind">'+esc(p.kind)+' · '+p.colors.length+' colors</span></h2><div class="copyrow"><button type="button" class="pill" data-pal="'+i+'" data-fmt="hex">copy all</button><button type="button" class="pill" data-pal="'+i+'" data-fmt="py">Python</button><button type="button" class="pill" data-pal="'+i+'" data-fmt="r">R</button></div></div><p class="pal-note">'+esc(p.note)+'</p><div class="strip" style="--n:'+p.colors.length+'">'+sw+'</div><div class="preview">'+PREV[p.preview](p.colors,p)+'</div></article>';
  }).join("");
  function flash(el,msg){
    if(!el.hasAttribute("data-orig"))el.setAttribute("data-orig",el.textContent);
    el.textContent=msg;el.classList.add("ok");
    clearTimeout(el._t);el._t=setTimeout(function(){el.textContent=el.getAttribute("data-orig");el.classList.remove("ok")},1400);
  }
  function copyText(text,el){
    function fail(){flash(el,"blocked");palLive.textContent="Copying is blocked here. The code is "+text}
    try{navigator.clipboard.writeText(text).then(function(){flash(el,"copied ✓");palLive.textContent="Copied "+text},fail)}catch(e){fail()}
  }
  palHost.addEventListener("click",function(e){
    var b=e.target.closest("button");if(!b)return;
    if(b.hasAttribute("data-copy")){copyText(b.getAttribute("data-copy"),b.querySelector(".hex"));return}
    if(b.hasAttribute("data-fmt")){
      var cs=PAL[+b.getAttribute("data-pal")].colors,f=b.getAttribute("data-fmt"),q=cs.map(function(c){return '"'+c+'"'}).join(", ");
      copyText(f==="py"?"["+q+"]":f==="r"?"c("+q+")":cs.join(", "),b);
    }
  });

  function toFeed(){var fh=document.querySelector(".feedhead"),t=fh.getBoundingClientRect().top;if(t<0||t>window.innerHeight*0.6)fh.scrollIntoView()}
  document.addEventListener("click",function(e){
    var b=e.target.closest&&e.target.closest("button[data-tag],button[data-clear]");
    if(!b)return;
    var t=b.getAttribute("data-tag")||"",inTopics=!!b.closest("#topics");
    active=b.hasAttribute("data-clear")?"":(b.getAttribute("aria-pressed")==="true"?"":t);
    renderFeed();renderTopics();
    if(inTopics){var nb=topics.querySelector('[data-tag="'+t+'"]');if(nb)nb.focus({preventScroll:true})}
    if(current===blogEl)toFeed();else{jump=true;location.hash="#blog"}
  });

  /* pages: one view at a time, chosen by the address (#papers, #post-...); old addresses still land somewhere sensible */
  var views=[].slice.call(document.querySelectorAll(".view")),navLinks=[].slice.call(document.querySelectorAll(".emonav a"));
  var alias={"":"cover",hello:"about",posts:"blog",now:"about",elsewhere:"about"};
  function route(){
    var h=location.hash.slice(1);
    if(Object.prototype.hasOwnProperty.call(alias,h))h=alias[h];
    document.documentElement.classList.toggle("cover-on",h==="cover");
    if(h==="cover"){current=null;window.dispatchEvent(new Event("coveron"));return}
    var el=document.getElementById(h);
    if(!el||!el.classList.contains("view")){h="blog";el=blogEl}
    if(el!==current){
      current=el;
      views.forEach(function(v){v.classList.toggle("on",v===el)});
      var key=h.indexOf("post-")===0?"blog":h;
      navLinks.forEach(function(a){if(a.getAttribute("href")==="#"+key)a.setAttribute("aria-current","page");else a.removeAttribute("aria-current")});
      window.scrollTo(0,0);
      window.dispatchEvent(new Event("resize"));
    }
    if(jump&&el===blogEl){jump=false;toFeed()}
  }
  renderFeed();renderTopics();
  window.addEventListener("hashchange",route);
  route();
})();
