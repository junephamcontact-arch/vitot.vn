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
      DBSALE=["db.sale"], DBKHO=["db.kho"], DBSHIP=["db.ship"], DBNV=["db.nhanvien"],
      HR=["hr.people"], ATT=["hr.attendance"], NOTI=["hr.notifications"],
      REM=["hr.reminders"], ERR=["hr.errors"], SP=["pos.shopee"],
      ALL=["pos.today","pos.shopee","db.tables","db.sale","db.kho","db.ship","db.nhanvien","hr.people","hr.attendance","hr.notifications","hr.reminders","hr.errors","sheets.tabs","drive.files","inbox.pages","shopee.shop","generic.scopes"];
  /* dept:screen -> khóa dữ liệu. Màn không có trong bảng = chưa
     có nguồn cấp, giữ trống Chưa kết nối (ghi rõ trong tài liệu). */
  var SCREEN_KEYS={
    "admin:tong-quan":POS,"admin:doanh-thu-3-luong":POS,"admin:doanh-thu-3-luong-tong":POS,
    "admin:bo-phan-sale":POS.concat(DBSALE),"admin:bo-phan-giao-hang":POS.concat(DBSHIP),"admin:van-don-giam-sat":POS,
    "admin:doi-soat-dvvc":POS,"admin:kiem-soat-ngoai-le":POS,"admin:tong-quan-sale":POS,
    "admin:bao-cao-sale":POS,"admin:kho-so":DBKHO.concat(SH),"admin:de-xuat-nhap":DBKHO.concat(SH),
    "admin:bo-phan-kho":DBKHO.concat(SH),"admin:bo-phan-nhan-su":HR.concat(ATT).concat(DBNV),"admin:nhan-vien-dang-lam":HR.concat(ATT),"admin:nhan-su":HR,"admin:phan-quyen":HR,"admin:giam-sat-cham-cong":ATT.concat(HR),"admin:lich-sale":ATT,"admin:ca-chuan":ATT,"admin:loi-phat":ERR,"admin:nhac-viec":REM,"admin:thong-bao":NOTI,"admin:du-lieu-ket-noi":ALL,"admin:app-ket-noi":ALL,
    "sale:trang-chu":POS.concat(DBSALE),"sale:lich-lam":ATT,"sale:cham-cong":ATT,"sale:nhac-viec":REM,"sale:thong-bao":NOTI,"sale:loi-cua-toi":ERR,"sale:bao-cao-ngay":POS.concat(DBSALE),"sale:kpi-cua-toi":POS.concat(DBSALE),
    "kho:trang-chu":DBKHO.concat(SH),"kho:lich-kho":ATT,"kho:nhac-viec":REM,"kho:thong-bao":NOTI,"kho:loi-cua-toi":ERR,"kho:tra-cuu-ton":DBKHO.concat(SH),"kho:kiem-kho":DBKHO.concat(SH),
    "kho:doi-soat":DBKHO.concat(SH),"kho:nhap-hang":DBKHO.concat(SH),"kho:xuat-hang":DBKHO.concat(SH),
    "vandon:tong-quan-dvvc":POS.concat(DBSHIP),"vandon:nhac-viec":REM,"vandon:thong-bao":NOTI,"vandon:loi-cua-toi":ERR,"vandon:dieu-phoi":POS.concat(DBSHIP),"vandon:doi-soat-cod":POS.concat(DBSHIP),"vandon:giam-sat-ship":POS.concat(DBSHIP),
    "ship:don-cua-toi":POS.concat(DBSHIP),"ship:thong-bao":NOTI,"ship:loi-cua-toi":ERR,"ship:tien-cua-toi":POS.concat(DBSHIP),
    "shopee:tong-quan-shopee":SP,"shopee:don-shopee":SP,"shopee:ban-giao-kho-san":SP,
    "shopee:hoan-huy-san":SP,"shopee:doi-soat-san":SP,
    "ketoan:tong-quan-kiem-soat":POS.concat(DB),"ketoan:thong-bao":NOTI,"ketoan:doi-soat-thu-ngan":POS,
    "ketoan:doi-soat-tien-hang-ngay":POS,"ketoan:kiem-soat-nhap-xuat-kho":DBKHO.concat(SH),
    "ketoan:tra-phi-ship-nha":POS,"ketoan:tong-quan-tong-hop":POS.concat(DB),
    "thungan:tong-quan-thu-tien":POS,"thungan:thong-bao":NOTI,"thungan:cod-ship-nop":POS,
    "thungan:tien-mat-chuyen-khoan":POS,"thungan:doi-soat-cuoi-ngay":POS,"thungan:bao-cao-ca":POS,
    "hcns:tong-quan-nhan-su":HR.concat(ATT).concat(DBNV),"hcns:nhan-su":HR,
    "hcns:cham-cong":ATT.concat(HR),"hcns:lich-lam-viec":ATT,"hcns:thong-bao":NOTI,
    "mkt:tong-quan-ads":POS.concat(["inbox.pages"]),"mkt:lead-ban-giao":["inbox.pages"],
    "quantri:tong-quan-he-thong":ALL,"quantri:app-du-lieu-ket-noi":ALL,
    "quantri:luong-kin-diem-nghen":POS,"quantri:bao-cao-giam-doc":ALL,
    /* v1.191226.15: 8 màn Cài đặt hệ thống Admin nối nguồn sẵn có.
       01 Tài khoản & tổ chức + 02 Vai trò & phân quyền: hr.people
       (Neon Nhân Viên); 03 Bảo mật: nhân sự + chấm công gần nhất
       (không đọc sessions/token); 04 Kết nối do 0386 cấp thật,
       không chèn panel trùng; 05 Nghiệp vụ: Kho + chấm công;
       06 Dữ liệu & sao lưu: mọi khóa; 07 Nhật ký: thông báo/
       nhắc việc/lỗi; 08 Giao diện + cá nhân: chưa nguồn, giữ
       khung chức năng, gỡ hộp trống che màn (cleanupSettings). */
    "admin:cai-dat":HR.concat(DB),
    "admin:cai-dat-tai-khoan":HR,
    "admin:cai-dat-phan-quyen":HR,
    "admin:cai-dat-bao-mat":HR.concat(ATT),
    "admin:cai-dat-nghiep-vu":DBKHO.concat(ATT),
    "admin:cai-dat-du-lieu":ALL,
    "admin:cai-dat-nhat-ky":NOTI.concat(REM).concat(ERR)
  };
  var SETTINGS_SCREENS=["cai-dat","cai-dat-tai-khoan","cai-dat-phan-quyen",
    "cai-dat-bao-mat","cai-dat-ket-noi","cai-dat-nghiep-vu",
    "cai-dat-du-lieu","cai-dat-nhat-ky","cai-dat-giao-dien",
    "cai-dat-ca-nhan"];
  window.VITOT_SCREEN_DATA_KEYS=SCREEN_KEYS;
  var cacheByKeys={}, inflightByKeys={}, timer=null;
  function fmt(n){ return Number(n||0).toLocaleString("vi-VN"); }
  function money(n){ return fmt(n)+"đ"; }
  function screenKey(){
    /* Giám đốc dùng màn Admin, Kế toán tổng hợp dùng màn Kế toán:
       không gộp alias là hai bộ phận này mất panel dữ liệu thật. */
    var dept=state.dept==="giamdoc"?"admin"
      :state.dept==="ketoan-th"?"ketoan":state.dept;
    return dept+":"+state.screen;
  }
  function fetchData(force,keys){
    var keyStr=(keys||[]).join(",");
    var hit=cacheByKeys[keyStr];
    if(!force&&hit&&Date.now()-hit.at<60000)return Promise.resolve(hit.data);
    if(inflightByKeys[keyStr])return inflightByKeys[keyStr];
    var qs=[]; if(force)qs.push("force=1"); if(keyStr)qs.push("keys="+encodeURIComponent(keyStr));
    var p=fetch("/api/data"+(qs.length?"?"+qs.join("&"):""),{credentials:"same-origin"})
      .then(function(r){
        return r.json().catch(function(){return {};}).then(function(j){
          if(!r.ok||!j.ok)throw new Error(j.error||("Máy chủ dữ liệu trả lỗi "+r.status));
          return j;
        });
      })
      .then(function(j){ cacheByKeys[keyStr]={at:Date.now(),data:j};
        delete inflightByKeys[keyStr]; return j; })
      .catch(function(e){ delete inflightByKeys[keyStr]; throw e; });
    inflightByKeys[keyStr]=p;
    return p;
  }
  /* Lỗi/không có dataset không im lặng nữa: hiện panel đích danh
     nguồn lỗi + nút Thử lại ngay trên màn đang mở. */
  function injectError(msg,payload){
    var old=content.querySelector(".vt-data-panel"); if(old)old.remove();
    var srcErr=((payload&&payload.sources)||[]).filter(function(s){return !s.ok;})
      .map(function(s){return s.name+": "+(s.error||"lỗi kết nối");}).join(" · ");
    var panel=document.createElement("section");
    panel.className="panel vt-data-panel vt-data-error";
    panel.innerHTML='<div class="panel-head"><h3>Dữ liệu thật chưa về được</h3>'
      +'<button type="button" class="btn small" data-vt-data-retry="1">Thử lại</button></div>'
      +'<p class="vt-data-note">'+esc(msg||"Chưa lấy được dữ liệu từ nguồn đã kết nối.")
      +(srcErr?"<br>"+esc(srcErr):"")+'</p>';
    var head=content.querySelector(".page-head");
    if(head&&head.parentNode)head.parentNode.insertBefore(panel,head.nextSibling);
    else content.insertBefore(panel,content.firstChild);
    cleanupSettings(false);
    var btn=panel.querySelector("[data-vt-data-retry]");
    if(btn)btn.addEventListener("click",function(){ refresh(true); });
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

  function hrPeopleHTML(v){
    var rows=v.rows||[], byDept=v.byDept||{};
    var deptRows=Object.keys(byDept).sort().map(function(k){
      return '<div class="vt-data-row"><span>'+esc(k)+'</span><b>'+fmt(byDept[k])+' người</b></div>';}).join("");
    var byRole={};
    rows.forEach(function(r){ var k=r.role||"Chưa rõ vai trò"; byRole[k]=(byRole[k]||0)+1; });
    var roleRows=Object.keys(byRole).sort().map(function(k){
      return '<div class="vt-data-row"><span>'+esc(k)+'</span><b>'+fmt(byRole[k])+' người</b></div>';}).join("");
    var people=rows.slice(0,200).map(function(r){
      var search=((r.name||"")+" "+(r.dept||"")+" "+(r.role||"")+" "+(r.status||"")).toLowerCase();
      return '<div class="vt-data-row vt-hr-person" data-hr-dept="'+esc(r.dept||"")
        +'" data-hr-search="'+esc(search)+'"><span><b>'+esc(r.name||r.id)+'</b>'
        +(r.dept?' · '+esc(r.dept):'')+(r.role?' · '+esc(r.role):'')
        +(r.phone?' · '+esc(r.phone):'')+'</span><b>'+esc(r.status||"Đang làm")+'</b></div>';}).join("");
    var deptOpts='<option value="">Tất cả bộ phận</option>'
      +Object.keys(byDept).sort().map(function(k){
        return '<option value="'+esc(k)+'">'+esc(k)+' ('+fmt(byDept[k])+')</option>';}).join("");
    var tools=people?'<div class="vt-hr-tools">'
      +'<input type="search" data-hr-q placeholder="Tìm nhân sự theo tên, vai trò…" aria-label="Tìm nhân sự">'
      +'<select data-hr-dept-filter aria-label="Lọc bộ phận">'+deptOpts+'</select>'
      +'<span data-hr-count>'+fmt(Math.min(rows.length,200))+' người</span></div>'
      +'<p class="vt-hr-none" data-hr-none hidden>Không có nhân sự khớp tìm kiếm / bộ phận đã lọc.</p>':"";
    return '<div class="vt-data-kpis">'
      +'<div class="vt-data-kpi"><span>Nhân sự</span><b>'+fmt(v.total||rows.length)+' người</b><small>Từ bảng nhân sự Neon đã kết nối</small></div>'
      +'<div class="vt-data-kpi"><span>Đang làm</span><b>'+fmt(v.active==null?rows.length:v.active)+' người</b><small>Theo trạng thái hồ sơ</small></div>'
      +'<div class="vt-data-kpi"><span>Bộ phận</span><b>'+fmt(Object.keys(byDept).length)+'</b><small>Nhóm theo bộ phận hồ sơ</small></div></div>'
      +(deptRows?'<h4>Nhân sự theo bộ phận</h4>'+deptRows:"")
      +(state.screen==="cai-dat-phan-quyen"&&roleRows?'<h4>Vai trò trong hệ thống</h4>'+roleRows:"")
      +(people?'<h4>Danh sách nhân sự</h4>'+tools+people:"")
      +(rows.length>200?'<p class="vt-data-note">Hiện 200 người đầu; tổng '+fmt(rows.length)+' người.</p>':"")
      +hrErrorsHTML(v);
  }
  function bindHrTools(panel){
    var q=panel.querySelector("[data-hr-q]"),
        sel=panel.querySelector("[data-hr-dept-filter]"),
        count=panel.querySelector("[data-hr-count]"),
        none=panel.querySelector("[data-hr-none]");
    if(!q||!sel)return;
    function apply(){
      var needle=(q.value||"").trim().toLowerCase(), dept=sel.value, shown=0;
      panel.querySelectorAll(".vt-hr-person").forEach(function(row){
        var ok=(!dept||row.getAttribute("data-hr-dept")===dept)
          &&(!needle||(row.getAttribute("data-hr-search")||"").indexOf(needle)>=0);
        row.style.display=ok?"":"none"; if(ok)shown++;
      });
      if(count)count.textContent=fmt(shown)+" người";
      if(none)none.hidden=shown>0;
    }
    q.addEventListener("input",apply);
    sel.addEventListener("change",apply);
  }
  /* Màn Cài đặt: bỏ hộp Cần chú ý/trống che màn, khôi phục ô tìm.
     Có dữ liệu thật thì hộp trống biến mất; chưa nguồn thì giữ
     khung chức năng, không để hộp 'Chưa kết nối' phủ màn. */
  function cleanupSettings(hasData){
    if(SETTINGS_SCREENS.indexOf(state.screen)<0)return;
    content.querySelectorAll(".attention,.insight").forEach(function(box){
      if(box.querySelector("[data-vt-empty]"))box.remove();
    });
    content.querySelectorAll("[data-vt-empty]").forEach(function(el){
      var panel=el.closest(".panel");
      el.remove();
      if(panel&&!panel.querySelector(".panel-head")
        &&!panel.textContent.trim())panel.remove();
    });
    content.querySelectorAll("input[placeholder]").forEach(function(el){
      if(el.placeholder==="Chưa kết nối dữ liệu")
        el.placeholder="Tìm trong cài đặt…";
    });
    if(hasData){
      content.querySelectorAll(".src-tag,[class*='src-']").forEach(function(el){
        if(el.textContent==="Chưa kết nối dữ liệu")el.remove();
      });
    }
  }
  function hrErrorsHTML(v){
    return (v.errors||[]).map(function(e){
      return '<p class="vt-data-note">Nguồn '+esc(e.table)+' lỗi: '+esc(e.error)+'</p>';}).join("");
  }
  function hrAttendanceHTML(v){
    var rows=v.rows||[];
    var list=rows.slice(0,80).map(function(r){
      return '<div class="vt-data-row"><span><b>'+esc(r.name||r.staffId||"Nhân sự")+'</b>'
        +(r.dept?' · '+esc(r.dept):'')+(r.date?' · '+esc(r.date):'')
        +'</span><b>'+esc([r.checkIn,r.checkOut].filter(Boolean).join(" → ")||r.status||"—")+'</b></div>';}).join("");
    return '<div class="vt-data-kpis">'
      +'<div class="vt-data-kpi"><span>Chấm công hôm nay</span><b>'+fmt(v.today||0)+' lượt</b><small>'+esc(v.todayKey||"")+' · Asia/Bangkok</small></div>'
      +'<div class="vt-data-kpi"><span>Bản ghi gần nhất</span><b>'+fmt(v.total||rows.length)+' lượt</b><small>Từ bảng chấm công Neon</small></div></div>'
      +(list?'<h4>Chấm công / lịch gần nhất</h4>'+list:'<p class="vt-data-note">Bảng chấm công chưa có dòng dữ liệu.</p>')
      +hrErrorsHTML(v);
  }
  function hrListHTML(key,v){
    var rows=v.rows||[], title=key==="hr.notifications"?"Thông báo thật":key==="hr.reminders"?"Nhắc việc thật":"Danh mục lỗi thật";
    var list=rows.slice(0,80).map(function(r){
      var main=r.content||r.title||r.name||r.code||"", sub=r.at||r.due||r.group||"",
          right=r.recipient||r.assignee||(r.fine?money(r.fine):"")||(r.done?"Đã xong":"");
      return '<div class="vt-data-row"><span><b>'+esc(main)+'</b>'+(sub?' · '+esc(sub):'')
        +'</span><b>'+esc(right)+'</b></div>';}).join("");
    return '<div class="vt-data-kpis"><div class="vt-data-kpi"><span>'+title+'</span><b>'
      +fmt(v.total||rows.length)+'</b><small>Từ Neon đã kết nối</small></div></div>'
      +(list||'<p class="vt-data-note">Chưa có dòng dữ liệu.</p>')+hrErrorsHTML(v);
  }
  function shopeeHTML(v){
    var shops=v.shops||[], st=v.byStatus||{}, labels=v.statusLabels||{};
    var stRows=[0,1,8,9,2,3,16,6,5,15].filter(function(k){return st[k];}).map(function(k){
      return '<div class="vt-data-row"><span>'+esc(labels[k]||("Trạng thái "+k))+'</span><b>'+fmt(st[k])+' đơn</b></div>';}).join("");
    var shopRows=shops.map(function(x){
      return '<div class="vt-data-row"><span>'+esc(x.name)+(x.ok?"":" · lỗi: "+esc(x.error||""))
        +'</span><b>'+(x.ok?fmt(x.orders)+" đơn · "+money(x.revenue):"—")+'</b></div>';}).join("");
    var products=(v.productsSample||[]).map(function(n){
      return '<div class="vt-data-row"><span>'+esc(n)+'</span><b>Sản phẩm POS</b></div>';}).join("");
    return '<div class="vt-data-kpis">'
      +'<div class="vt-data-kpi"><span>Doanh thu Shopee hôm nay</span><b>'+money(v.revenue)+'</b><small>Trường Doanh thu POS (total_price), đơn từ Đã xác nhận</small></div>'
      +'<div class="vt-data-kpi"><span>Đơn Shopee hôm nay</span><b>'+fmt(v.orders)+' đơn</b><small>'+esc(v.dateKey||"")+' · Asia/Bangkok</small></div>'
      +'<div class="vt-data-kpi"><span>Sản phẩm POS</span><b>'+fmt(v.productsTotal||0)+'</b><small>Shop VITOT SHOPEE trong Pancake POS</small></div>'
      +'<div class="vt-data-kpi"><span>COD / Trả trước</span><b>'+money(v.cod)+' / '+money(v.prepaid)+'</b><small>Đơn tính doanh thu</small></div></div>'
      +(shopRows?'<h4>Shop Shopee đã kết nối</h4>'+shopRows:"")
      +(stRows?'<h4>Đơn Shopee theo trạng thái</h4>'+stRows:"")
      +(products?'<h4>Sản phẩm mẫu trên POS</h4>'+products:"");
  }
  function genericHTML(key,v){
    var rows=[];
    if(key==="db.tables"||key.indexOf("db.")===0){
      var byGate={};
      (v.tables||[]).forEach(function(t){
        var g=t.connName||v.connName||"Neon";
        if(!byGate[g])byGate[g]={tables:0,rows:0,err:0};
        if(t.ok){byGate[g].tables++;byGate[g].rows+=t.rows||0;}else byGate[g].err++;
      });
      var deptLbl={"db.sale":"Sale","db.kho":"Kho","db.ship":"Ship/Vận đơn","db.nhanvien":"Nhân viên"}[key];
      rows=Object.keys(byGate).sort().map(function(g){
        var x=byGate[g];
        return '<div class="vt-data-row"><span>'+esc(g)+(deptLbl?' · dữ liệu '+deptLbl:'')
          +(x.err?' · '+x.err+' bảng lỗi':'')+'</span><b>'+fmt(x.tables)+' bảng · '
          +fmt(x.rows)+' dòng</b></div>';
      });
      var detail=(v.tables||[]).filter(function(t){return t.ok;}).slice(0,30).map(function(t){
        return '<div class="vt-data-row"><span>'+esc(t.connName||"")+' · '+esc(t.id)
          +'</span><b>'+fmt(t.rows)+' dòng</b></div>';
      }).join("");
      if(detail)rows.push('<h4>Bảng dữ liệu theo cổng</h4>'+detail);
    }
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
  function inject(payload,forKey){
    var key=screenKey(), keys=SCREEN_KEYS[key];
    if(forKey&&forKey!==key)return; /* dữ liệu về chậm, đã chuyển màn */
    if(!keys)return;
    if(!payload||!payload.ok){ injectError("Chưa lấy được dữ liệu từ nguồn đã kết nối.",payload); return; }
    var present=keys.filter(function(k){ return payload.datasets&&payload.datasets[k]; });
    if(!present.length){
      injectError(payload.connected
        ?"Nguồn đã kết nối nhưng chưa cấp dữ liệu cho màn này ("+keys.join(", ")+")."
        :"Chưa có cổng kết nối nào đang chạy cho màn này.",payload);
      return;
    }
    var old=content.querySelector(".vt-data-panel"); if(old)old.remove();
    var srcNames=(payload.sources||[]).filter(function(s){return s.ok;})
      .map(function(s){ return s.name+" · "+(s.scopes||[]).join(", ")
        +(s.ms!=null?" · "+fmt(s.ms)+"ms":"")
        +(s.apiCalls!=null?" · "+fmt(s.apiCalls)+" lượt gọi":"")
        +(s.responseBytes!=null?" · "+fmt(Math.round(s.responseBytes/102.4)/10)+"KB":"")
        +(s.cached?" · đệm":""); }).join(" | ");
    if(payload.metrics)srcNames+=" · tổng "+fmt(payload.metrics.ms)+"ms · "
      +fmt(payload.metrics.apiCalls)+" lượt gọi · "
      +fmt(Math.round((payload.metrics.payloadBytes||0)/102.4)/10)+"KB dữ liệu";
    var body=present.map(function(k){
      var v=payload.datasets[k];
      return k==="pos.today"?posHTML(v,state.dept)
        :k==="pos.shopee"?shopeeHTML(v)
        :k==="hr.people"?hrPeopleHTML(v)
        :k==="hr.attendance"?hrAttendanceHTML(v)
        :(k==="hr.notifications"||k==="hr.reminders"||k==="hr.errors")?hrListHTML(k,v)
        :genericHTML(k,v);
    }).join("");
    var panel=document.createElement("section");
    panel.className="panel vt-data-panel";
    panel.innerHTML='<div class="panel-head"><h3>'+(state.screen==="cai-dat-tai-khoan"?"Nhân sự & tổ chức thật":state.screen==="cai-dat-phan-quyen"?"Vai trò & phân quyền thật":state.dept==="hcns"||/nhan-su|cham-cong|lich/.test(state.screen)?"Dữ liệu nhân sự thật":state.dept==="shopee"?"Dữ liệu Shopee thật":"Dữ liệu thật hôm nay")+'</h3>'
      +'<button type="button" class="btn small" data-vt-data-refresh="1">Làm mới</button></div>'
      +'<p class="vt-data-src">Pancake POS / nguồn đã kết nối · '+esc(srcNames)
      +' · cập nhật '+esc(payload.updatedLabel||"")+'</p>'+body;
    var head=content.querySelector(".page-head");
    if(head&&head.parentNode)head.parentNode.insertBefore(panel,head.nextSibling);
    else content.insertBefore(panel,content.firstChild);
    cleanupSettings(true);
    bindHrTools(panel);
    content.querySelectorAll("[data-vt-empty]").forEach(function(el){
      el.textContent="Dữ liệu thật ở đầu màn hình.";
    });
    /* Nhãn nguồn đầu màn thành nguồn thật */
    content.querySelectorAll(".src-tag,[class*='src-']").forEach(function(el){
      el.textContent="Dữ liệu thật · cập nhật "+(payload.updatedLabel||"");
    });
    var sub=content.querySelector(".page-head .sub,.page-head p");
    if(sub)sub.textContent="Dữ liệu thật · "+srcNames+" · cập nhật "+(payload.updatedLabel||"");
    /* Hero/KPI đầu màn Tổng quan nhận số chính thật */
    var hr=payload.datasets["hr.people"];
    if(hr&&(state.dept==="hcns"||/nhan-su/.test(state.screen))){
      var hn=content.querySelector(".h-num"); if(hn)hn.textContent=fmt(hr.total||0)+" người";
      var hsub=content.querySelector(".h-sub");
      if(hsub)hsub.innerHTML="<span>Nhân sự từ Neon đã kết nối</span>";
    }
    var sp=payload.datasets["pos.shopee"];
    if(sp&&state.dept==="shopee"){
      var sn=content.querySelector(".h-num"); if(sn)sn.textContent=money(sp.revenue);
      var ssub=content.querySelector(".h-sub");
      if(ssub)ssub.innerHTML="<span>Doanh thu Shopee hôm nay · "+fmt(sp.orders)+" đơn</span>";
    }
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
      fetchData(true,present).then(function(j){
        lt.step(2,"Đang cập nhật màn hình");
        inject(j,key);
        lt.done("Đã cập nhật dữ liệu");
      }).catch(function(e){
        btn.disabled=false; btn.textContent="Làm mới";
        lt.error((e&&e.message)||"Chưa lấy được dữ liệu mới từ nguồn đã kết nối.",
          function(){btn.click();});
      });
    });
    window.VITOT_DATA_CONNECTED=true;
  }
  function refresh(force){
    if(!document.body.classList.contains("authed"))return;
    if(!SCREEN_KEYS[screenKey()]){ cleanupSettings(false); return; }
    /* Màn dùng bảng Neon: mở/làm mới là quét lại tất cả bảng,
       bảng thêm sau tự vào lớp dữ liệu không cần tick lại. */
    /* Mở màn/làm mới nền dùng đệm (client 60s + server 3 phút);
       chỉ nút Làm mới/Cập nhật ngay mới kéo tươi + quét bảng mới. */
    var forKey=screenKey();
    fetchData(force,SCREEN_KEYS[forKey]).then(function(j){
      try{inject(j,forKey);}catch(e){
        if(screenKey()===forKey)injectError("Dữ liệu đã về nhưng chưa hiện được trên màn: "+(e&&e.message||e),j);
      }
    }).catch(function(e){
      if(screenKey()===forKey)
        injectError((e&&e.message)||"Chưa lấy được dữ liệu từ nguồn đã kết nối.",null);
    });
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
