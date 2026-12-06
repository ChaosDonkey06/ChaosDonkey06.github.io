(function(){
  var root=document.documentElement,btn=document.getElementById("themebtn");
  var mq=window.matchMedia?matchMedia("(prefers-color-scheme: dark)"):null;
  function saved(){try{return localStorage.getItem("theme")}catch(e){return null}}
  function current(){return root.getAttribute("data-theme")||(mq&&mq.matches?"dark":"light")}
  function paint(){var d=current()==="dark",next=d?"light":"dark";
    btn.querySelector("use").setAttribute("href",d?"#i-sun":"#i-moon");
    btn.setAttribute("aria-label","Switch to "+next+" mode");btn.querySelector(".tip").textContent=next+" mode"}
  var t=saved(); if(t==="light"||t==="dark")root.setAttribute("data-theme",t);
  paint(); if(mq&&mq.addEventListener)mq.addEventListener("change",paint);
  btn.addEventListener("click",function(){var n=current()==="dark"?"light":"dark";root.setAttribute("data-theme",n);try{localStorage.setItem("theme",n)}catch(e){}paint()});
})();
