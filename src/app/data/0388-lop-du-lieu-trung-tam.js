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
      HR=["hr.people"], ATT=["hr.attendance"], NOTI=["hr.notifications"], HRL=["hr.leave"], HRC=["hr.contracts"], HRP=["hr.payroll"], HRS=["hr.schedule"],
      REM=["hr.reminders"], ERR=["hr.errors"], SP=["pos.shopee"],
      ALL=["pos.today","pos.shopee","ops.today","hr.people","hr.attendance","hr.leave","hr.contracts","hr.payroll","hr.schedule","hr.notifications","hr.reminders","hr.errors","sheets.tabs","drive.files","inbox.pages","shopee.shop","generic.scopes"];
  /* dept:screen -> khóa dữ liệu. Màn không có trong bảng = chưa
     có nguồn cấp, giữ trống Chưa kết nối (ghi rõ trong tài liệu). */
  var SCREEN_KEYS={
    "admin:tong-quan":POS.concat(["ops.today"]),"admin:doanh-thu-3-luong":POS,"admin:doanh-thu-3-luong-tong":POS,
    "admin:bo-phan-sale":POS,"admin:bo-phan-giao-hang":POS,"admin:van-don-giam-sat":POS,
    "admin:doi-soat-dvvc":POS,"admin:kiem-soat-ngoai-le":POS,"admin:tong-quan-sale":POS,
    "admin:bao-cao-sale":POS,"admin:kho-so":POS,"admin:de-xuat-nhap":POS,
    "admin:bo-phan-kho":POS,"admin:bo-phan-nhan-su":HR.concat(ATT),"admin:nhan-vien-dang-lam":HR.concat(ATT),"admin:nhan-su":HR,"admin:phan-quyen":HR,"admin:giam-sat-cham-cong":ATT.concat(HR),"admin:lich-sale":ATT,"admin:ca-chuan":ATT,"admin:loi-phat":ERR,"admin:nhac-viec":REM,"admin:thong-bao":NOTI,"admin:du-lieu-ket-noi":ALL,"admin:app-ket-noi":ALL,
    "sale:trang-chu":POS,"sale:lich-lam":ATT,"sale:cham-cong":ATT,"sale:nhac-viec":REM,"sale:thong-bao":NOTI,"sale:loi-cua-toi":ERR,"sale:bao-cao-ngay":POS,"sale:kpi-cua-toi":POS,
    "kho:trang-chu":POS,"kho:lich-kho":ATT,"kho:nhac-viec":REM,"kho:thong-bao":NOTI,"kho:loi-cua-toi":ERR,"kho:tra-cuu-ton":POS,"kho:kiem-kho":POS,
    "kho:doi-soat":POS,"kho:nhap-hang":POS,"kho:xuat-hang":POS,
    "vandon:tong-quan-dvvc":POS,"vandon:nhac-viec":REM,"vandon:thong-bao":NOTI,"vandon:loi-cua-toi":ERR,"vandon:dieu-phoi":POS,"vandon:doi-soat-cod":POS,"vandon:giam-sat-ship":POS,
    "ship:don-cua-toi":POS,"ship:thong-bao":NOTI,"ship:loi-cua-toi":ERR,"ship:tien-cua-toi":POS,
    "shopee:tong-quan-shopee":SP,"shopee:don-shopee":SP,"shopee:ban-giao-kho-san":SP,
    "shopee:hoan-huy-san":SP,"shopee:doi-soat-san":SP,
    "ketoan:tong-quan-kiem-soat":POS,"ketoan:thong-bao":NOTI,"ketoan:doi-soat-thu-ngan":POS,
    "ketoan:doi-soat-tien-hang-ngay":POS,"ketoan:kiem-soat-nhap-xuat-kho":POS,
    "ketoan:tra-phi-ship-nha":POS,"ketoan:tong-quan-tong-hop":POS,
    "thungan:tong-quan-thu-tien":POS,"thungan:thong-bao":NOTI,"thungan:cod-ship-nop":POS,
    "thungan:tien-mat-chuyen-khoan":POS,"thungan:doi-soat-cuoi-ngay":POS,"thungan:bao-cao-ca":POS,
    "hcns:tong-quan-nhan-su":HR.concat(ATT,HRL,HRC),"hcns:nhan-su":HR.concat(HRC),
    "hcns:cham-cong":ATT.concat(HR,HRP),"hcns:lich-lam-viec":HRS.concat(HR,HRL),"hcns:nghi-phep":HRL.concat(HR),"hcns:hop-dong":HRC.concat(HR),"hcns:luong":HRP.concat(HR,ATT),"hcns:nhac-viec":REM,"hcns:thong-bao":NOTI,
    "admin:nghi-phep":HRL.concat(HR),"admin:hop-dong":HRC.concat(HR),"admin:luong":HRP.concat(HR,ATT),"admin:ca-chuan":HRS.concat(HR,ATT),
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
    "admin:cai-dat":HR.concat(ATT).concat(["ops.today"]),
    "admin:cai-dat-tai-khoan":HR,
    "admin:cai-dat-phan-quyen":HR,
    
    
    "admin:cai-dat-du-lieu":["ops.today"],
    
  };
  var SETTINGS_SCREENS=["cai-dat","cai-dat-tai-khoan","cai-dat-phan-quyen",
    "cai-dat-bao-mat","cai-dat-ket-noi","cai-dat-nghiep-vu",
    "cai-dat-du-lieu","cai-dat-nhat-ky","cai-dat-giao-dien",
    "cai-dat-ca-nhan"];
  window.VITOT_SCREEN_DATA_KEYS=SCREEN_KEYS;
  /* v21: ánh xạ theo quy tắc hệ thống, không vá từng màn.
     Màn menu nào cũng có khóa nguồn hoặc trạng thái khung rõ:
     màn chung theo tên, màn nghiệp vụ theo bộ phận, alias
     giamdoc->admin / ketoan-th->ketoan nhất quán. */
  function keysForScreen(){
    var dept=state.dept==="giamdoc"?"admin"
      :state.dept==="ketoan-th"?"ketoan":state.dept;
    var scr=state.screen||"", key=dept+":"+scr;
    if(SCREEN_KEYS[key])return SCREEN_KEYS[key].slice();
    if(["cai-dat-ket-noi","cai-dat-giao-dien","cai-dat-ca-nhan"].indexOf(scr)>=0)
      return null; /* 0386/0390 cấp khung chức năng */
    if(scr==="cai-dat-bao-mat")return HR.concat(ATT);
    if(scr==="cai-dat-nghiep-vu")return DBKHO.concat(ATT);
    if(scr==="cai-dat-nhat-ky")return NOTI.concat(REM,ERR);
    if(/thong-bao/.test(scr))return NOTI.slice();
    if(/nhac-viec/.test(scr))return REM.slice();
    if(/loi/.test(scr))return ERR.slice();
    if(/cham-cong|giam-sat-cham/.test(scr))return ATT.slice();
    if(/lich|ca-chuan/.test(scr))return HRS.concat(ATT);
    if(/nghi-phep|don-tu/.test(scr))return HRL.slice();
    if(/hop-dong/.test(scr))return HRC.slice();
    if(/luong/.test(scr)&&scr!=="cay-luong-kin"&&scr!=="luong-thuong-phat"&&scr!=="luong-kin-diem-nghen")return dept==="quantri"?POS.slice():HRP.slice();
    if(/nhan-su|nhan-vien|phan-quyen|tai-khoan/.test(scr))
      return (dept==="admin"||dept==="hcns"||dept==="quantri")
        ?HR.slice():ATT.concat(NOTI);
    if(/quy-trinh/.test(scr))return []; /* khung quy trình, không nguồn số */
    /* Hub cây chức năng Admin/Giám đốc + tiện ích chung mọi dept */
    if(scr==="cay-luong-kin"||scr==="cay-van-hanh")
      return (dept==="admin"||dept==="quantri")
        ?["ops.today"].concat(NOTI,REM):NOTI.concat(REM);
    if(scr==="kd-sale"||scr==="tong-quan-sale"||scr==="bao-cao-sale")
      return POS.concat(DBSALE,["inbox.pages"]);
    if(scr==="marketing")return ["inbox.pages"].concat(POS);
    if(scr==="san-tmdt")return SP.concat(["shopee.shop"]);
    if(scr==="vh-kho")return POS.concat(DBKHO,SH);
    if(scr==="vh-van-don"||scr==="vh-ship")return POS.concat(DBSHIP);
    if(scr==="hcns-nhan-su"||scr==="luong-thuong-phat")
      return HR.concat(ATT,HRL,HRC,HRP);
    if(scr==="ke-toan")return POS.concat(DB,DBKHO,SH);
    if(scr==="thu-ngan")return POS.concat(SH);
    if(scr==="tong-quan-he-thong"||scr==="bao-cao-nghiem-thu"
      ||scr==="app-du-lieu-ket-noi"||scr==="luong-kin-diem-nghen")
      return ALL.slice();
    if(/cham-cong-ca-nhan/.test(scr))return ATT.slice();
    if(/lich-lam-viec/.test(scr))return HRS.concat(ATT);
    if(/de-xuat|phe-duyet|danh-gia|theo-doi|cai-tien|van-de/.test(scr))
      return NOTI.concat(REM);
    var byDept={
      sale:POS.concat(DBSALE,["inbox.pages"]),
      kho:POS.concat(DBKHO,SH),
      vandon:POS.concat(DBSHIP),ship:POS.concat(DBSHIP),
      thungan:POS.concat(SH),
      ketoan:POS.concat(DB,DBKHO,SH),
      hcns:HR.concat(ATT,DBNV),
      mkt:["inbox.pages"].concat(POS,SH),
      shopee:SP.concat(["shopee.shop"],SH),
      quantri:ALL.slice(),admin:POS.concat(["ops.today"])
    };
    return (byDept[dept]||POS).slice();
  }
  window.vitotScreenKeys=keysForScreen;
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
    /* June 20:43 19/12: giảm gọi nguồn — đệm client 15 phút,
       chỉ lấy khi mở màn sau đệm hoặc bấm Làm mới thủ công. */
    if(!force&&hit&&Date.now()-hit.at<900000)return Promise.resolve(hit.data);
    if(inflightByKeys[keyStr])return inflightByKeys[keyStr];
    var qs=[]; if(force)qs.push("force=1"); if(keyStr)qs.push("keys="+encodeURIComponent(keyStr));
    var url="/api/data"+(qs.length?"?"+qs.join("&"):"");
    var p=(window.vitotApiFetch?window.vitotApiFetch(url)
      :fetch(url,{credentials:"same-origin"}).then(function(r){
        return r.json().catch(function(){return {};}).then(function(j){
          if(!r.ok||!j.ok)throw new Error(j.error||("Máy chủ dữ liệu trả lỗi "+r.status));
          return j;
        });
      }))
      .then(function(j){
        /* v21: không đệm kết quả toàn dataset thiếu/rỗng-lỗi. */
        var ds=j.datasets||{}, useful=Object.keys(ds).some(function(k){
          var v=ds[k]; if(!v||v.missing)return false;
          return (v.rows&&v.rows.length)||(v.tabs&&v.tabs.length)
            ||(v.files&&v.files.length)||(v.pages&&v.pages.length)
            ||Number(v.orders)>0||Number(v.total)>0
            ||Number(v.tableCount)>0||Number(v.totalRows)>0
            ||(v.byShop&&v.byShop.length)||(v.scopes&&v.scopes.length);
        });
        if(useful)cacheByKeys[keyStr]={at:Date.now(),data:j};
        else delete cacheByKeys[keyStr];
        delete inflightByKeys[keyStr]; return j; })
      .catch(function(e){ delete inflightByKeys[keyStr]; throw e; });
    inflightByKeys[keyStr]=p;
    return p;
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
  function cleanupSettings(hasData){
    if(SETTINGS_SCREENS.indexOf(state.screen)<0)return;
    /* Màn Cài đặt không có hộp Cần chú ý trong form mẫu. */
    content.querySelectorAll(".attention,.insight").forEach(function(box){
      box.remove();
    });
    content.querySelectorAll("[data-vt-empty]").forEach(function(el){
      var panel=el.closest(".panel");
      el.remove();
      if(panel&&!panel.querySelector(".panel-head,.set-head")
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
  /* ---------- v1.191226.17: đổ đúng form mẫu, không panel thô ----------
     Số thật vào đúng ô KPI (.kpi .num/.sub theo nhãn), hero,
     bảng đúng cột mẫu (theo tiêu đề cột), biểu đồ khung mẫu,
     thân panel mẫu theo tiêu đề panel. Thiếu trường nguồn thì
     giữ "—" kèm lý do ở phụ đề, không bịa số. Chỉ còn nhãn
     nguồn nhỏ (giờ cập nhật · ms · lượt gọi · KB) + Làm mới. */
  function norm(t){
    return String(t||"").toLowerCase().normalize("NFD")
      .replace(/[\u0300-\u036f]/g,"").replace(/đ/g,"d");
  }
  function srcBarHTML(payload,errMsg,note){
    var srcs=(payload&&payload.sources)||[];
    var ok=srcs.filter(function(x){return x.ok;});
    var bad=srcs.filter(function(x){return !x.ok;});
    var names=ok.map(function(x){
      return x.name+(x.ms!=null?" · "+fmt(x.ms)+"ms":"")
        +(x.apiCalls!=null?" · "+fmt(x.apiCalls)+" lượt gọi":"")
        +(x.responseBytes!=null?" · "+fmt(Math.round(x.responseBytes/102.4)/10)+"KB":"")
        +(x.cached?" · đệm":"");
    }).join(" | ");
    var m=payload&&payload.metrics;
    var total=m?" · tổng "+fmt(m.ms)+"ms · "+fmt(m.apiCalls)+" lượt gọi · "
      +fmt(Math.round((m.payloadBytes||0)/102.4)/10)+"KB":"";
    var err=errMsg||bad.map(function(x){
      return x.name+": "+(x.error||"lỗi kết nối");}).join(" · ");
    return '<span class="vt-src-txt'+(err?" vt-src-err":"")+'">'
      +(err?"Dữ liệu thật chưa về được: "+esc(err)
        :"Dữ liệu thật · "+esc(names||"nguồn đã kết nối")+esc(total)
          +" · cập nhật "+esc((payload&&payload.updatedLabel)||"")
          +(note?" · "+esc(note):""))
      +'</span><button type="button" class="btn small" data-vt-data-refresh="1">'
      +(err?"Thử lại":"Làm mới")+'</button>';
  }
  function showSrcBar(payload,errMsg,note){
    var old=content.querySelector(".vt-data-panel"); if(old)old.remove();
    var bar=content.querySelector(".vt-src-bar");
    if(!bar){
      bar=document.createElement("div");
      bar.className="vt-src-bar";
      var head=content.querySelector(".page-head");
      if(head&&head.parentNode)head.parentNode.insertBefore(bar,head.nextSibling);
      else content.insertBefore(bar,content.firstChild);
    }
    bar.innerHTML=srcBarHTML(payload,errMsg,note);
    var btn=bar.querySelector("[data-vt-data-refresh]");
    if(btn)btn.addEventListener("click",function(){
      btn.disabled=true; btn.textContent="Đang tải…";
      var keys=keysForScreen()||[];
      var srcs=((payload&&payload.sources)||[]).map(function(x){return x.name;});
      var lt=(window.vitotLoading&&window.vitotLoading.task)
        ?window.vitotLoading.task("Đang làm mới dữ liệu…",
          ["Đang kết nối các nguồn đã gắn",
           "Đang lấy dữ liệu "+(srcs.length?srcs.join(", "):"nguồn đã kết nối"),
           "Đang cập nhật màn hình"])
        :{step:function(){},done:function(){},error:function(){}};
      fetchData(true,keys).then(function(j){
        lt.step(2,"Đang cập nhật màn hình");
        inject(j,screenKey());
        lt.done("Đã cập nhật dữ liệu");
      }).catch(function(e){
        btn.disabled=false; btn.textContent="Thử lại";
        lt.error((e&&e.message)||"Chưa lấy được dữ liệu mới từ nguồn đã kết nối.",
          function(){btn.click();});
      });
    });
    return bar;
  }
  function injectError(msg,payload){
    showSrcBar(payload,msg||"Chưa lấy được dữ liệu từ nguồn đã kết nối.");
    cleanupSettings(false);
  }
  /* Từ điển số thật theo nhãn KPI mẫu. Trả {v,sub} hoặc null
     (null = chưa có trường nguồn, giữ — kèm lý do). */
  function metricFor(label,ds,wf){
    var L=norm(label), pos=ds["pos.today"], sp=ds["pos.shopee"],
        hr=ds["hr.people"], att=ds["hr.attendance"],
        noti=ds["hr.notifications"], rem=ds["hr.reminders"],
        err=ds["hr.errors"], ops=ds["ops.today"];
    var shop=(state.dept==="shopee"&&sp)?sp:pos;
    var st=(shop&&shop.byStatus)||{};
    function has(){ return Array.prototype.slice.call(arguments)
      .some(function(k){return L.indexOf(k)>=0;}); }
    if(has("lead","bao cao","kpi","canh bao ton","lech ton","hop dong","chua vao","chua dat pin","tien san lech"))return null;
    if(has("cho kho dong")&&shop)return{v:fmt((st[1]||0)+(st[8]||0))+" đơn",
      sub:"Đã xác nhận + đang đóng hàng hôm nay"};
    if(has("doanh thu")&&shop)return{v:money(shop.revenue),
      sub:fmt(shop.orders)+" đơn hôm nay · trường Doanh thu POS"};
    if(has("cod chua thu","chua thu","cod cho thu")&&(shop||wf))
      return{v:money(Math.max(0,(shop?shop.cod:0)-((wf&&wf.codCollected)||0))),
        sub:"COD POS hôm nay trừ COD thu ngân đã nhận"};
    if(has("cod da thu","da nop","da thu tien","cod da nop")&&wf)
      return{v:money(wf.codCollected),sub:"Thu ngân đã nhận COD"};
    if(has("cod")&&shop)return{v:money(shop.cod),
      sub:"COD đơn tính doanh thu hôm nay"};
    if(has("tra truoc","chuyen khoan")&&shop)return{v:money(shop.prepaid),
      sub:"Trả trước đơn tính doanh thu hôm nay"};
    if(has("phieu cho can","cho can","phieu can")&&wf)
      return{v:fmt(wf.weighWaiting)+" phiếu",sub:"Sale đã tạo, chờ Kho cân"};
    if(has("da can")&&wf)return{v:fmt(wf.weighDone)+" phiếu",sub:"Kho đã cân xong"};
    if(has("cho duyet","de xuat")&&wf)
      return{v:fmt(wf.proposalsWaiting),sub:"Đề xuất chờ duyệt"};
    if(has("don tu","nghi phep")&&wf)
      return{v:fmt(wf.leavesWaiting),sub:"Đơn từ chờ duyệt"};
    if(has("dang online")&&att)return{v:fmt(att.today||0)+" lượt",
      sub:"Chấm công hôm nay (chưa có nguồn online thật)"};
    if(has("cham cong")&&att)return{v:fmt(att.today||0)+" lượt",
      sub:"Chấm công hôm nay · Asia/Bangkok"};
    if(has("nhan su","nhan vien","tong nguoi")&&hr)
      return{v:fmt(hr.total||0)+" người",sub:"Từ Neon Nhân Viên đã kết nối"};
    if(has("dang lam")&&hr)return{v:fmt(hr.active||0)+" người",
      sub:"Theo trạng thái hồ sơ"};
    if(has("bo phan")&&hr)return{v:fmt(Object.keys(hr.byDept||{}).length),
      sub:"Bộ phận có nhân sự"};
    if(has("thong bao")&&noti)return{v:fmt(noti.total||0),sub:"Thông báo thật từ Neon"};
    if(has("nhac viec")&&rem)return{v:fmt(rem.total||0),sub:"Nhắc việc thật từ Neon"};
    if(has("loi")&&err)return{v:fmt(err.total||0),sub:"Danh mục lỗi thật từ Neon"};
    if(has("san pham")&&sp)return{v:fmt(sp.productsTotal||0),
      sub:"Sản phẩm shop VITOT SHOPEE trên POS"};
    if(has("shop")&&pos)return{v:fmt((pos.byShop||[]).filter(function(x){return x.ok;}).length),
      sub:"Shop POS đang đồng bộ"};
    if(has("thao tac")&&ops)return{v:fmt(ops.workflow.actionsToday),
      sub:"Thao tác workflow hôm nay"};
    var statusMap=[["dang dong",8],["cho chuyen",9],["da gui",2],
      ["dang giao",2],["da nhan",3],["da thu",16],["da xac nhan",1],
      ["huy",6],["hoan",5],["don moi",0],["moi",0]];
    for(var i=0;i<statusMap.length;i++){
      if(L.indexOf(statusMap[i][0])>=0&&shop)
        return{v:fmt(st[statusMap[i][1]]||0)+" đơn",
          sub:"Đơn POS hôm nay theo trạng thái"};
    }
    if(has("don")&&shop)return{v:fmt(shop.orders)+" đơn",
      sub:"Đơn POS hôm nay · Asia/Bangkok"};
    return null;
  }
  function fillKpis(ds,wf){
    content.querySelectorAll(".kpi").forEach(function(card){
      var lbl=card.querySelector(".lbl"), num=card.querySelector(".num"),
          sub=card.querySelector(".sub");
      if(!lbl||!num)return;
      var m=metricFor(lbl.textContent,ds,wf);
      if(m){ num.textContent=m.v; if(sub)sub.textContent=m.sub; }
      else if(sub&&/Chưa kết nối/.test(sub.textContent))
        sub.textContent="Chưa có trường nguồn cho chỉ số này";
    });
    content.querySelectorAll(".ps").forEach(function(card){
      var b=card.querySelector(":scope > b"), lbl=card.querySelector(".ps-lbl,.lbl,span");
      if(!b||!lbl)return;
      var m=metricFor(lbl.textContent,ds,wf);
      if(m)b.textContent=m.v;
    });
  }
  function rowsFor(kind,ds){
    var pos=ds["pos.today"], sp=ds["pos.shopee"], hr=ds["hr.people"],
        att=ds["hr.attendance"], noti=ds["hr.notifications"],
        rem=ds["hr.reminders"], err=ds["hr.errors"];
    if(kind==="people"&&hr)return (hr.rows||[]).map(function(r){
      return{name:r.name||r.id,dept:r.dept||"—",role:r.role||"—",
        phone:r.phone||"—",status:r.status||"Đang làm"};});
    if(kind==="dept"&&hr)return Object.keys(hr.byDept||{}).sort()
      .map(function(k){return{name:k,count:hr.byDept[k]};});
    if(kind==="attendance"&&att)return (att.rows||[]).map(function(r){
      return{name:r.name||r.staffId||"Nhân sự",dept:r.dept||"—",
        date:r.date||"—",time:[r.checkIn,r.checkOut].filter(Boolean).join(" → ")||"—",
        status:r.status||"—"};});
    if(kind==="shop"&&pos)return (pos.byShop||[]).map(function(x){
      return{name:x.name,orders:x.ok?fmt(x.orders):"—",
        revenue:x.ok?money(x.revenue):"Lỗi: "+(x.error||"")};});
    if(kind==="status"){
      var shop=(state.dept==="shopee"&&sp)?sp:pos;
      if(!shop)return[];
      var st=shop.byStatus||{}, labels=shop.statusLabels||{};
      return [0,1,8,9,2,3,16,6,5,15].filter(function(k){return st[k];})
        .map(function(k){return{name:labels[k]||("Trạng thái "+k),
          count:st[k]};});
    }
    if(kind==="hour"&&pos)return (pos.byHour||[])
      .filter(function(x){return x.orders>0;})
      .map(function(x){return{name:x.hour+"h",count:x.orders,
        revenue:money(x.revenue)};});
    if(kind==="products"&&sp)return (sp.productsSample||[])
      .map(function(n){return{name:n};});
    var list=kind==="notifications"?noti:kind==="reminders"?rem:
      kind==="errors"?err:null;
    if(list)return (list.rows||[]).map(function(r){
      return{name:r.content||r.title||r.name||r.code||"",
        at:r.at||r.due||r.group||"",
        who:r.recipient||r.assignee||(r.fine?money(r.fine):"")||""};});
    return[];
  }
  function kindForText(t){
    var L=norm(t);
    if(/nhan su|nhan vien|ho ten|tai khoan/.test(L))return"people";
    if(/cham cong|gio vao|vao ca/.test(L))return"attendance";
    if(/bo phan/.test(L))return"dept";
    if(/shop/.test(L))return"shop";
    if(/trang thai/.test(L))return"status";
    if(/theo gio|khung gio/.test(L))return"hour";
    if(/san pham/.test(L))return"products";
    if(/thong bao/.test(L))return"notifications";
    if(/nhac viec/.test(L))return"reminders";
    if(/loi|phat/.test(L))return"errors";
    if(/doanh thu|don hang|don theo/.test(L))return"status";
    return"";
  }
  function cellFor(header,row){
    var H=norm(header);
    if(/nhan vien|ho ten|ten|noi dung|shop|trang thai|bo phan|san pham|gio|loi/.test(H))
      return row.name!=null?row.name:"—";
    if(/doanh thu|tien|cod/.test(H))return row.revenue!=null?row.revenue:"—";
    if(/don|so luong|nguoi|count|tong/.test(H))
      return row.orders!=null?row.orders:row.count!=null?fmt(row.count):"—";
    if(/vai tro|chuc/.test(H))return row.role||"—";
    if(/sdt|dien thoai/.test(H))return row.phone||"—";
    if(/trang thai|tinh trang/.test(H))return row.status||"—";
    if(/ngay/.test(H))return row.date||row.at||"—";
    if(/gio|thoi gian/.test(H))return row.time||row.at||"—";
    if(/nguoi nhan|phu trach/.test(H))return row.who||"—";
    return"—";
  }
  function fillTables(ds){
    content.querySelectorAll("table").forEach(function(tb){
      if(tb.classList.contains("week-table"))return;
      var ths=Array.prototype.map.call(
        tb.querySelectorAll("thead th"),function(th){return th.textContent;});
      if(!ths.length)return;
      var kind=kindForText(ths.join(" "));
      if(!kind){
        var panel=tb.closest(".panel");
        var title=panel&&panel.querySelector(".panel-head h3,.set-head h3");
        kind=title?kindForText(title.textContent):"";
      }
      var rows=kind?rowsFor(kind,ds):[];
      var body=tb.querySelector("tbody");
      if(!body||!rows.length)return;
      body.innerHTML=rows.slice(0,100).map(function(r){
        return"<tr>"+ths.map(function(h){
          return"<td>"+esc(cellFor(h,r))+"</td>";}).join("")+"</tr>";
      }).join("");
    });
  }
  function barsHTML(rows){
    var max=Math.max.apply(null,rows.map(function(r){
      return Number(r.count)||0;}).concat([1]));
    return rows.map(function(r){
      return '<div class="vt-data-bar"><span>'+esc(r.name)+'</span>'
        +'<i style="width:'+Math.max(4,Math.round((Number(r.count)||0)/max*100))
        +'%"></i><b>'+fmt(r.count)+'</b></div>';
    }).join("");
  }
  function fillPanelsAndCharts(ds){
    content.querySelectorAll(".panel").forEach(function(panel){
      if(panel.classList.contains("set-panel")
        ||panel.classList.contains("func-panel")
        ||panel.classList.contains("vt-workflow-panel")
        ||panel.classList.contains("vt-conn-card")
        ||panel.classList.contains("vt-conn-form-panel")
        ||panel.classList.contains("vt-shopee-schedule")
        ||panel.classList.contains("vt-ops-panel"))return;
      var titleEl=panel.querySelector(".panel-head h3,.set-head h3");
      var title=titleEl?titleEl.textContent:"";
      var kind=kindForText(title);
      /* Biểu đồ khung mẫu: vẽ cột đúng dạng trong khung */
      panel.querySelectorAll(".vt-chart-frame").forEach(function(frame){
        var rows=kind==="dept"?rowsFor("dept",ds)
          :kind==="hour"?rowsFor("hour",ds):rowsFor("status",ds);
        if(rows.length)frame.innerHTML=barsHTML(rows);
      });
      if(panel.querySelector("table"))return; /* bảng đã điền đúng cột */
      var empty=panel.querySelector("[data-vt-empty]");
      if(!empty||!kind)return;
      var rows=rowsFor(kind,ds);
      if(!rows.length)return;
      var body=empty.closest(".acc-body")||empty.parentNode;
      if(kind==="people"&&ds["hr.people"]){
        body.innerHTML=hrPeopleHTML(ds["hr.people"]);
        bindHrTools(body);
      }else if(kind==="attendance"&&ds["hr.attendance"]){
        body.innerHTML=hrAttendanceHTML(ds["hr.attendance"]);
      }else if(kind==="notifications"||kind==="reminders"||kind==="errors"){
        body.innerHTML=hrListHTML("hr."+kind,ds["hr."+kind]||{rows:[]});
      }else{
        body.innerHTML=rows.slice(0,50).map(function(r){
          var right=r.revenue!=null?r.revenue
            :r.count!=null?fmt(r.count):r.status||"";
          return '<div class="vt-data-row"><span>'+esc(r.name)
            +'</span><b>'+esc(right)+'</b></div>';
        }).join("");
      }
    });
    /* Biểu đồ ngoài panel */
    content.querySelectorAll(".vt-chart-frame").forEach(function(frame){
      if(frame.closest(".panel"))return;
      var rows=rowsFor("hour",ds);
      if(rows.length)frame.innerHTML=barsHTML(rows);
    });
  }
  /* Panel đo hoạt động hệ thống hôm nay — chỉ Admin Tổng quan /
     Cài đặt dữ liệu, gọn, số thật, không danh sách bảng thô. */
  function opsPanelHTML(ops,payload){
    var deptLbl={sale:"Sale",kho:"Kho",vandon:"Vận đơn",ship:"Ship",
      thungan:"Thu ngân",ketoan:"Kế toán","ketoan-th":"Kế toán tổng hợp",
      hcns:"HCNS",admin:"Admin",giamdoc:"Giám đốc",shopee:"Shopee",
      mkt:"MKT",quantri:"Quản trị",khac:"Khác"};
    var shopRows=ops.pos?(ops.pos.byShop||[]).map(function(x){
      return '<div class="vt-data-row"><span>'+esc(x.name)
        +(x.ok?"":" · lỗi: "+esc(x.error))+'</span><b>'
        +(x.ok?fmt(x.orders)+" đơn · "+money(x.revenue):"—")+'</b></div>';
    }).join(""):'<p class="vt-data-note">Chưa có dữ liệu POS hôm nay.</p>';
    var deptRows=Object.keys(ops.workflow.byDept||{}).sort().map(function(d){
      return '<div class="vt-data-row"><span>'+esc(deptLbl[d]||d)
        +'</span><b>'+fmt(ops.workflow.byDept[d])+' thao tác</b></div>';
    }).join("")||'<p class="vt-data-note">Chưa có thao tác workflow hôm nay.</p>';
    var srcRows=((payload&&payload.sources)||[]).map(function(x){
      return '<div class="vt-data-row"><span>'+esc(x.name)
        +(x.ok?"":" · lỗi: "+esc(x.error||""))+'</span><b>'
        +(x.ms!=null?fmt(x.ms)+"ms":"—")
        +(x.apiCalls!=null?" · "+fmt(x.apiCalls)+" lượt gọi":"")
        +(x.responseBytes!=null?" · "+fmt(Math.round(x.responseBytes/102.4)/10)+"KB":"")
        +(x.cached?" · đệm":"")+'</b></div>';
    }).join("");
    var errRows=(ops.sourceErrors||[]).map(function(x){
      return '<div class="vt-data-row"><span>'+esc(x.name)
        +'</span><b>'+esc(x.error)+'</b></div>';
    }).join("")+(ops.auditErrorsToday||[]).map(function(x){
      return '<div class="vt-data-row"><span>'+esc(x.action)
        +(x.name?" · "+esc(x.name):"")+'</span><b>'+esc(x.detail)+'</b></div>';
    }).join("");
    var lr=ops.shopee.lastRun;
    return '<div class="panel-head"><h3>Hoạt động hệ thống hôm nay</h3>'
      +'<small>'+esc(ops.dateKey)+' · Asia/Bangkok</small></div>'
      +'<div class="vt-data-kpis">'
      +'<div class="vt-data-kpi"><span>Doanh thu POS hôm nay</span><b>'
      +(ops.pos?money(ops.pos.revenue):"—")
      +'</b><small>Trường Doanh thu POS, đơn từ Đã xác nhận</small></div>'
      +'<div class="vt-data-kpi"><span>Đơn POS hôm nay</span><b>'
      +(ops.pos?fmt(ops.pos.orders)+" đơn":"—")
      +'</b><small>Shop đã kết nối</small></div>'
      +'<div class="vt-data-kpi"><span>Thao tác workflow hôm nay</span><b>'
      +fmt(ops.workflow.actionsToday)
      +'</b><small>'+fmt(ops.workflow.ordersToday)+' đơn workflow tạo hôm nay</small></div>'
      +'<div class="vt-data-kpi"><span>Chấm công hôm nay</span><b>'
      +fmt(ops.attendance.workflowToday)+' lượt</b><small>Vào '
      +fmt(ops.attendance.inToday)+' · Ra '+fmt(ops.attendance.outToday)
      +(ops.attendance.neonToday!=null
        ?' · Neon '+fmt(ops.attendance.neonToday)+' lượt':"")
      +'</small></div></div>'
      +'<h4>POS theo shop hôm nay</h4>'+shopRows
      +'<h4>Thao tác workflow theo bộ phận hôm nay</h4>'+deptRows
      +'<div class="vt-data-row"><span>Cập nhật Shopee gần nhất</span><b>'
      +(lr?esc(lr.at||"")+" · "+(lr.ok?"thành công":"lỗi")+" · "+esc(lr.message)
        :"Chưa chạy")+'</b></div>'
      +'<div class="vt-data-row"><span>Lịch cập nhật Shopee</span><b>'
      +(ops.shopee.enabled?esc(ops.shopee.time)+" hằng ngày":"Đã tắt")
      +'</b></div>'
      +(srcRows?'<h4>Đo từng nguồn</h4>'+srcRows:"")
      +'<h4>Lỗi nguồn hôm nay</h4>'
      +(errRows||'<p class="vt-data-note">Không có lỗi nguồn hôm nay.</p>');
  }
  function fillForm(payload,ds){
    var wf=payload.workflow||null;
    fillKpis(ds,wf);
    fillTables(ds);
    fillPanelsAndCharts(ds);
    var hr=ds["hr.people"], sp=ds["pos.shopee"], pos=ds["pos.today"];
    var hn=content.querySelector(".h-num"), hsub=content.querySelector(".h-sub");
    if(hn&&state.dept==="shopee"&&sp){
      hn.textContent=money(sp.revenue);
      if(hsub)hsub.innerHTML="<span>Doanh thu Shopee hôm nay · "+fmt(sp.orders)+" đơn</span>";
    }else if(hn&&(state.screen==="tong-quan"||state.screen==="trang-chu")&&pos){
      hn.textContent=money(pos.revenue);
      if(hsub)hsub.innerHTML="<span>Doanh thu hôm nay · "+fmt(pos.orders)+" đơn</span>";
    }else if(hn&&hr&&(state.dept==="hcns"||/nhan-su/.test(state.screen))){
      hn.textContent=fmt(hr.total||0)+" người";
      if(hsub)hsub.innerHTML="<span>Nhân sự từ Neon đã kết nối</span>";
    }
    /* Đầu panel màn con Cài đặt: số thật thay 0 demo đã scrub */
    if(hr&&(state.screen==="cai-dat-tai-khoan"
        ||state.screen==="cai-dat-phan-quyen")){
      var sum=content.querySelector(".set-panel .set-sum");
      if(sum)sum.textContent=fmt(hr.total||0)+" tài khoản · "
        +fmt(Object.keys(hr.byDept||{}).length)+" bộ phận có nhân sự";
      var pill=content.querySelector(".set-panel .set-head .pill");
      if(pill)pill.textContent=fmt(hr.total||0)+" người";
    }
    /* Huy hiệu 8 thẻ Cài đặt: số thật, không 0 demo */
    if(state.screen==="cai-dat"){
      var opsB=ds["ops.today"], attB=ds["hr.attendance"];
      var okSrc=(payload.sources||[]).filter(function(x){return x.ok;}).length;
      var errSrc=(payload.sources||[]).filter(function(x){return !x.ok;}).length;
      var badgeMap={
        "Tài khoản & tổ chức":hr?fmt(hr.total||0)+" tài khoản":null,
        "Vai trò & phân quyền":hr?fmt(Object.keys((hr.rows||[]).reduce(function(a,r){a[r.role||"—"]=1;return a;},{})).length)+" vai trò":null,
        "Bảo mật & thiết bị":attB?fmt(attB.today||0)+" chấm công hôm nay":null,
        "Kết nối & đồng bộ":errSrc?errSrc+" cổng lỗi":okSrc+" cổng đang chạy",
        "Cấu hình nghiệp vụ":wf?fmt(wf.weighWaiting||0)+" phiếu chờ cân":null,
        "Dữ liệu & sao lưu":okSrc+" nguồn đã nối",
        "Nhật ký & giám sát":opsB?fmt(opsB.workflow.actionsToday)+" thao tác hôm nay":null
      };
      content.querySelectorAll(".vt-set-row").forEach(function(row){
        var titleEl=row.querySelector(".vt-set-main b");
        var pill=row.querySelector(".pill");
        if(!titleEl||!pill)return;
        var v=badgeMap[titleEl.textContent.trim()];
        if(v){ pill.textContent=v;
          pill.className="pill "+(/lỗi/.test(v)?"red":"green"); }
      });
    }
    /* Panel đo hôm nay chỉ ở Admin Tổng quan / Cài đặt dữ liệu */
    var oldOps=content.querySelector(".vt-ops-panel");
    if(oldOps)oldOps.remove();
    var ops=ds["ops.today"];
    if(ops&&(state.screen==="tong-quan"||state.screen==="cai-dat-du-lieu")
        &&(state.dept==="admin"||state.dept==="giamdoc"||state.dept==="quantri")){
      var panel=document.createElement("section");
      panel.className="panel vt-ops-panel";
      panel.innerHTML=opsPanelHTML(ops,payload);
      /* Panel phụ ở cuối màn, form mẫu KPI/biểu đồ giữ trên */
      content.appendChild(panel);
    }
    content.querySelectorAll("[data-vt-empty]").forEach(function(el){
      el.textContent="Chưa có trường nguồn cho phần này.";
    });
    content.querySelectorAll(".src-tag").forEach(function(el){
      el.textContent="Dữ liệu thật · cập nhật "+(payload.updatedLabel||"");
    });
    /* Cần chú ý + hero mẫu: số thật, không hộp trống */
    var attBox=content.querySelector(".attention .rows,.attention");
    if(attBox&&pos){
      var alerts=[];
      if(pos.byStatus&&pos.byStatus[0])alerts.push(pos.byStatus[0]+" đơn Mới chờ Sale xác nhận");
      if(pos.byStatus&&pos.byStatus[1])alerts.push(pos.byStatus[1]+" đơn đã xác nhận chờ Kho đóng");
      if(wf&&wf.weighWaiting)alerts.push(wf.weighWaiting+" phiếu chờ cân");
      if(wf&&wf.proposalsWaiting)alerts.push(wf.proposalsWaiting+" đề xuất chờ duyệt");
      (payload.sources||[]).filter(function(x){return !x.ok;}).forEach(function(x){
        alerts.push("Nguồn "+x.name+" lỗi: "+(x.error||""));});
      if(!alerts.length)alerts.push("Không có việc cần chú ý hôm nay");
      var rowsEl=attBox.querySelector(".rows")||attBox;
      rowsEl.innerHTML=alerts.map(function(a){
        return '<div class="vt-data-row"><span>'+esc(a)+'</span></div>';}).join("");
    }
    content.querySelectorAll(".h-sub").forEach(function(el){
      if(/Chưa kết nối/.test(el.textContent)&&pos)
        el.innerHTML="<span>Doanh thu hôm nay "+money(pos.revenue)+" · "+fmt(pos.orders)+" đơn</span>";
    });
  }
  /* Bảo đảm thân màn chi tiết không trống oan: dữ liệu đã về mà
     panel mẫu không nhận được (cấu trúc màn con khác màn thường,
     lớp trống đã gỡ thân) thì hiện panel dữ liệu đúng loại của
     màn ngay trong thân màn. Màn đã có nội dung thật thì thôi. */
  function datasetPanelHTML(ds){
    var parts=[];
    function live(k){return ds[k]&&!ds[k].missing?ds[k]:null;}
    if(live("hr.people"))parts.push(["Nhân sự",hrPeopleHTML(ds["hr.people"])]);
    if(live("hr.attendance"))parts.push(["Chấm công",hrAttendanceHTML(ds["hr.attendance"])]);
    [["hr.leave","Nghỉ phép / đơn từ"],["hr.contracts","Hợp đồng hồ sơ"],
     ["hr.payroll","Lương"],["hr.schedule","Lịch làm việc"]].forEach(function(x){
      var v=live(x[0]); if(!v)return;
      var rows=v.rows||[];
      parts.push([x[1],'<div class="vt-data-kpis"><div class="vt-data-kpi"><span>'
        +esc(x[1])+'</span><b>'+fmt(v.total!=null?v.total:rows.length)
        +'</b><small>Dữ liệu thật từ nguồn đã kết nối</small></div></div>'
        +(rows.slice(0,50).map(function(r){
          return '<div class="vt-data-row"><span><b>'
            +esc(r.name||r.title||r.id||"Bản ghi")+'</b>'
            +(r.dept?' · '+esc(r.dept):'')
            +'</span><b>'+esc(r.status||r.from||r.date||r.period||"")+'</b></div>';
        }).join("")||'<p class="vt-data-note">Chưa có dòng dữ liệu.</p>')]);
    });
    [["db.sale","Dữ liệu Sale"],["db.kho","Dữ liệu Kho"],
     ["db.ship","Dữ liệu Ship"],["db.nhanvien","Dữ liệu Nhân viên"],
     ["db.tables","Dữ liệu bộ phận"],["sheets.tabs","Google Sheets"],
     ["drive.files","Google Drive"],["inbox.pages","Pancake Inbox"],
     ["shopee.shop","Shopee"],["generic.scopes","Nguồn khác"]].forEach(function(x){
      var v=live(x[0]); if(!v)return;
      var n=v.totalRows!=null?v.totalRows:(v.rows?v.rows.length:
        v.tabs?v.tabs.length:v.files?v.files.length:
        v.pages?v.pages.length:v.scopes?v.scopes.length:v.total||0);
      parts.push([x[1],'<div class="vt-data-kpis"><div class="vt-data-kpi"><span>'
        +esc(x[1])+'</span><b>'+fmt(n)+'</b><small>'
        +(v.tableCount!=null?fmt(v.tableCount)+" bảng đã kết nối · ":"")
        +'Nguồn đã kết nối, số thật phía máy chủ</small></div></div>']);
    });
    ["hr.notifications","hr.reminders","hr.errors"].forEach(function(k){
      if(live(k))parts.push([k==="hr.notifications"?"Thông báo"
        :k==="hr.reminders"?"Nhắc việc":"Danh mục lỗi",
        hrListHTML(k,ds[k])]);
    });
    var pos=live("pos.today")||live("pos.shopee");
    if(pos){
      var st=rowsFor("status",ds), shop=rowsFor("shop",ds);
      var html='<div class="vt-data-kpis">'
        +'<div class="vt-data-kpi"><span>Doanh thu hôm nay</span><b>'
        +money(pos.revenue)+'</b><small>Trường Doanh thu POS</small></div>'
        +'<div class="vt-data-kpi"><span>Đơn hôm nay</span><b>'
        +fmt(pos.orders)+' đơn</b><small>Asia/Bangkok</small></div>'
        +'<div class="vt-data-kpi"><span>COD hôm nay</span><b>'
        +money(pos.cod)+'</b><small>Đơn tính doanh thu</small></div></div>'
        +(shop.length?'<h4>Đơn theo shop</h4>'+shop.map(function(r){
          return '<div class="vt-data-row"><span>'+esc(r.name)
            +'</span><b>'+esc(r.orders)+' đơn · '+esc(r.revenue)
            +'</b></div>';}).join(""):"")
        +(st.length?'<h4>Đơn theo trạng thái</h4>'+st.map(function(r){
          return '<div class="vt-data-row"><span>'+esc(r.name)
            +'</span><b>'+fmt(r.count)+' đơn</b></div>';}).join(""):"");
      parts.push(["Đơn hàng hôm nay",html]);
    }
    return parts;
  }
  function ensureStatusFrame(title,msg){
    if(SETTINGS_SCREENS.indexOf(state.screen)>=0)return;
    if(content.querySelector(".vt-detail-data,.vt-hr-host,.vt-workflow-panel"))return;
    var panel=document.createElement("section");
    panel.className="panel vt-detail-data vt-status-frame";
    panel.innerHTML='<div class="panel-head"><h3>'+esc(title)
      +'</h3><small>Khung form mẫu</small></div>'
      +'<div class="acc-body"><p class="vt-data-note">'+esc(msg)+'</p>'
      +'<button type="button" class="btn small" data-vt-data-refresh="1">Thử lại</button></div>';
    content.appendChild(panel);
    var b=panel.querySelector("[data-vt-data-refresh]");
    if(b)b.addEventListener("click",function(){refresh(true);});
  }
  function ensureDetailBody(payload,ds){
    /* 8 màn Cài đặt do lớp 0390 dựng đúng form mẫu demo, không
       đổ panel dữ liệu bộ phận khác vào màn cấu hình. */
    if(SETTINGS_SCREENS.indexOf(state.screen)>=0)return;
    if(content.querySelector(".vt-detail-data"))return;
    /* Thân màn hiện tại có nội dung thật chưa? Bỏ đầu màn, nhãn
       nguồn, thanh tìm/quay lại, phân trang và hộp trống ẩn. */
    var clone=content.cloneNode(true);
    clone.querySelectorAll(".page-head,.vt-src-bar,.vt-set-tools,"
      +".vt-set-search,.vt-set-empty,.vt-empty-note,.attention,"
      +".insight,.vt-workflow-panel").forEach(function(el){el.remove();});
    var bodyText=(clone.textContent||"").replace(/\s+/g," ").trim();
    var hasRows=content.querySelector(
      ".vt-data-row,.set-row,.kpi table tbody tr,table tbody tr:not(.vt-blank-row)");
    var isSettingsDetail=SETTINGS_SCREENS.indexOf(state.screen)>=0
      &&state.screen!=="cai-dat"&&state.screen!=="cai-dat-ket-noi";
    /* Màn con Cài đặt: luôn cần thân dữ liệu thật đúng nhóm, kể cả
       khi khung cấu hình còn hàng chức năng (số demo đã scrub 0). */
    if(!isSettingsDetail&&hasRows&&bodyText.length>=80)return;
    if(!isSettingsDetail&&bodyText.length>=240)return;
    var parts=datasetPanelHTML(ds);
    if(!parts.length){
      ensureStatusFrame("Dữ liệu màn này",
        "Chưa có nguồn cấp số cho màn này. Khung form mẫu vẫn giữ nguyên; "
        +"kết nối nguồn ở Cài đặt rồi bấm Thử lại.");
      return;
    }
    /* Màn con Cài đặt chỉ lấy phần đúng nhóm của màn đó. */
    if(isSettingsDetail){
      var want={"cai-dat-tai-khoan":["Nhân sự"],
        "cai-dat-phan-quyen":["Nhân sự"],
        "cai-dat-bao-mat":["Chấm công","Nhân sự"],
        "cai-dat-nghiep-vu":["Đơn hàng hôm nay","Chấm công"],
        "cai-dat-du-lieu":[],
        "cai-dat-nhat-ky":["Thông báo","Nhắc việc","Danh mục lỗi"],
        "cai-dat-giao-dien":[]}[state.screen]||[];
      parts=parts.filter(function(p){return want.indexOf(p[0])>=0;});
      if(!parts.length)return;
    }
    var host=content.querySelector(".vt-set-group-body")||content;
    parts.forEach(function(p){
      var panel=document.createElement("section");
      panel.className="panel vt-detail-data";
      panel.innerHTML='<div class="panel-head"><h3>'+esc(p[0])
        +'</h3><small>Dữ liệu thật từ nguồn đã kết nối</small></div>'
        +'<div class="acc-body">'+p[1]+'</div>';
      host.appendChild(panel);
      bindHrTools(panel);
    });
  }
  function setPageSub(txt){
    content.querySelectorAll(".page-head p,.page-head .sub,.h-sub,.hero-sub").forEach(function(el){
      if(/Chưa kết nối/.test(el.textContent))el.textContent=txt;
    });
    content.querySelectorAll(".src-tag").forEach(function(el){
      el.textContent=txt;});
  }
  function inject(payload,forKey){
    var key=screenKey(), keys=keysForScreen();
    if(forKey&&forKey!==key)return;
    if(!keys){cleanupSettings(false);return;}
    if(!keys.length){
      showSrcBar(payload||{sources:[]},null,"Khung quy trình, không có nguồn số");
      setPageSub("Quy trình / quy định của bộ phận");
      cleanupSettings(false);return;
    }
    if(!payload||!payload.ok){
      injectError("Chưa lấy được dữ liệu từ nguồn đã kết nối.",payload); return;
    }
    var present=keys.filter(function(k){
      return payload.datasets&&payload.datasets[k]
        &&!payload.datasets[k].missing; });
    /* June đã gỡ cổng POS 20:43: màn phụ thuộc POS hiện rõ
       Chưa kết nối POS trung tính, không lỗi đỏ, không tự nối lại. */
    var posMissing=keys.some(function(k){return k.indexOf("pos.")===0;})
      &&!keys.some(function(k){return k.indexOf("pos.")===0
        &&payload.datasets&&payload.datasets[k]
        &&!payload.datasets[k].missing;});
    if(!present.length){
      if(posMissing&&keys.every(function(k){return k.indexOf("pos.")===0;})){
        showSrcBar(payload,null,"Chưa kết nối POS");
        setPageSub("Chưa kết nối POS");
        ensureStatusFrame("Đơn hàng hôm nay",
          "Chưa kết nối POS. Khung form mẫu vẫn giữ nguyên; "
          +"Admin kết nối POS ở Cài đặt rồi bấm Thử lại.");
        cleanupSettings(false);
        return;
      }
      injectError(payload.connected
        ?"Nguồn đã kết nối nhưng chưa cấp dữ liệu cho màn này."
        :"Chưa có cổng kết nối nào đang chạy cho màn này.",payload);
      ensureStatusFrame("Dữ liệu màn này",
        "Nguồn chưa cấp dữ liệu cho màn này. Khung form mẫu vẫn giữ nguyên.");
      return;
    }
    showSrcBar(payload,null,posMissing?"Chưa kết nối POS":null);
    setPageSub("Dữ liệu thật · cập nhật "+(payload.updatedLabel||""));
    /* Điền dữ liệu TRƯỚC khi dọn hộp trống: dọn trước gỡ mất
       [data-vt-empty] là điểm neo điền thân panel, màn con
       Cài đặt trống trơn dù dữ liệu đã về. */
    fillForm(payload,payload.datasets);
    ensureDetailBody(payload,payload.datasets);
    cleanupSettings(true);
    window.VITOT_DATA_CONNECTED=true;
  }
  var authRetry=function(){refresh(false);};
  function refresh(force){
    if(!document.body.classList.contains("authed")){
      if(window.vitotWhenAuthed)window.vitotWhenAuthed(authRetry);
      return;
    }
    var keys=keysForScreen();
    if(!keys){ cleanupSettings(false); return; }
    /* Màn dùng bảng Neon: mở/làm mới là quét lại tất cả bảng,
       bảng thêm sau tự vào lớp dữ liệu không cần tick lại. */
    /* Mở màn dùng đệm 15 phút, không tự làm mới nền;
       chỉ nút Làm mới/Cập nhật ngay mới kéo tươi + quét bảng mới. */
    var forKey=screenKey();
    fetchData(force,keys).then(function(j){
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
  /* Không tự làm mới nền: đứng yên một màn = 0 lượt gọi sau
     lượt đầu. Mở màn khác/mở lại sau đệm 15 phút mới lấy,
     hoặc bấm Làm mới thủ công. */
  window.vitotDataRefresh=function(){ refresh(true); };
})();
