"use strict";
/* 0452 — BỐ CỤC KHO THEO PROTOTYPE JUNE GỬI (22/12/2026).
   Chỉ trình bày header Kho: ngày thật (Asia/Bangkok) + kho mặc định
   thật đã nạp + nút Phiếu cân (số phiếu chờ cân thật) / Tạo phiếu
   nhập, dùng đúng data-act kho450-open/kho450-form của 0450.
   Không lấy tên người/kho mẫu/số mẫu/"ca cao điểm" của prototype,
   không gọi API mới, không đổi chức năng/luồng/phân quyền. */
(function(){
  if(window.__vt452Kho) return;
  window.__vt452Kho=true;

  var KHO_SCREENS=["trang-chu","nhap-hang","xuat-hang","kiem-kho",
    "che-bien","phieu-can","tra-cuu-ton","lich-su","cai-dat",
    "chuc-nang","de-xuat-nhap","doi-soat"];

  function escHtml(s){
    return typeof esc==="function"?esc(s==null?"":s)
      :String(s==null?"":s).replace(/[&<>\"']/g,function(c){
        return {"&":"&amp;","<":"&lt;",">":"&gt;",
          '"':"&quot;","'":"&#39;"}[c];});
  }
  function icon(name){
    return typeof ic==="function"?ic(name,"sm"):"";
  }
  function isKhoView(){
    try{
      return typeof state!=="undefined"&&state.dept==="kho"
        &&state.screen==="trang-chu"
        &&KHO_SCREENS.indexOf(state.screen)>=0
        &&document.body.classList.contains("authed");
    }catch(e){ return false; }
  }
  function todayText(){
    try{
      var parts=new Intl.DateTimeFormat("vi-VN",{
        timeZone:"Asia/Bangkok",weekday:"long",day:"2-digit",
        month:"2-digit",year:"numeric"}).formatToParts(new Date());
      var g={};parts.forEach(function(x){g[x.type]=x.value;});
      var wd=g.weekday||"";
      wd=wd.charAt(0).toUpperCase()+wd.slice(1);
      return "Hôm nay, "+wd+" "+g.day+"/"+g.month+"/"+g.year;
    }catch(e){ return "Hôm nay"; }
  }
  function warehouseText(){
    try{
      var wh=state.khoDefaultWarehouse
        ||(state.khoWarehouses||[])[0]||"";
      return wh?("Kho: "+wh):"Ca vận hành Kho";
    }catch(e){ return "Ca vận hành Kho"; }
  }
  function weighWaiting(){
    /* v31: chuông/nút phiếu cân cùng summary với thẻ trên. */
    try{
      return (state.weighTickets||[]).filter(function(t){
        return String(t.createdAt||"").slice(0,10)===new Date().toLocaleDateString("en-CA",{timeZone:"Asia/Bangkok"})&&(t.lines||[]).some(function(l){
          return l.st==="cho";});
      }).length;
    }catch(e){ return 0; }
  }
  function headHTML(){
    var n=weighWaiting();
    /* v2.221226.12: nút Tạo phiếu nhập ở hero chỉ trang chủ Kho,
       màn con giữ nút chính trong màn, không trùng hai chỗ. */
    var isHome=typeof state!=="undefined"
      &&state.screen==="trang-chu";
    return '<div class="vt452-head-meta"><b data-vt452-date>'
      +escHtml(todayText())+'</b><span data-vt452-wh>'
      +escHtml(warehouseText())+"</span></div>"
      +'<button type="button" class="btn vt452-head-weigh"'
      +' data-act="kho450-open" data-arg="phieu-can">'
      +icon("scale")+'<span class="btn-label">Phiếu cân</span>'
      +'<span class="vt452-head-count" data-vt452-weigh-count>'
      +n+"</span></button>"
      +(isHome
        ?'<button type="button" class="btn vt452-head-new"'
          +' data-act="kho450-form" data-arg="nhap">'
          +icon("plus")
          +'<span class="btn-label">Tạo phiếu nhập</span>'
          +"</button>"
        :"");
  }
  function refreshHead(root){
    if(!root) return;
    var d=root.querySelector("[data-vt452-date]");
    var w=root.querySelector("[data-vt452-wh]");
    var c=root.querySelector("[data-vt452-weigh-count]");
    if(d&&d.textContent!==todayText()) d.textContent=todayText();
    if(w&&w.textContent!==warehouseText())
      w.textContent=warehouseText();
    if(c&&c.textContent!==String(weighWaiting()))
      c.textContent=String(weighWaiting());
  }
  function decorate(){
    var pc=document.querySelector(".pc-header");
    var content=document.getElementById("content");
    var show=isKhoView();
    if(pc){
      var head=pc.querySelector("[data-vt452-head]");
      if(show&&!head){
        head=document.createElement("div");
        head.className="vt452-head";
        head.setAttribute("data-vt452-head","1");
        head.setAttribute("data-vt452-screen",state.screen);
        head.innerHTML=headHTML();
        pc.insertBefore(head,pc.firstChild);
        /* Bỏ khoảng đệm flex trống sẵn có để header nằm trái. */
        var spacer=pc.querySelector(":scope > div:not([data-vt452-head])");
        if(spacer&&!spacer.textContent.trim())
          spacer.style.display="none";
      }else if(!show&&head){
        head.remove();
        var sp=pc.querySelector(":scope > div");
        if(sp) sp.style.display="";
      }else if(show&&head.getAttribute("data-vt452-screen")!==state.screen){head.setAttribute("data-vt452-screen",state.screen);head.innerHTML=headHTML();}else if(show) refreshHead(head);
    }
    if(content){
      var mbar=content.querySelector(":scope > [data-vt452-mbar]");
      var showMobile=show&&window.innerWidth<=760;
      if(showMobile&&!mbar){
        mbar=document.createElement("div");
        mbar.className="vt452-mbar";
        mbar.setAttribute("data-vt452-mbar","1");
        mbar.setAttribute("data-vt-preserve","1");
        mbar.setAttribute("data-vt452-screen",state.screen);
        mbar.innerHTML=headHTML();
        content.insertBefore(mbar,content.firstChild);
      }else if(!showMobile&&mbar){
        mbar.remove();
      }else if(showMobile&&mbar.getAttribute("data-vt452-screen")!==state.screen){mbar.setAttribute("data-vt452-screen",state.screen);mbar.innerHTML=headHTML();}else if(showMobile) refreshHead(mbar);
    }
  }
  var timer=0;
  new MutationObserver(function(){
    clearTimeout(timer);
    timer=setTimeout(decorate,40);
  }).observe(document.documentElement,
    {childList:true,subtree:true});
  setTimeout(decorate,300);
})();
