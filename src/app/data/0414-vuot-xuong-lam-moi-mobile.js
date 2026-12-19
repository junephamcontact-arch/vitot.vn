"use strict";
/* v73 June 20/12/2026: Mobile ở đầu trang vuốt xuống tiếp thì
   tự làm mới dữ liệu. Không tải lại trang, không đổi route/màn/
   bộ lọc; chỉ gọi nạp dữ liệu thật và giữ vị trí cuộn hiện tại. */
(function(){
  var startX=0,startY=0,pulling=false,refreshing=false,dy=0,lastRefreshAt=0;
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
    if(Date.now()-lastRefreshAt<10000){
      show("Vừa làm mới dữ liệu",54,false);
      setTimeout(hide,900);return;
    }
    lastRefreshAt=Date.now();
    refreshing=true;
    var y=window.scrollY||0;
    var c=document.getElementById("content");
    var cy=c?c.scrollTop||0:0;
    var started=Date.now();
    show("Đang làm mới dữ liệu…",54,true);
    var done=function(){
      var wait=Math.max(0,450-(Date.now()-started));
      setTimeout(function(){
        if(c&&document.body.contains(c))c.scrollTop=cy;
        window.scrollTo(0,y);
        hide();refreshing=false;
      },wait);
    };
    try{
      /* v75: nạp tuần tự, hồ Ship sau cùng. Chạy song song khiến
         dữ liệu chung về muộn ghi đè mất thông tin đơn vừa nạp. */
      var p=Promise.resolve();
      if(window.vitotReloadData)p=p.then(function(){return window.vitotReloadData();});
      if(window.vitotLoadShipPool89)p=p.then(function(){return window.vitotLoadShipPool89(true);});
      if(p&&typeof p.then==="function")p.then(done,done);
      else setTimeout(done,700);
    }catch(e){done();}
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
      show(dy>=72?"Thả để làm mới dữ liệu":"Kéo để làm mới",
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
