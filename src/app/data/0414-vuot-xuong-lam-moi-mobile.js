"use strict";
/* v78 June 20/12/2026: Mobile kéo xuống chỉ vẽ lại màn hình
   từ dữ liệu đang có trong bộ nhớ. Không gọi POS, Neon hay API;
   giữ nguyên route/màn/bộ lọc/vị trí cuộn. */
(function(){
  var startX=0,startY=0,pulling=false,refreshing=false,dy=0;
  var el=null;
  function indicator(){
    if(el&&document.body.contains(el))return el;
    el=document.createElement("div");
    el.id="vtPullRefresh";
    el.setAttribute("role","status");
    el.setAttribute("aria-live","polite");
    el.innerHTML='<span class="vt-pull-spin" aria-hidden="true"></span>'
      +'<span id="vtPullRefreshTxt">Kéo để làm mới</span>';
    document.body.appendChild(el);
    return el;
  }
  function show(text,offset,spin){
    var box=indicator();
    box.querySelector("#vtPullRefreshTxt").textContent=text;
    box.classList.toggle("spin",!!spin);
    box.style.transform="translate(-50%,"+Math.max(0,offset)+"px)";
    box.classList.add("on");
  }
  function hide(){
    if(!el)return;
    el.classList.remove("on","spin");
    el.style.transform="translate(-50%,-64px)";
  }
  function scrollTop(){
    var c=document.getElementById("content");
    return Math.max(window.scrollY||0,
      document.documentElement.scrollTop||0,
      c?c.scrollTop||0:0);
  }
  function blocked(target){
    if(!document.body.classList.contains("authed"))return true;
    if(window.innerWidth>767&&!document.body.classList.contains("mobile-mode")
      &&!document.querySelector(".shell.mobile"))return true;
    var scrim=document.getElementById("scrim");
    if(scrim&&scrim.classList.contains("on"))return true;
    if(target&&target.closest&&target.closest(
      "input,textarea,select,[contenteditable='true'],.modal,.tabbar,.fab"))
      return true;
    return false;
  }
  function refresh(){
    if(refreshing)return;
    refreshing=true;
    var y=window.scrollY||0;
    var c=document.getElementById("content");
    var cy=c?c.scrollTop||0:0;
    show("Đang làm mới màn hình…",54,true);
    /* Chỉ render lại state hiện có. Cờ này chặn các panel tự nạp
       nền khi render (đo Neon/Drive) để kéo xuống tạo 0 lượt API. */
    window.vitotUiRefreshOnly=true;
    try{
      if(typeof renderNav==="function")renderNav();
      if(typeof renderScreen==="function")
        renderScreen({preserve:true});
    }catch(e){}
    window.vitotUiRefreshOnly=false;
    requestAnimationFrame(function(){
      var nc=document.getElementById("content");
      if(nc)nc.scrollTop=cy;
      window.scrollTo(0,y);
      setTimeout(function(){hide();refreshing=false;},180);
    });
  }
  document.addEventListener("touchstart",function(e){
    if(refreshing||e.touches.length!==1||blocked(e.target)
      ||scrollTop()>2){pulling=false;return;}
    startX=e.touches[0].clientX;startY=e.touches[0].clientY;
    dy=0;pulling=true;
  },{passive:true});
  document.addEventListener("touchmove",function(e){
    if(!pulling||refreshing||e.touches.length!==1)return;
    var dx=e.touches[0].clientX-startX;
    dy=e.touches[0].clientY-startY;
    if(dy<=0||Math.abs(dx)>Math.abs(dy)*1.4||scrollTop()>2){
      if(dy<0){pulling=false;hide();}
      return;
    }
    if(dy>8){
      e.preventDefault();
      show(dy>=72?"Thả để làm mới màn hình":"Kéo để làm mới",
        Math.min(54,dy*0.62),false);
    }
  },{passive:false});
  function end(){
    if(!pulling)return;
    pulling=false;
    if(dy>=72)refresh();
    else hide();
    dy=0;
  }
  document.addEventListener("touchend",end,{passive:true});
  document.addEventListener("touchcancel",end,{passive:true});
})();
