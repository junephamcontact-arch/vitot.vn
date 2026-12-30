"use strict";
/* v5.301226.85 (June 30/12/2026): Kế toán tổng hợp + Kế toán nội bộ
   cùng thấy/mở Phí ship nhà. Số thật hôm nay từ /ship-stats, cùng
   nguồn bảng Theo từng ship ở Vận đơn; bỏ demo/ngày cứng 15/12. */
(function(){
  var SHIP_NHA=["Lê Tuấn Sơn","Đỗ Văn Chiến","Nguyễn Bá Dần",
    "Nguyễn Gia Bảo","Nguyễn Xuân Hoàng"];
  var cache=null,busy=false,lastTry=0;
  function bkk(offset){
    var p={};
    new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Bangkok",
      year:"numeric",month:"2-digit",day:"2-digit"})
      .formatToParts(new Date()).forEach(function(x){p[x.type]=x.value;});
    var d=new Date(Date.UTC(+p.year,+p.month-1,+p.day+(offset||0)));
    return d.toISOString().slice(0,10);
  }
  function dmy(iso){var a=iso.split("-");return a[2]+"/"+a[1]+"/"+a[0];}
  function num(v){var n=Number(v);return isFinite(n)?n:0;}
  function load(){
    if(busy||Date.now()-lastTry<15000)return;
    if(cache&&cache.day===bkk(0)&&Date.now()-cache.at<60000)return;
    if(!window.vitotApiFetch)return;
    busy=true;lastTry=Date.now();
    var day=bkk(0);
    window.vitotApiFetch("/api/legacy/ship-stats?from="+day+"&to="+day)
      .then(function(stats){
        var by={};
        ((stats&&stats.rows)||[]).forEach(function(r){
          if(SHIP_NHA.indexOf(r.name)>=0)by[r.name]=r;});
        cache={day:day,at:Date.now(),rows:SHIP_NHA.map(function(name){
          var r=by[name]||{};
          return{id:"ship-"+name,ship:name,orders:num(r.success),
            fee:num(r.partnerFee),paid:0,payDay:dmy(bkk(1)),
            st:"Chờ trả ngày hôm sau",tone:"amber"};
        })};
        state.ktShipPay=cache.rows;
      }).catch(function(){}).then(function(){
        busy=false;
        if(state.screen==="tra-phi-ship-nha"
          &&typeof renderPreservingScroll==="function")
          renderPreservingScroll();
      });
  }
  ["ketoan","ketoan-th"].forEach(function(d){
    try{
      if(typeof DEPTS==="undefined"||!DEPTS[d])return;
      if(DEPTS[d].tabs&&!DEPTS[d].tabs.some(function(t){
        return t[0]==="tra-phi-ship-nha";}))
        DEPTS[d].tabs.push(["tra-phi-ship-nha","Phí ship","truck"]);
      (DEPTS[d].groups||[]).forEach(function(g){
        if(g[1]&&!g[1].some(function(t){return t[0]==="tra-phi-ship-nha";})
          &&/Kế toán/.test(g[0]))
          g[1].push(["tra-phi-ship-nha","Phí ship nhà","truck"]);
      });
      if(typeof S!=="undefined"&&!S[d+":tra-phi-ship-nha"])
        S[d+":tra-phi-ship-nha"]={sub:"Phí theo đơn đã giao của từng ship nhà · trả ngày hôm sau, không trừ vào COD",
          src:"that",custom:"ktShipPay",
          headActs:[["Thêm phí ship","kt-ship-pay-new","","primary","plus"]]};
      if(typeof TITLES!=="undefined")TITLES[d+":tra-phi-ship-nha"]="Phí ship nhà";
    }catch(e){}
  });
  var orig=CUSTOM.ktShipPay;
  CUSTOM.ktShipPay=function(){
    load();
    if(cache&&cache.day===bkk(0))state.ktShipPay=cache.rows;
    var html=orig?orig():"";
    return html.replace(/Phí ship nhà · đơn \d{2}\/\d{2}\/\d{4}/,
      "Phí ship nhà · đơn "+dmy(bkk(0)))
      .replace(/Ship nhà · 40\.000đ\/đơn đã giao/g,"Ship nhà · phí thật POS")
      .replace(/đơn · 40\.000đ\/đơn/g,"đơn đã giao · phí thật POS");
  };
})();
