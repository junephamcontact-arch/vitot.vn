"use strict";
/* ============================================================
   LỚP DỮ LIỆU TRUNG TÂM — client (v1.191226.9)
   Mỗi màn khai báo khóa dữ liệu chuẩn; server cấp số thật từ
   cổng đã kết nối (Neon: tất cả bảng, không tick). Có nguồn -> hiện số thật
   kèm nhãn nguồn + giờ cập nhật; chưa nguồn -> giữ trống
   Chưa kết nối của lớp 0385. Dashboard là một màn như mọi màn.
   Ánh xạ đầy đủ: docs/anh-xa-du-lieu.md
   ============================================================ */
(function(){
  var POS=["pos.today"], DB=["db.tables"], SH=["sheets.tabs"],
      ALL=["pos.today","db.tables","sheets.tabs","drive.files","inbox.pages","shopee.shop","generic.scopes"];
  /* dept:screen -> khóa dữ liệu. Màn không có trong bảng = chưa
     có nguồn cấp, giữ trống Chưa kết nối (ghi rõ trong tài liệu). */
  var SCREEN_KEYS={
    "admin:tong-quan":POS,"admin:doanh-thu-3-luong":POS,"admin:doanh-thu-3-luong-tong":POS,
    "admin:bo-phan-sale":POS,"admin:bo-phan-giao-hang":POS,"admin:van-don-giam-sat":POS,
    "admin:doi-soat-dvvc":POS,"admin:kiem-soat-ngoai-le":POS,"admin:tong-quan-sale":POS,
    "admin:bao-cao-sale":POS,"admin:kho-so":DB.concat(SH),"admin:de-xuat-nhap":DB.concat(SH),
    "admin:bo-phan-kho":DB.concat(SH),"admin:du-lieu-ket-noi":ALL,"admin:app-ket-noi":ALL,
    "sale:trang-chu":POS,"sale:bao-cao-ngay":POS,"sale:kpi-cua-toi":POS,
    "kho:trang-chu":DB.concat(SH),"kho:tra-cuu-ton":DB.concat(SH),"kho:kiem-kho":DB.concat(SH),
    "kho:doi-soat":DB.concat(SH),"kho:nhap-hang":DB.concat(SH),"kho:xuat-hang":DB.concat(SH),
    "vandon:tong-quan-dvvc":POS,"vandon:dieu-phoi":POS,"vandon:doi-soat-cod":POS,"vandon:giam-sat-ship":POS,
    "ship:don-cua-toi":POS,"ship:tien-cua-toi":POS,
    "shopee:tong-quan-shopee":POS,"shopee:don-shopee":POS,"shopee:ban-giao-kho-san":POS,
    "shopee:hoan-huy-san":POS,"shopee:doi-soat-san":POS,
    "ketoan:tong-quan-kiem-soat":POS.concat(DB),"ketoan:doi-soat-thu-ngan":POS,
    "ketoan:doi-soat-tien-hang-ngay":POS,"ketoan:kiem-soat-nhap-xuat-kho":DB.concat(SH),
    "ketoan:tra-phi-ship-nha":POS,
    "thungan:tong-quan-thu-tien":POS,"thungan:cod-ship-nop":POS,
    "thungan:tien-mat-chuyen-khoan":POS,"thungan:doi-soat-cuoi-ngay":POS,"thungan:bao-cao-ca":POS,
    "hcns:tong-quan-nhan-su":DB.concat(SH),"hcns:nhan-su":DB.concat(SH),
    "hcns:cham-cong":DB.concat(SH),"hcns:lich-lam-viec":DB.concat(SH),
    "mkt:tong-quan-ads":POS.concat(["inbox.pages"]),"mkt:lead-ban-giao":["inbox.pages"],
    "quantri:tong-quan-he-thong":ALL,"quantri:app-du-lieu-ket-noi":ALL,
    "quantri:luong-kin-diem-nghen":POS,"quantri:bao-cao-giam-doc":ALL
  };
  window.VITOT_SCREEN_DATA_KEYS=SCREEN_KEYS;
  var cache=null, cacheAt=0, inflight=null, timer=null;
  function fmt(n){ return Number(n||0).toLocaleString("vi-VN"); }
  function money(n){ return fmt(n)+"đ"; }
  function screenKey(){
    var dept=state.dept==="giamdoc"?"admin":state.dept;
    return dept+":"+state.screen;
  }
  function fetchData(force){
    if(!force&&cache&&Date.now()-cacheAt<60000)return Promise.resolve(cache);
    if(inflight)return inflight;
    inflight=fetch("/api/data"+(force?"?force=1":""),{credentials:"same-origin"})
      .then(function(r){ return r.json(); })
      .then(function(j){ if(j&&j.ok){cache=j;cacheAt=Date.now();} inflight=null; return j; })
      .catch(function(){ inflight=null; return cache; });
    return inflight;
  }
  function posHTML(d,dept){
    var shops=d.byShop||[];
    if(dept==="shopee"){
      var sp=shops.filter(function(s){ return /shopee/i.test(s.name)||String(s.id)==="430292047"; });
      if(sp.length)shops=sp;
    }
    var rev=shops.filter(function(s){return s.ok;}).reduce(function(a,s){return a+s.revenue;},0);
    var ord=shops.filter(function(s){return s.ok;}).reduce(function(a,s){return a+s.orders;},0);
    var st=d.byStatus||{}, labels=d.statusLabels||{};
    var chain=[0,1,8,9,2,3,16,6];
    var stRows=chain.filter(function(k){return st[k];}).map(function(k){
      return '<div class="vt-data-row"><span>'+esc(labels[k]||("Trạng thái "+k))+'</span><b>'+fmt(st[k])+' đơn</b></div>';
    }).join("");
    var shopRows=shops.map(function(s){
      return '<div class="vt-data-row"><span>'+esc(s.name)+(s.ok?"":" · lỗi: "+esc(s.error||""))
        +'</span><b>'+(s.ok?fmt(s.orders)+" đơn · "+money(s.revenue):"—")+'</b></div>';
    }).join("");
    var maxH=Math.max.apply(null,(d.byHour||[]).map(function(x){return x.orders;}).concat([1]));
    var bars=(d.byHour||[]).filter(function(x){return x.orders>0;}).map(function(x){
      return '<div class="vt-data-bar"><span>'+x.hour+'h</span><i style="width:'
        +Math.max(4,Math.round(x.orders/maxH*100))+'%"></i><b>'+fmt(x.orders)+'</b></div>';
    }).join("");
    return '<div class="vt-data-kpis">'
      +'<div class="vt-data-kpi"><span>Doanh thu hôm nay</span><b>'+money(rev)+'</b><small>Trường Doanh thu POS (total_price), đơn từ Đã xác nhận</small></div>'
      +'<div class="vt-data-kpi"><span>Đơn hôm nay</span><b>'+fmt(ord)+'</b><small>'+esc(d.dateKey||"")+' · Asia/Bangkok</small></div>'
      +'<div class="vt-data-kpi"><span>COD / Trả trước</span><b>'+money(d.cod)+' / '+money(d.prepaid)+'</b><small>Đơn tính doanh thu</small></div>'
      +'</div>'
      +(shopRows?'<h4>Doanh thu theo shop đã kết nối</h4>'+shopRows:"")
      +(stRows?'<h4>Đơn theo trạng thái</h4>'+stRows:"")
      +(bars?'<h4>Đơn theo giờ hôm nay</h4>'+bars:"")
      +(d.truncated?'<p class="vt-data-note">Số đơn vượt trần đọc 2.000 đơn/shop/ngày, số hiện là phần đã đọc.</p>':"");
  }
  function genericHTML(key,v){
    var rows=[];
    if(key==="db.tables")rows=(v.tables||[]).map(function(t){
      return '<div class="vt-data-row"><span>Bảng '+esc(t.id)+(t.ok?"":" · lỗi: "+esc(t.error||""))
        +'</span><b>'+(t.ok?fmt(t.rows)+" dòng":"—")+'</b></div>'; });
    else if(key==="sheets.tabs")rows=(v.tabs||[]).map(function(t){
      return '<div class="vt-data-row"><span>Tab '+esc(t.name)+'</span><b>'
        +(t.rows==null?"đã kết nối":fmt(t.rows)+" dòng")+'</b></div>'; });
    else{
      var arr=v.files||v.pages||v.shops||v.scopes||[];
      rows=arr.map(function(x){
        return '<div class="vt-data-row"><span>'+esc(x.name)+'</span><b>đã kết nối</b></div>'; });
    }
    return rows.join("");
  }
  function inject(payload){
    var key=screenKey(), keys=SCREEN_KEYS[key];
    if(!keys||!payload||!payload.connected)return;
    var present=keys.filter(function(k){ return payload.datasets&&payload.datasets[k]; });
    if(!present.length)return;
    var old=content.querySelector(".vt-data-panel"); if(old)old.remove();
    var srcNames=(payload.sources||[]).filter(function(s){return s.ok;})
      .map(function(s){ return s.name+" · "+(s.scopes||[]).join(", "); }).join(" | ");
    var body=present.map(function(k){
      return k==="pos.today"?posHTML(payload.datasets[k],state.dept)
        :genericHTML(k,payload.datasets[k]);
    }).join("");
    var panel=document.createElement("section");
    panel.className="panel vt-data-panel";
    panel.innerHTML='<div class="panel-head"><h3>Dữ liệu thật hôm nay</h3>'
      +'<button type="button" class="btn small" data-vt-data-refresh="1">Làm mới</button></div>'
      +'<p class="vt-data-src">Pancake POS / nguồn đã kết nối · '+esc(srcNames)
      +' · cập nhật '+esc(payload.updatedLabel||"")+'</p>'+body;
    var head=content.querySelector(".page-head");
    if(head&&head.parentNode)head.parentNode.insertBefore(panel,head.nextSibling);
    else content.insertBefore(panel,content.firstChild);
    /* Nhãn nguồn đầu màn thành nguồn thật */
    content.querySelectorAll(".src-tag,[class*='src-']").forEach(function(el){
      el.textContent="Dữ liệu thật · cập nhật "+(payload.updatedLabel||"");
    });
    var sub=content.querySelector(".page-head .sub,.page-head p");
    if(sub)sub.textContent="Dữ liệu thật · "+srcNames+" · cập nhật "+(payload.updatedLabel||"");
    /* Hero/KPI đầu màn Tổng quan nhận số chính thật */
    var pos=payload.datasets["pos.today"];
    if(pos&&(state.screen==="tong-quan"||state.screen==="trang-chu")){
      var h=content.querySelector(".h-num"); if(h)h.textContent=money(pos.revenue);
      var hs=content.querySelector(".h-sub");
      if(hs)hs.innerHTML="<span>Doanh thu hôm nay · "+fmt(pos.orders)+" đơn</span>";
    }
    var btn=panel.querySelector("[data-vt-data-refresh]");
    if(btn)btn.addEventListener("click",function(){
      btn.disabled=true; btn.textContent="Đang tải…";
      var srcs=(payload.sources||[]).map(function(x){return x.name;});
      var lt=(window.vitotLoading&&window.vitotLoading.task)
        ?window.vitotLoading.task("Đang làm mới dữ liệu…",
          ["Đang kết nối các nguồn đã gắn",
           "Đang lấy dữ liệu "+(srcs.length?srcs.join(", "):"nguồn đã kết nối"),
           "Đang cập nhật màn hình"])
        :{step:function(){},done:function(){},error:function(){}};
      fetchData(true).then(function(j){
        if(!j||!j.ok){
          btn.disabled=false; btn.textContent="Làm mới";
          lt.error("Chưa lấy được dữ liệu mới từ nguồn đã kết nối.",
            function(){btn.click();});
          return;
        }
        lt.step(2,"Đang cập nhật màn hình");
        inject(j);
        lt.done("Đã cập nhật dữ liệu");
      });
    });
    window.VITOT_DATA_CONNECTED=true;
  }
  function refresh(force){
    if(!document.body.classList.contains("authed"))return;
    if(!SCREEN_KEYS[screenKey()])return;
    /* Màn dùng bảng Neon: mở/làm mới là quét lại tất cả bảng,
       bảng thêm sau tự vào lớp dữ liệu không cần tick lại. */
    var useDb=SCREEN_KEYS[screenKey()].indexOf("db.tables")>=0;
    fetchData(force||useDb).then(function(j){ try{inject(j);}catch(e){ } });
  }
  var origRender=renderScreen;
  renderScreen=function(opts){
    var out=origRender(opts);
    setTimeout(function(){ refresh(false); },30);
    return out;
  };
  window.renderScreen=renderScreen;
  if(timer)clearInterval(timer);
  timer=setInterval(function(){ refresh(false); },120000);
  window.vitotDataRefresh=function(){ refresh(true); };
})();
