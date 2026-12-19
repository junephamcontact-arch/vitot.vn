"use strict";
/* ============================================================
   ĐIỀN DỮ LIỆU VÀO ĐÚNG PHẦN TỬ DEMO SẴN CÓ (v25)
   Không chèn panel/bảng/thẻ mới, không đổi cấu trúc demo.
   Chỉ sửa chữ trong ô KPI demo (.kpi .lbl/.num) khi dataset
   thật có trường khớp nhãn; thiếu nguồn giữ "—" của lớp trống.
   Dữ liệu lấy 1 lần/màn, đệm 15 phút, chỉ khóa của bộ phận.
   ============================================================ */
(function(){
  try{ if(typeof DEPTS!=="undefined"&&DEPTS.ketoan&&!DEPTS["ketoan-th"])
    DEPTS["ketoan-th"]=Object.assign({},DEPTS.ketoan,{name:"Kế toán tổng hợp",role:"Kế toán tổng hợp"}); }catch(e){}
  var cache={}, TTL=15*60*1000, lastKey="";
  function norm(s){return String(s||"").toLowerCase()
    .normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/đ/g,"d");}
  var RULES=[
    [/doanh thu/,["revenue","totalRevenue","doanhThu","sales"]],
    [/don moi|don hang moi/,["newOrders","ordersNew","donMoi"]],
    [/tong don|so don/,["orders","totalOrders","orderCount","tongDon"]],
    [/cho kho|dang dong|cho dong/,["packing","waitingPack","choKho"]],
    [/da gui|dang giao/,["shipped","delivering","daGui"]],
    [/cod.*chua|chua thu/,["codPending","codChuaThu"]],
    [/cod/,["cod","codTotal"]],
    [/nhan su|nhan vien|tong nguoi/,["people","staff","totalPeople","headcount"]],
    [/cham cong|di lam|dang lam/,["attendance","present","dangLam"]],
    [/ton kho|ton hang/,["stock","inventory","tonKho"]],
    [/lead/,["leads","leadCount"]],
    [/phi ship|phi van chuyen/,["shippingFee","partnerFee","phiShip"]]
  ];
  function pick(datasets,fields){
    for(var k in datasets){var d=datasets[k]; if(!d||d.missing)continue;
      for(var i=0;i<fields.length;i++){
        var v=d[fields[i]];
        if(typeof v==="number"&&isFinite(v))return v;
        if(d.summary&&typeof d.summary[fields[i]]==="number")return d.summary[fields[i]];
      }
      if(fields.indexOf("people")>=0&&Array.isArray(d.rows)&&k==="hr.people")return d.rows.length;
    }
    return null;
  }
  function fmt(v){return v.toLocaleString("vi-VN");}
  function fill(datasets){
    document.querySelectorAll(".kpi").forEach(function(card){
      var lbl=card.querySelector(".lbl"), num=card.querySelector(".num");
      if(!lbl||!num)return;
      var t=norm(lbl.textContent);
      for(var i=0;i<RULES.length;i++){
        if(RULES[i][0].test(t)){
          var v=pick(datasets,RULES[i][1]);
          if(v!=null)num.textContent=fmt(v);
          break;
        }
      }
    });
  }
  function run(){
    try{
      if(typeof state==="undefined"||!state.dept||!state.screen)return;
      var reg=(window.VITOT_SCREENS||{})[state.dept];
      if(!reg||!reg.dataKeys.length)return;
      var key=state.dept+":"+state.screen;
      var hit=cache[key];
      if(hit&&Date.now()-hit.at<TTL){fill(hit.datasets);return;}
      if(lastKey===key)return; lastKey=key;
      var fetchFn=window.vitotApiFetch;
      var p=fetchFn?fetchFn("/api/data?keys="+encodeURIComponent(reg.dataKeys.join(",")))
        :fetch("/api/data?keys="+encodeURIComponent(reg.dataKeys.join(",")),
          {credentials:"same-origin"}).then(function(r){return r.json();});
      Promise.resolve(p).then(function(j){
        var datasets=(j&&j.datasets)||{};
        cache[key]={at:Date.now(),datasets:datasets};
        fill(datasets);
      }).catch(function(){/* thiếu nguồn: giữ khung demo + "—", không lỗi đỏ */});
    }catch(e){}
  }
  var obs=new MutationObserver(function(){run();});
  function start(){
    var c=document.getElementById("content")||document.body;
    if(c)obs.observe(c,{childList:true,subtree:false});
    run();
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start);
  else start();
  window.vitotFillScreenData=run;
})();
