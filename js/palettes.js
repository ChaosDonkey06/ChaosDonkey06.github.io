/* Palette from a picture: the image is shrunk to about 20,000 pixels, the colours are clustered with k-means in CIELAB
   (so "close" means close to the eye) or, if chosen, in plain RGB, and the cluster centres come back as hex codes, largest share first. */
(function(){
  var file=document.getElementById("ip-file"),drop=document.getElementById("ip-drop"),kIn=document.getElementById("ip-k"),kOut=document.getElementById("ip-kv"),
      out=document.getElementById("ip-out"),img=document.getElementById("ip-img"),strip=document.getElementById("ip-strip"),bar=document.getElementById("ip-bar"),
      copy=document.getElementById("ip-copy"),sortB=document.getElementById("ip-sort"),live=document.getElementById("palstatus"),kind=document.getElementById("ip-kind");
  var lab=null,res=[],url="",space="lab",geo=null,lastAs=null,lastCent=null,clust=document.getElementById("ip-clust");
  function lin(c){c/=255;return c<=.04045?c/12.92:Math.pow((c+.055)/1.055,2.4)}
  function f(t){return t>.008856?Math.cbrt(t):7.787*t+16/116}
  function toLab(r,g,b){r=lin(r);g=lin(g);b=lin(b);
    var x=f((r*.4124+g*.3576+b*.1805)/.95047),y=f(r*.2126+g*.7152+b*.0722),z=f((r*.0193+g*.1192+b*.9505)/1.08883);
    return [116*y-16,500*(x-y),200*(y-z)]}
  function hex(r,g,b){return "#"+[r,g,b].map(function(v){v=Math.max(0,Math.min(255,Math.round(v)));return (v<16?"0":"")+v.toString(16)}).join("").toUpperCase()}
  function read(im){
    var sc=Math.min(1,Math.sqrt(20000/(im.naturalWidth*im.naturalHeight))),w=Math.max(1,Math.round(im.naturalWidth*sc)),h=Math.max(1,Math.round(im.naturalHeight*sc));
    var c=document.createElement("canvas");c.width=w;c.height=h;var x=c.getContext("2d",{willReadFrequently:true});x.drawImage(im,0,0,w,h);
    var d=x.getImageData(0,0,w,h).data,n=0,L=new Float32Array(w*h*3),R=new Uint8Array(w*h*3),G=new Float32Array(w*h*3);
    var okA=new Uint8Array(w*h);for(var i=0;i<d.length;i+=4){okA[i>>2]=d[i+3]>=128?1:0;if(d[i+3]<128)continue;var l=toLab(d[i],d[i+1],d[i+2]);L[n*3]=l[0];L[n*3+1]=l[1];L[n*3+2]=l[2];R[n*3]=d[i];R[n*3+1]=d[i+1];R[n*3+2]=d[i+2];G[n*3]=d[i];G[n*3+1]=d[i+1];G[n*3+2]=d[i+2];n++}
    lab={L:L,G:G,R:R,n:n};geo={W:w,H:h,ok:okA}}
  function kmeans(k){
    var L=space==="rgb"?lab.G:lab.L,R=lab.R,n=lab.n,C=new Float64Array(k*3),as=new Int32Array(n),i,j,s=12345;  /* clustering coordinates: CIELAB or plain RGB */
    function rnd(){s=(s*16807)%2147483647;return s/2147483647}
    /* k-means++ seeding, seeded so the same picture gives the same palette */
    var d2=new Float64Array(n).fill(Infinity),p=Math.floor(rnd()*n);
    for(j=0;j<k;j++){C[j*3]=L[p*3];C[j*3+1]=L[p*3+1];C[j*3+2]=L[p*3+2];var tot=0;
      for(i=0;i<n;i++){var a=L[i*3]-C[j*3],b=L[i*3+1]-C[j*3+1],c=L[i*3+2]-C[j*3+2],dd=a*a+b*b+c*c;if(dd<d2[i])d2[i]=dd;tot+=d2[i]}
      var r=rnd()*tot;for(p=0;p<n-1;p++){r-=d2[p];if(r<=0)break}}
    for(var it=0;it<16;it++){
      var S=new Float64Array(k*3),cnt=new Float64Array(k),moved=0;
      for(i=0;i<n;i++){var best=0,bd=Infinity;for(j=0;j<k;j++){var a2=L[i*3]-C[j*3],b2=L[i*3+1]-C[j*3+1],c2=L[i*3+2]-C[j*3+2],e=a2*a2+b2*b2+c2*c2;if(e<bd){bd=e;best=j}}
        if(as[i]!==best){as[i]=best;moved++}S[best*3]+=L[i*3];S[best*3+1]+=L[i*3+1];S[best*3+2]+=L[i*3+2];cnt[best]++}
      for(j=0;j<k;j++)if(cnt[j]){C[j*3]=S[j*3]/cnt[j];C[j*3+1]=S[j*3+1]/cnt[j];C[j*3+2]=S[j*3+2]/cnt[j]}
      if(!moved)break}
    /* report each cluster as the average of its pixels in RGB, with its share of the picture */
    var acc=new Float64Array(k*4),out=[],cent=[];
    for(i=0;i<n;i++){j=as[i];acc[j*4]+=R[i*3];acc[j*4+1]+=R[i*3+1];acc[j*4+2]+=R[i*3+2];acc[j*4+3]++}
    for(j=0;j<k;j++)if(acc[j*4+3]){var rr=acc[j*4]/acc[j*4+3],gg=acc[j*4+1]/acc[j*4+3],bb=acc[j*4+2]/acc[j*4+3];out.push({hex:hex(rr,gg,bb),share:acc[j*4+3]/n,L:toLab(rr,gg,bb)[0]});cent[j]=[rr,gg,bb]}
    lastAs=as;lastCent=cent;return out}
  function drawClustered(){
    if(!geo||!lastAs||!clust)return;
    var W=geo.W,H=geo.H;clust.width=W;clust.height=H;
    var ctx=clust.getContext("2d"),id=ctx.createImageData(W,H),D=id.data,ci=0;
    for(var p=0;p<W*H;p++){var q=p*4;
      if(geo.ok[p]){var c=lastCent[lastAs[ci++]];D[q]=c[0];D[q+1]=c[1];D[q+2]=c[2];D[q+3]=255}else{D[q+3]=0}}
    ctx.putImageData(id,0,0);clust.hidden=false}
  function render(){
    var k=+kIn.value;kOut.value=k;if(!lab||!lab.n)return;
    res=kmeans(k);drawClustered();var lightSort=sortB.getAttribute("aria-pressed")==="true";
    res.sort(lightSort?function(a,b){return b.L-a.L}:function(a,b){return b.share-a.share});
    strip.style.setProperty("--n",res.length);
    strip.innerHTML=res.map(function(c){return '<button type="button" class="sw" data-ipcopy="'+c.hex+'" title="Copy '+c.hex+'"><span class="chip" style="background:'+c.hex+'"></span><span class="hex">'+c.hex+'</span><span class="nm">'+Math.round(c.share*100)+'%</span></button>'}).join("");
    bar.innerHTML=res.map(function(c){return '<span style="background:'+c.hex+';width:'+(c.share*100).toFixed(2)+'%"></span>'}).join("");
    kind.textContent="extract · "+res.length+" colours";out.hidden=false;copy.hidden=false;
    live.textContent="Found "+res.length+" colours: "+res.map(function(c){return c.hex}).join(", ")}
  function load(fl){
    if(!fl||!/^image\//.test(fl.type)){live.textContent="That file is not a picture.";return}
    if(url)URL.revokeObjectURL(url);url=URL.createObjectURL(fl);
    var im=new Image();im.onload=function(){try{read(im);img.src=url;render()}catch(e){live.textContent="That picture could not be read."}};
    im.onerror=function(){live.textContent="That picture could not be read."};im.src=url}
  file.addEventListener("change",function(){load(file.files[0])});
  ["dragenter","dragover"].forEach(function(t){drop.addEventListener(t,function(e){e.preventDefault();drop.classList.add("over")})});
  ["dragleave","drop"].forEach(function(t){drop.addEventListener(t,function(){drop.classList.remove("over")})});
  drop.addEventListener("drop",function(e){e.preventDefault();if(e.dataTransfer&&e.dataTransfer.files[0])load(e.dataTransfer.files[0])});
  kIn.addEventListener("input",render);
  var mIn=document.getElementById("ip-mask"),mOut=document.getElementById("ip-mv");
  mIn.addEventListener("input",function(){mOut.value=mIn.value+"%";if(clust)clust.style.opacity=mIn.value/100});
  [].forEach.call(document.querySelectorAll(".ip-space .pill"),function(b){b.addEventListener("click",function(){
    space=b.getAttribute("data-space");[].forEach.call(document.querySelectorAll(".ip-space .pill"),function(o){o.setAttribute("aria-pressed",o===b?"true":"false")});render()})});
  sortB.addEventListener("click",function(){sortB.setAttribute("aria-pressed",sortB.getAttribute("aria-pressed")==="true"?"false":"true");sortB.textContent=sortB.getAttribute("aria-pressed")==="true"?"sort by share":"sort by lightness";render()});
  function flash(el,msg){if(!el)return;var o=el.textContent;el.textContent=msg;el.classList.add("ok");setTimeout(function(){el.textContent=o;el.classList.remove("ok")},1200)}
  function copyText(t,el){function fail(){flash(el,"blocked");live.textContent="Copying is blocked here. The code is "+t}
    try{navigator.clipboard.writeText(t).then(function(){flash(el,"copied ✓");live.textContent="Copied "+t},fail)}catch(e){fail()}}
  document.getElementById("imgpal").addEventListener("click",function(e){
    var b=e.target.closest("button");if(!b)return;
    if(b.hasAttribute("data-ipcopy")){copyText(b.getAttribute("data-ipcopy"),b.querySelector(".hex"));return}
    if(b.hasAttribute("data-ipfmt")){var f=b.getAttribute("data-ipfmt"),cs=res.map(function(c){return c.hex}),q=cs.map(function(c){return '"'+c+'"'}).join(", ");
      copyText(f==="py"?"["+q+"]":f==="r"?"c("+q+")":cs.join(", "),b)}});
})();
