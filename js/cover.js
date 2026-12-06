/* Cover background: a starling murmuration simulated with the Flock2 model of R. Hoetzlein (2024),
   "Flock2: A model for orientation-based social flocking", Journal of Theoretical Biology
   (github.com/ramakarl/flock2, MIT licence), re-implemented here in plain JavaScript.
   Each bird looks for its 7 nearest neighbours within 10 m and a 240 degree field of view and turns what it sees
   into a wish to yaw and pitch: avoid the nearest bird, align with the neighbours, drift toward them, and turn back
   toward a slowly roaming roost when it has few neighbours (the edge of the flock). A small fixed-wing flight model
   (lift, drag, thrust, gravity, banking, directional stability) then flies it there. Constants are the paper's defaults.
   The air is a periodic box the size of the screen (and 60 m deep): a bird leaving one edge comes back on the
   opposite one, and neighbours are found across the edges (minimum-image convention). */
(function(){
  var root=document.documentElement,cov=document.getElementById("cover"),vid=cov.querySelector(".cover-video"),cv=cov.querySelector(".cover-canvas"),ctx=cv.getContext("2d");
  var reduce=window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches;
  vid.addEventListener("playing",function(){cov.classList.add("has-video")});
  if(vid.getAttribute("src")){var pl=vid.play();if(pl&&pl.catch)pl.catch(function(){})}

  var DEG=180/Math.PI,RAD=Math.PI/180;
  var DT=.005,MASS=.08,POWER=.2173,VMIN=5,VMAX=18,PMIN=-20,PMAX=20,FOV2=Math.cos(120*RAD)*Math.cos(120*RAD),NB=7,
      BCNT=120,BAMT=.4,AVOID=.01,AVOIDCTR=3,ALIGN=.4,COH=.001,WING=.0224,LIFT=.5714,DRAG=.1731,SAFE=2,
      PDECAY=.95,PITCHMIN=-40,PITCHMAX=20,REACT=DT*1000/4000,STAB=.8,RHO=1.225,R2=100;
  var LX=150,LY=80,LZ=60,CX=0,CY=0,CZ=0;       /* box size (m) and the flock's centre */
  var N=0,PX,PY,PZ,VX,VY,VZ,FX,FY,FZ,UX,UY,UZ,SX,SY,SZ,TR,TP,TH,PW,QX,QY,QZ,WX,WY,WZ,RN,NJ,HN;
  /* periodic grid of cells at least 5 m wide for the neighbour search */
  var GX=0,GY=0,GZ=0,GT=0,CSX=5,CSY=5,CSZ=5,gstart,gfill,gidx,gcell,spx,spy,spz,spos;
  var sd=new Float64Array(NB),sj=new Int32Array(NB),tmp=[0,0,0];

  function wrap(a){a%=360;return a>180?a-360:a<-180?a+360:a}
  function cl1(v){return v>1?1:v<-1?-1:v}
  function mi(d,L){return d>L/2?d-L:d<-L/2?d+L:d}           /* minimum image */
  function md(v,L){v%=L;return v<0?v+L:v}
  function rot(vx,vy,vz,kx,ky,kz,a){ /* Rodrigues: rotate v about unit axis k by a radians, result in tmp */
    var c=Math.cos(a),s=Math.sin(a),d=(kx*vx+ky*vy+kz*vz)*(1-c);
    tmp[0]=vx*c+(ky*vz-kz*vy)*s+kx*d;tmp[1]=vy*c+(kz*vx-kx*vz)*s+ky*d;tmp[2]=vz*c+(kx*vy-ky*vx)*s+kz*d}

  function box(lx,ly){ /* (re)size the periodic box and its grid; birds keep their place modulo the new size */
    LX=lx;LY=ly;GX=Math.max(5,Math.floor(LX/5));GY=Math.max(5,Math.floor(LY/5));GZ=Math.max(5,Math.floor(LZ/5));
    CSX=LX/GX;CSY=LY/GY;CSZ=LZ/GZ;GT=GX*GY*GZ;gstart=new Int32Array(GT+1);gfill=new Int32Array(GT);
    for(var i=0;i<N;i++){PX[i]=md(PX[i],LX);PY[i]=md(PY[i],LY);PZ[i]=md(PZ[i],LZ)}
  }
  function reset(n){
    var F=function(){return new Float64Array(n)};
    PX=F();PY=F();PZ=F();VX=F();VY=F();VZ=F();FX=F();FY=F();FZ=F();UX=F();UY=F();UZ=F();SX=F();SY=F();SZ=F();
    TR=F();TP=F();TH=F();PW=F();QX=F();QY=F();QZ=F();WX=F();WY=F();WZ=F();
    RN=new Int32Array(n);NJ=new Int32Array(n);HN=new Int32Array(n);gidx=new Int32Array(n);gcell=new Int32Array(n);
    spx=new Float64Array(n);spy=new Float64Array(n);spz=new Float64Array(n);spos=new Int32Array(n);N=n;
    var r=Math.cbrt(n/.03*3/(4*Math.PI)),h0=Math.random()*360;
    for(var i=0;i<n;i++){
      var u,v,w;do{u=Math.random()*2-1;v=Math.random()*2-1;w=Math.random()*2-1}while(u*u+v*v+w*w>1);
      PX[i]=md(LX*.5+u*r*1.3,LX);PY[i]=md(LY*.5+v*r*.6,LY);PZ[i]=md(LZ/2+w*r*.8,LZ);
      var hd=(h0+(Math.random()-.5)*50)*RAD;
      FX[i]=Math.cos(hd);FY[i]=0;FZ[i]=Math.sin(hd);UX[i]=0;UY[i]=1;UZ[i]=0;SX[i]=-FZ[i];SY[i]=0;SZ[i]=FX[i];
      VX[i]=FX[i]*10;VY[i]=0;VZ[i]=FZ[i]*10;TH[i]=hd*DEG;PW[i]=1;
    }
  }
  /* the roost: the point edge birds turn back toward (fixed in Flock2). Here it drifts slowly across the periodic sky,
     meandering, so the whole murmuration travels, leaves one edge of the screen and comes back on the other. */
  var simt=0,RX0=0,RY0=0,RDIR=Math.random()*6.283;
  function centre(n){ /* advances the roost by n steps: its heading meanders through every direction, so it roams the whole sky */
    simt+=n*DT;var a=RDIR+1.7*Math.sin(simt*.031)+1.1*Math.sin(simt*.083+1);
    RX0+=Math.cos(a)*6*n*DT;RY0+=Math.sin(a)*4.5*n*DT;
    CX=md(LX*.5+RX0,LX);CY=md(LY*.5+RY0,LY);CZ=LZ/2}

  function neighbours(part,parts){ /* rebuilds the grid, then refreshes one share of the birds (ids part, part+parts, ...) */
    var i,c,x,y,z,k;
    gstart.fill(0);
    for(i=0;i<N;i++){
      x=PX[i]/CSX|0;y=PY[i]/CSY|0;z=PZ[i]/CSZ|0;if(x>=GX)x=GX-1;if(y>=GY)y=GY-1;if(z>=GZ)z=GZ-1;
      c=(z*GY+y)*GX+x;gcell[i]=c;gstart[c+1]++}
    for(c=0;c<GT;c++)gstart[c+1]+=gstart[c];
    gfill.set(gstart.subarray(0,GT));
    for(i=0;i<N;i++){k=gfill[gcell[i]]++;gidx[k]=i;spos[i]=k;spx[k]=PX[i];spy[k]=PY[i];spz[k]=PZ[i]}  /* positions copied in cell order */
    var hx=LX/2,hy=LY/2,hz=LZ/2;
    for(i=part;i<N;i+=parts){
      var px=PX[i],py=PY[i],pz=PZ[i],vl=Math.sqrt(VX[i]*VX[i]+VY[i]*VY[i]+VZ[i]*VZ[i])||1,dx=VX[i]/vl,dy=VY[i]/vl,dz=VZ[i]/vl;
      c=gcell[i];var me=spos[i],ke,cx=c%GX,cy=(c/GX|0)%GY,cz=c/(GX*GY)|0,n=0,rn=0,ax=0,ay=0,az=0;
      for(var oz=-2;oz<=2;oz++){var lo=(cz+oz)*CSZ,g=lo>pz?lo-pz:pz>lo+CSZ?pz-lo-CSZ:0,dz2=g*g;if(dz2>=R2)continue;var zz=(cz+oz+GZ)%GZ;
       for(var oy=-2;oy<=2;oy++){lo=(cy+oy)*CSY;g=lo>py?lo-py:py>lo+CSY?py-lo-CSY:0;var dy2=g*g+dz2;if(dy2>=R2)continue;var row=(zz*GY+(cy+oy+GY)%GY)*GX;
        for(var ox=-2;ox<=2;ox++){lo=(cx+ox)*CSX;g=lo>px?lo-px:px>lo+CSX?px-lo-CSX:0;if(g*g+dy2>=R2)continue;var cc=row+(cx+ox+GX)%GX;  /* skip cells wholly outside 10 m */
          for(k=gstart[cc],ke=gstart[cc+1];k<ke;k++){
            if(k===me)continue;
            var ex=spx[k]-px,ey=spy[k]-py,ez=spz[k]-pz;
            if(ex>hx)ex-=LX;else if(ex<-hx)ex+=LX;if(ey>hy)ey-=LY;else if(ey<-hy)ey+=LY;if(ez>hz)ez-=LZ;else if(ez<-hz)ez+=LZ;
            var d2=ex*ex+ey*ey+ez*ez;
            if(d2>=R2||d2===0)continue;
            var dt=ex*dx+ey*dy+ez*dz;if(dt<0&&dt*dt>=FOV2*d2)continue;  /* outside the 240 degree field of view */
            rn++;
            if(n<NB||d2<sd[n-1]){var m=n<NB?n:NB-1;while(m>0&&sd[m-1]>d2){sd[m]=sd[m-1];sj[m]=sj[m-1];m--}sd[m]=d2;sj[m]=gidx[k];if(n<NB)n++}
          }}}}
      RN[i]=rn;HN[i]=n;NJ[i]=n?sj[0]:-1;
      var bx=0,by=0,bz=0;
      for(k=0;k<n;k++){var q=sj[k];ax+=mi(PX[q]-px,LX);ay+=mi(PY[q]-py,LY);az+=mi(PZ[q]-pz,LZ);bx+=VX[q];by+=VY[q];bz+=VZ[q]}
      if(n){QX[i]=ax/n;QY[i]=ay/n;QZ[i]=az/n;WX[i]=bx/n;WY[i]=by/n;WZ[i]=bz/n}   /* Q: offset to the neighbours' centre */
    }
  }

  function steer(i,ex,ey,ez,amt){ /* world direction -> yaw and pitch in the bird's own frame, added to its targets */
    var l=Math.sqrt(ex*ex+ey*ey+ez*ez);if(!l)return;ex/=l;ey/=l;ez/=l;
    var lx=ex*FX[i]+ey*FY[i]+ez*FZ[i],ly=ex*UX[i]+ey*UY[i]+ez*UZ[i],lz=ex*SX[i]+ey*SY[i]+ez*SZ[i];
    TH[i]+=Math.atan2(lz,lx)*DEG*amt;TP[i]+=Math.asin(cl1(ly))*DEG*amt}

  function advance(){
    var i;
    for(i=0;i<N;i++){
      var px=PX[i],py=PY[i],pz=PZ[i];
      if(RN[i]>0){
        var j=NJ[i];
        if(j>=0){var ex=mi(PX[j]-px,LX),ey=mi(PY[j]-py,LY),ez=mi(PZ[j]-pz,LZ),l=Math.sqrt(ex*ex+ey*ey+ez*ez);
          if(l<SAFE&&l>0){steer(i,ex,ey,ez,-AVOID/Math.max(1,Math.min(l*l,100)));PW[i]=AVOIDCTR}}
        if(PW[i]<PMIN)PW[i]=PMIN;if(PW[i]>PMAX)PW[i]=PMAX;
        if(HN[i]){steer(i,WX[i],WY[i],WZ[i],ALIGN);steer(i,QX[i],QY[i],QZ[i],COH)}
      }
      if(RN[i]<BCNT)steer(i,mi(CX-px,LX),mi(CY-py,LY),mi(CZ-pz,LZ),BAMT*(BCNT-RN[i])/BCNT);
    }
    for(i=0;i<N;i++){
      var fx=FX[i],fy=FY[i],fz=FZ[i],ux=UX[i],uy=UY[i],uz=UZ[i],sx=SX[i],sy=SY[i],sz=SZ[i];
      var vx=VX[i],vy=VY[i],vz=VZ[i],sp=Math.sqrt(vx*vx+vy*vy+vz*vz),wx=fx,wy=fy,wz=fz;
      if(sp>0){wx=vx/sp;wy=vy/sp;wz=vz/sp}
      if(sp<VMIN)sp=VMIN;if(sp>VMAX)sp=VMAX;
      /* body angles: heading, pitch, roll */
      var head=Math.atan2(fz,fx)*DEG,pitch=Math.asin(cl1(fy))*DEG;
      var lrx=-fz,lrz=fx,ll=Math.sqrt(lrx*lrx+lrz*lrz)||1;lrx/=ll;lrz/=ll;
      var roll=Math.atan2(ux*lrx+uz*lrz,ux*(-lrz*fy)+uy*(lrz*fx-lrx*fz)+uz*(lrx*fy))*DEG;
      /* targets: bank into the turn, level out, limit pitch */
      var th=wrap(TH[i]);TH[i]=th;var herr=wrap(th-head);TR[i]=herr*.5;
      var tp=TP[i]*PDECAY;if(tp<PITCHMIN)tp=PITCHMIN;if(tp>PITCHMAX)tp=PITCHMAX;if(Math.abs(tp)<1e-4)tp=0;TP[i]=tp;
      /* as in Flock2, the control angles (degrees) times the reaction factor are applied as radians */
      var aR=(TR[i]-roll)*REACT,aP=(tp-pitch)*REACT,aY=herr*REACT;
      rot(ux,uy,uz,fx,fy,fz,aR);var nux=tmp[0],nuy=tmp[1],nuz=tmp[2];
      rot(sx,sy,sz,fx,fy,fz,aR);var nsx=tmp[0],nsy=tmp[1],nsz=tmp[2];
      rot(wx,wy,wz,-ux,-uy,-uz,aY);rot(tmp[0],tmp[1],tmp[2],sx,sy,sz,aP);
      wx=tmp[0];wy=tmp[1];wz=tmp[2];var wl=Math.sqrt(wx*wx+wy*wy+wz*wz)||1;wx/=wl;wy/=wl;wz/=wl;
      vx=wx*sp;vy=wy*sp;vz=wz*sp;
      /* forces: lift along the body's up, drag against motion, thrust forward, gravity */
      var q=.5*RHO*sp*sp,aoa=Math.acos(cl1(fx*wx+fy*wy+fz*wz))*DEG+1;
      var L=(Math.sin(aoa*.1)+.5)*q*LIFT*WING,D=q*DRAG*WING,T=PW[i]*POWER;
      var gx=(ux*L-wx*D+fx*T)/MASS,gy=(uy*L-wy*D+fy*T)/MASS-9.8,gz=(uz*L-wz*D+fz*T)/MASS;
      /* periodic edges: leave one side, come back on the other */
      var px=md(PX[i]+vx*DT,LX),py=md(PY[i]+vy*DT,LY),pz=md(PZ[i]+vz*DT,LZ);
      vx+=gx*DT;vy+=gy*DT;vz+=gz*DT;
      /* directional stability: the body turns most of the way toward its direction of motion */
      var vl=Math.sqrt(vx*vx+vy*vy+vz*vz)||1,mx=vx/vl,my=vy/vl,mz=vz/vl;
      var kx=fy*mz-fz*my,ky=fz*mx-fx*mz,kz=fx*my-fy*mx,ks=Math.sqrt(kx*kx+ky*ky+kz*kz);
      if(ks>1e-9){var ang=Math.atan2(ks,fx*mx+fy*my+fz*mz)*STAB;kx/=ks;ky/=ks;kz/=ks;
        rot(fx,fy,fz,kx,ky,kz,ang);fx=tmp[0];fy=tmp[1];fz=tmp[2];
        rot(nux,nuy,nuz,kx,ky,kz,ang);nux=tmp[0];nuy=tmp[1];nuz=tmp[2]}
      /* keep the frame orthonormal */
      var fl=Math.sqrt(fx*fx+fy*fy+fz*fz)||1;fx/=fl;fy/=fl;fz/=fl;
      nsx=fy*nuz-fz*nuy;nsy=fz*nux-fx*nuz;nsz=fx*nuy-fy*nux;var sl=Math.sqrt(nsx*nsx+nsy*nsy+nsz*nsz)||1;nsx/=sl;nsy/=sl;nsz/=sl;
      nux=nsy*fz-nsz*fy;nuy=nsz*fx-nsx*fz;nuz=nsx*fy-nsy*fx;
      FX[i]=fx;FY[i]=fy;FZ[i]=fz;UX[i]=nux;UY[i]=nuy;UZ[i]=nuz;SX[i]=nsx;SY[i]=nsy;SZ[i]=nsz;
      PX[i]=px;PY[i]=py;PZ[i]=pz;VX[i]=vx;VY[i]=vy;VZ[i]=vz;
    }
  }

  /* view: the box seen side-on and edge to edge, so what leaves one side of the screen comes back on the other */
  var W=0,H=0,raf=0,slow=10,frames=0,odd=0;
  function size(){var d=window.devicePixelRatio||1;W=cov.clientWidth;H=cov.clientHeight;cv.width=W*d;cv.height=H*d;ctx.setTransform(d,0,0,d,0,0);
    var ppm=Math.max(W,H)/150;box(W/ppm,H/ppm)}     /* about 150 m across the longer side of the screen */
  function draw(){
    ctx.fillStyle="#000";ctx.fillRect(0,0,W,H);
    var sx=W/LX,sy=H/LY,i;
    /* each bird: a short white dash along its direction of flight; nearer birds are larger and brighter (three depth bands) */
    ctx.lineCap="round";
    for(var band=0;band<3;band++){
      var Z0=band*LZ/3,Z1=Z0+LZ/3,Z=.7+band*.3;
      ctx.strokeStyle="rgba(255,255,255,"+(.45+band*.22)+")";ctx.lineWidth=1.3+band*.5;ctx.beginPath();
      for(i=0;i<N;i++){
        if(PZ[i]<Z0||PZ[i]>=Z1)continue;
        var X=PX[i]*sx,Y=H-PY[i]*sy,dx=VX[i],dy=-VY[i],dl=Math.sqrt(dx*dx+dy*dy)||1,l=.75*Z;
        dx=dx/dl*l;dy=dy/dl*l;
        ctx.moveTo(X-dx,Y-dy);ctx.lineTo(X+dx+.01,Y+dy)}
      ctx.stroke()}
  }
  /* frame budget: on a 120 Hz screen a frame lasts about 8 ms, so the neighbour search is spread over 4 frames
     instead of 2 (same work per second), and birds are dropped if a frame's work no longer fits */
  var fi=16.7,parts=2;
  function tick(n){ /* n steps of 5 ms */
    var t0=performance.now();centre(n);odd=(odd+1)%parts;neighbours(odd,parts);for(var k=0;k<n;k++)advance();
    return performance.now()-t0}
  function budget(ms){
    slow=slow*.95+ms*.05;
    }  /* birds are no longer dropped on slow devices: the full flock is kept */
  /* real time: as many 5 ms steps as the time since the last frame (200 steps a second), at most 4 a frame */
  var last=0,acc=0,SPEED=1.6;   /* playback: 1.6 x real time, so the birds look faster without changing the model */
  function loop(ts){
    var dt=last?Math.min(.05,(ts-last)/1000):1/60;last=ts;acc=Math.min(acc+dt*SPEED,6*DT);
    var n=Math.floor(acc/DT+1e-6);acc-=n*DT;if(n<1)n=1;
    if(dt<.03)fi=fi*.95+dt*1000*.05;parts=fi<11?4:2;
    var t0=performance.now();tick(n);draw();budget(performance.now()-t0);
    raf=root.classList.contains("cover-on")&&!cov.classList.contains("has-video")?requestAnimationFrame(loop):0;if(!raf)last=0}
  function start(){
    size();
    if(!N){reset(W*H>500000?2200:1300);centre(0);neighbours(0,1);for(var k=0;k<20;k++)tick(2)}
    if(reduce){for(var m=0;m<150;m++)tick(2);draw();return}
    if(!raf)raf=requestAnimationFrame(loop)}
  window.addEventListener("resize",function(){if(root.classList.contains("cover-on")&&N){size();draw()}});
  window.addEventListener("coveron",start);
  if(root.classList.contains("cover-on"))start();
})();
