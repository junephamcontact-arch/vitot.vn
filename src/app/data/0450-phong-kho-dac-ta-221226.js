"use strict";
/* 0450 — PHÒNG KHO: ĐIỀU HƯỚNG + FORM PHIẾU (22/12/2026).
   Đặc tả dac-ta-phong-kho-vitot-2026-12-22 Mục 2–4.4, 7.
   Chạy sau 0449, chỉ ghi đè component/hàm sẵn có (khóa giao diện):
   CUSTOM.deptHomeStd (trang chủ Kho), DEPTS.kho.tabs (bottom nav),
   openKhoMulti + handleAct form:stock-in/out/check/process,
   DYNAMIC kho:kiem-kho + kho:che-bien (bỏ seed demo, đọc phiếu
   thật), CUSTOM.adminKho/ktKhoControl (hàng chờ duyệt kiểm).
   June bỏ mặc định Mục 9: KHÔNG ngưỡng sắp hết mặc định, KHÔNG
   giữ tạm 15 phút, KHÔNG bắt mã POS, không mặc định nào khác.
   CONTRACT API (đối chiếu backend/app-cu/server.js 22/12):
   - POST /api/legacy/kho/slips {type:"nhap"|"xuat"|"kiem"|
     "che-bien", warehouse, supplier?, exportType?, note, photos:
     [{fileId,url}], clientRequestId, lines:[{name,sampleCode,
     qty,unit,counted?}]}; chế biến thêm {srcOut, stage, lines:
     [{name,sampleCode,inputQty,inputUnit,finishedName,
     finishedSku,finishedQty,finishedUnit,leftover,discard,
     discardReason,discardPhotoFileId,discardPhotoUrl,
     consumeExport, units:[{unit,inputQty,finishedQty,
     discardQty,leftoverQty}]}]}.
     CHƯA CHẮC: POST slips phía backend hiện map type ở GET,
     POST còn nhận in/out/check/process — UI gửi type tiếng Việt
     theo contract, chỉ khi máy chủ trả đúng lỗi "Loại phiếu
     không hợp lệ" mới gửi lại 1 lần bằng type cũ. Backend còn
     bắt stage (công đoạn) khi chế biến nên form hiện ô Công
     đoạn lấy từ danh mục thật; units[] nhiều ĐVT backend chưa
     lưu riêng (ĐVT chính lái tồn dở dang/thành phẩm/hủy).
   - GET /api/legacy/kho/warehouses {warehouses:[tên],
     warehouseItems, defaultWarehouse}.
   - POST /api/legacy/kho/photo {kind:"nhap"|"xuat"|"kiem"|
     "che-bien", dataUrl} -> {fileId, webViewLink}; chỉ gọi khi
     bấm Lưu, Hủy không upload Drive, không ghi database.
   - POST /api/legacy/kho/slips/kiem-approve {code,
     approve:true|false, reason} (Kế toán/Giám đốc/Admin).
   - Số trang chủ: GET /api/legacy/kho/inventory?compact=1
     counts{lowStock,mismatch} (ngưỡng theo ĐVT đã đặt, chưa
     đặt = không sắp hết; lệch = tồn app so kho POS Pancake),
     phiếu cân chờ từ state.weighTickets (dòng st="cho").
   - Phiếu xuất Sang chế biến còn tồn: GET /api/legacy/kho/
     proc-control {wip:[{code,warehouse,lines:[{name,
     sampleCode,unit,exported,remaining}]}]}. */
(function(){
  if(window.__vt450Kho) return;
  window.__vt450Kho=true;

  /* ---------- tiện ích + vai ---------- */
  function me(){ return window.VITOT_AUTH_USER||{}; }
  function authed(){
    return document.body.classList.contains("authed")
      &&typeof window.vitotApiFetch==="function";
  }
  function api(path,body){ return window.vitotApiFetch(path,body); }
  function escHtml(s){
    return typeof esc==="function"?esc(s==null?"":s)
      :String(s==null?"":s).replace(/[&<>\"']/g,function(c){
        return {"&":"&amp;","<":"&lt;",">":"&gt;",
          '"':"&quot;","'":"&#39;"}[c];});
  }
  function icon(name,cls){
    return typeof ic==="function"?ic(name,cls):"";
  }
  function norm(s){
    return typeof normText==="function"?normText(s)
      :String(s||"").toLowerCase().normalize("NFD")
        .replace(/[̀-ͯ]/g,"").replace(/đ/g,"d")
        .replace(/\s+/g," ").trim();
  }
  function num(v){
    var n=Number(String(v==null?"":v).replace(/\s/g,"")
      .replace(",","."));
    return isFinite(n)?n:0;
  }
  function fmt(v){
    return typeof fmtQty==="function"?fmtQty(v)
      :(Math.round(num(v)*100)/100).toString().replace(".",",");
  }
  function rerender(){
    if(typeof renderPreservingScroll==="function")
      renderPreservingScroll();
    else if(typeof renderScreen==="function")
      renderScreen({preserve:true});
  }
  function isApprover(){
    var u=me();
    return !!u.admin||!!u.director
      ||["admin","giamdoc","ketoan","ketoan-th","ketoanth","ketoannb","ketoan-nb"]
        .indexOf(u.dept)>=0
      ||["admin","giamdoc","ketoan","ketoan-th","ketoanth","ketoannb","ketoan-nb"]
        .indexOf(state.dept)>=0;
  }
  function toastErr(msg){
    if(typeof toast==="function") toast("err",msg);
  }
  function modalOpen(){
    var s=document.getElementById("scrim");
    return !!(s&&s.classList.contains("on"));
  }
  function toastOk(msg){
    if(typeof toast==="function") toast("ok",msg);
  }

  /* CSS tối thiểu trên biến/component sẵn có, bo 10px. */
  if(!document.getElementById("vt450Style")){
    var st=document.createElement("style");
    st.id="vt450Style";
    st.textContent=
      ".vt450-home-num{display:block;font-size:20px;font-weight:800;"
      +"line-height:1.15;margin-top:2px}"
      +".vt450-card{border:1px solid var(--border);border-radius:10px;"
      +"padding:10px;margin:0 0 10px;background:var(--surface)}"
      +".vt450-card-head{display:flex;align-items:center;gap:8px;"
      +"margin-bottom:8px}"
      +".vt450-card-head b{flex:1 1 auto;min-width:0}"
      +".vt450-code{color:var(--muted);font-weight:600;"
      +"font-size:12.5px}"
      +".vt450-grid{display:grid;grid-template-columns:"
      +"repeat(auto-fit,minmax(130px,1fr));gap:8px}"
      +".vt450-grid .field{margin:0}"
      +".vt450-total{font-weight:700;margin:10px 0}"
      +".vt450-unit-row{border-top:1px solid var(--border);"
      +"padding:8px 0}"
      +".vt450-unit-row:first-of-type{border-top:0}"
      +".vt450-pct{font-size:13px;color:var(--muted);margin-top:6px}"
      +".vt450-pct b{color:var(--text)}"
      +".vt450-sub{display:block;font-size:13px;color:var(--muted)}"
      +".vt450-photo-img{max-width:100%;max-height:220px;"
      +"object-fit:contain;border-radius:10px;display:block;"
      +"margin:0 auto 8px}"
      /* v2.221226.5: CSS lưới trang chủ đi CÙNG JS dựng markup
         (vt450Style) — máy thật từng hiện 6 thẻ dọc 1 cột, chữ
         dính, số lệch giữa: đúng dấu hiệu markup mới chạy với
         app.css cũ/thiếu 0078 (lệch bản CSS/JS qua cache/cập
         nhật nền), vì func-btn không có style nền nào khác.
         Nay JS mới tự mang lưới 3 cột PC/2 cột Mobile, không lệ
         thuộc bundle CSS; 0078 vẫn giữ trình bày đầy đủ. */
      +"#shell .vt452-home-grid{display:grid;"
      +"grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}"
      +"#shell .vt452-home-grid .func-btn{display:flex;"
      +"flex-direction:column;align-items:flex-start;gap:6px;"
      +"text-align:left;min-width:0;width:100%}"
      +"#shell .vt452-home-grid .chip{display:grid;"
      +"place-items:center;flex:0 0 auto}"
      +"#shell .vt452-home-grid .vt452-home-label{display:block;"
      +"max-width:100%;overflow-wrap:break-word}"
      +"#shell .vt452-home-grid .vt450-home-num{display:block;"
      +"text-align:left;margin:0}"
      +"#shell .vt452-home-grid .vt452-home-sub{display:block;"
      +"max-width:100%;overflow-wrap:break-word;margin-top:auto}"
      +"@media(max-width:760px){"
      +"#shell .vt452-home-grid{"
      +"grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}}"
      +"#shell.mobile .vt452-home-grid{"
      +"grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}"
      /* v5.281226.49: thẻ modal phiếu Trang chủ Kho gọn chuyên
         nghiệp; chuông cân không đè modal/nút Đóng. */
      +".scrim{z-index:10040!important}"
      +"body:has(#scrim.on) .vt-weigh-banner{opacity:0!important;"
      +"pointer-events:none!important}"
      +".vt466-detail-list{display:grid;gap:10px;width:100%}"
      +".vt466-detail-row{display:block;width:100%;text-align:left;"
      +"border:1px solid var(--border);border-radius:14px;"
      +"padding:12px 14px;background:var(--surface-2);color:inherit;"
      +"font:inherit;cursor:pointer;min-width:0;box-sizing:border-box}"
      +".vt466-detail-row:hover{border-color:#9fd3ae}"
      +".vt466-detail-row:focus-visible{outline:3px solid "
      +"var(--primary-soft,#cfe8d4);outline-offset:2px}"
      +".vt466-card-head{display:flex;align-items:center;"
      +"justify-content:space-between;gap:10px;min-width:0}"
      +".vt466-card-code{font-weight:800;letter-spacing:.01em;"
      +"overflow-wrap:anywhere;min-width:0}"
      +".vt466-card-head .pill{flex:none;white-space:nowrap}"
      +".vt466-card-product{display:flex;align-items:flex-start;"
      +"justify-content:space-between;gap:12px;margin-top:9px;min-width:0}"
      +".vt466-card-name{font-weight:700;line-height:1.4;"
      +"overflow-wrap:anywhere;min-width:0}"
      +".vt466-card-name span{color:var(--muted);font-size:12.5px;"
      +"font-weight:650;white-space:nowrap}"
      +".vt466-card-qty{flex:none;text-align:right;color:var(--primary);"
      +"font-size:16px;font-weight:850;line-height:1.3;white-space:nowrap}"
      +".vt466-card-qty small{display:block;color:var(--muted);"
      +"font-size:11px;font-weight:650}"
      +".vt466-card-meta{display:grid;gap:5px;margin:10px 0 0;"
      +"padding-top:9px;border-top:1px dashed var(--border)}"
      +".vt466-card-meta div{display:grid;"
      +"grid-template-columns:82px minmax(0,1fr);gap:10px;align-items:start}"
      +".vt466-card-meta dt{color:var(--muted);font-size:12.5px}"
      +".vt466-card-meta dd{margin:0;text-align:right;font-size:13px;"
      +"font-weight:650;line-height:1.4;overflow-wrap:anywhere}"
      +".vt466-card-chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:9px}"
      +".vt466-chip{display:inline-flex;align-items:center;gap:4px;"
      +"border:1px solid var(--border);border-radius:999px;padding:3px 9px;"
      +"background:var(--surface,#fff);font-size:12px;line-height:1.35;"
      +"overflow-wrap:anywhere}"
      +".vt466-chip b{color:var(--muted);font-weight:650}"
      +".vt466-chip.pos{color:#137333;border-color:#9fd3ae}"
      +".vt466-chip.weigh{color:#9a5b00;border-color:#f2cf8f}"
      +".vt466-card-note{margin:9px 0 0;color:var(--muted);"
      +"font-size:13px;line-height:1.45;overflow-wrap:anywhere;"
      +"display:-webkit-box;-webkit-line-clamp:2;"
      +"-webkit-box-orient:vertical;overflow:hidden}"
      +".vt466-full-lines{display:grid;gap:10px;margin-bottom:12px}"
      +".vt466-full-line{border:1px solid var(--border);"
      +"border-radius:14px;padding:12px;background:var(--surface-2)}"
      +".vt466-full-meta{border:1px solid var(--border);"
      +"border-radius:14px;padding:2px 14px;background:var(--surface,#fff)}"
      +".vt466-full-meta div{display:grid;"
      +"grid-template-columns:minmax(110px,.7fr) minmax(0,1.6fr);"
      +"gap:14px;padding:10px 0;border-top:1px solid var(--border)}"
      +".vt466-full-meta div:first-child{border-top:0}"
      +".vt466-full-meta dt{color:var(--muted)}"
      +".vt466-full-meta dd{margin:0;text-align:right;font-weight:650;"
      +"overflow-wrap:anywhere}"
      +"@media(max-width:767px){.vt466-detail-row{padding:12px}"
      +".vt466-card-meta div{grid-template-columns:76px minmax(0,1fr)}"
      +".vt466-card-qty{font-size:15px}}";
    document.head.appendChild(st);
  }

  /* ---------- Bottom nav mobile Kho (Mục 2.2) ---------- */
  if(typeof DEPTS!=="undefined"&&DEPTS.kho){
    DEPTS.kho.tabs=[["trang-chu","Trang chủ","grid"],
      ["nhap-hang","Nhập hàng","in"],
      ["tao-don","Tạo đơn","plus"],
      ["phieu-can","Cân đồ","scale"],
      ["chuc-nang","Chức năng","list"]];
    DEPTS.kho.fab=false;
  }

  /* ---------- dữ liệu thật: tồn / kho / ĐVT / công đoạn ---------- */
  var invCache={low:null,mismatch:null,at:0,loading:false};
  function loadInventoryCounts(force){
    if(!authed()||invCache.loading) return;
    if(!force&&invCache.at&&Date.now()-invCache.at<30000) return;
    invCache.loading=true; invCache.at=Date.now();
    api("/api/legacy/kho/inventory?compact=1&size=100")
      .then(function(j){
        var c=(j&&j.counts)||{};
        var rows=(j&&j.rows)||[];
        invCache.low=c.lowStock!=null?Number(c.lowStock)
          :rows.filter(function(r){return r.lowStock;}).length;
        invCache.mismatch=c.mismatch!=null?Number(c.mismatch)
          :rows.filter(function(r){return r.mismatch;}).length;
      }).catch(function(){}).then(function(){
        invCache.loading=false;
        if(state.dept==="kho"&&state.screen==="trang-chu"
            &&!modalOpen())
          rerender();
      });
  }
  function homeCounts(){
    /* v31: trang chủ Kho đọc summary một nguồn/một mốc chung
       với Admin/sổ Kho/biểu đồ, không cache riêng 30 giây. */
    if(window.vitotKhoSummaryCounts){
      if(window.vitotKhoSummaryRefresh)
        window.vitotKhoSummaryRefresh(false);
      var c=window.vitotKhoSummaryCounts();
      return {weigh:c.weighWaiting,low:c.lowStock,
        outStock:c.outStock,alerts:c.stockAlerts};
    }
    loadInventoryCounts(false);
    var weigh=(state.weighTickets||[]).filter(function(t){
      return String(t.createdAt||"").slice(0,10)===new Date().toLocaleDateString("en-CA",{timeZone:"Asia/Bangkok"})&&(t.lines||[]).some(function(l){
        return l.st==="cho";});
    }).length;
    var low=invCache.low,mismatch=invCache.mismatch;
    if(low==null||mismatch==null){
      /* Dự phòng từ state đã nạp: ngưỡng chỉ khi đã đặt
         (min/threshold > 0), không mặc định; lệch diff != 0. */
      var inv=state.inventory||[];
      if(low==null) low=inv.filter(function(x){
        var th=x.threshold!=null?Number(x.threshold)
          :Number(x.min)||0;
        var q=x.book!=null?Number(x.book):Number(x.qty)||0;
        return th>0&&q>0&&q<=th;
      }).length;
      if(mismatch==null) mismatch=inv.filter(function(x){
        return x.diff!=null&&Number(x.diff)!==0;
      }).length;
    }
    return {weigh:weigh,low:low,outStock:0};
  }

  var whCache={list:null,def:"",at:0,loading:null};
  function warehouseNames(){
    var list=(state.khoWarehouses||[]).slice();
    if(whCache.list&&whCache.list.length) list=whCache.list.slice();
    var def=whCache.def||state.khoDefaultWarehouse||list[0]||"";
    if(def&&list.indexOf(def)<0) list.unshift(def);
    return {list:list,def:def};
  }
  function loadWarehouses(force){
    if(!authed()) return Promise.resolve(warehouseNames());
    if(whCache.loading) return whCache.loading;
    if(!force&&whCache.list&&Date.now()-whCache.at<60000)
      return Promise.resolve(warehouseNames());
    whCache.loading=api("/api/legacy/kho/warehouses")
      .then(function(j){
        var names=[];
        ((j&&j.warehouses)||[]).forEach(function(w){
          var n=typeof w==="string"?w:(w&&(w.name||w.address));
          if(n&&names.indexOf(n)<0) names.push(n);
        });
        ((j&&j.warehouseItems)||[]).forEach(function(w){
          var n=w&&(w.name||w.address);
          if(n&&names.indexOf(n)<0) names.push(n);
        });
        if(names.length){
          whCache.list=names;
          state.khoWarehouses=names.slice();
        }
        if(j&&j.defaultWarehouse){
          whCache.def=j.defaultWarehouse;
          state.khoDefaultWarehouse=j.defaultWarehouse;
        }
        whCache.at=Date.now();
        return warehouseNames();
      }).catch(function(){ return warehouseNames(); })
      .then(function(r){ whCache.loading=null; return r; });
    return whCache.loading;
  }

  var catCache={units:null,stages:null,at:0,loading:null};
  function unitNames(extra){
    var list=((state.khoSettings&&state.khoSettings.units)
      ||[]).slice();
    (catCache.units||[]).forEach(function(u){
      if(u&&list.indexOf(u)<0) list.push(u);
    });
    (extra||[]).forEach(function(u){
      if(u&&list.indexOf(u)<0) list.unshift(u);
    });
    return list;
  }
  function loadCatalog(force){
    if(!authed()) return Promise.resolve(catCache);
    if(catCache.loading) return catCache.loading;
    if(!force&&catCache.units&&Date.now()-catCache.at<60000)
      return Promise.resolve(catCache);
    catCache.loading=api("/api/legacy/kho/catalog")
      .then(function(j){
        if(j&&Array.isArray(j.units)&&j.units.length){
          catCache.units=j.units.slice();
          state.khoSettings=state.khoSettings||{};
          state.khoSettings.units=j.units.slice();
        }
        if(j&&Array.isArray(j.stages))
          catCache.stages=j.stages.slice();
        catCache.at=Date.now();
        return catCache;
      }).catch(function(){
        return api("/api/legacy/kho/units-config")
          .then(function(j){
          if(mySeq!==prodSearchSeq||!document.contains(combo)) return;
            if(j&&Array.isArray(j.units)&&j.units.length){
              catCache.units=j.units.slice();
              state.khoSettings=state.khoSettings||{};
              state.khoSettings.units=j.units.slice();
            }
            catCache.at=Date.now();
            return catCache;
          }).catch(function(){ return catCache; });
      }).then(function(r){ catCache.loading=null; return r; });
    return catCache.loading;
  }
  /* v2.221226.5: delta kho-config làm tươi danh sách kho/ĐVT của
     form (bỏ đệm 60s), không kéo tồn/phiếu. */
  window.vitot450RefreshKhoConfig=function(){
    whCache.at=0;catCache.at=0;
    return Promise.all([loadWarehouses(true),loadCatalog(true)])
      .then(function(){
        refreshWarehouseSelect(
          document.getElementById("vt450Warehouse"));
        refreshUnitSelects(document);
      });
  };
  function unitOptionsHTML(selected){
    var list=unitNames(selected?[selected]:[]);
    if(!list.length&&selected) list=[selected];
    return list.map(function(u){
      return '<option value="'+escHtml(u)+'"'
        +(u===selected?" selected":"")+'>'+escHtml(u)
        +"</option>";
    }).join("");
  }
  function refreshUnitSelects(root){
    (root||document).querySelectorAll("select.vt450-unit")
      .forEach(function(sel){
        var cur=sel.value;
        sel.innerHTML=unitOptionsHTML(cur);
        if(cur) sel.value=cur;
      });
  }
  function refreshWarehouseSelect(sel){
    if(!sel) return;
    var cur=sel.value,w=warehouseNames();
    sel.innerHTML=w.list.map(function(n){
      return '<option value="'+escHtml(n)+'"'
        +(n===(cur||w.def)?" selected":"")+'>'+escHtml(n)
        +"</option>";
    }).join("");
    if(cur&&w.list.indexOf(cur)>=0) sel.value=cur;
    else if(w.def) sel.value=w.def;
  }

  /* ---------- Trang chủ Kho: đúng 6 mục (Mục 2.1) ---------- */
  function homeItem(act,arg,iconName,label,numText,sub,tone){
    return '<button class="func-btn'+(tone?" tone-"+tone:"")
      +'" type="button" data-act="'
      +escHtml(act)+'" data-arg="'+escHtml(arg||"")+'">'
      +'<span class="chip">'+icon(iconName)+"</span>"
      +'<span class="vt452-home-label">'+escHtml(label)+"</span>"
      +(numText!=null
        ?'<span class="vt450-home-num">'+escHtml(numText)
          +"</span>":"")
      +(sub?'<small class="vt452-home-sub">'+escHtml(sub)
          +"</small>":"")
      +"</button>";
  }
  function todayKey466(){
    return new Date().toLocaleDateString("en-CA",
      {timeZone:"Asia/Bangkok"});
  }
  function dateKey466(v){
    if(v==null||v==="") return "";
    if(typeof v==="number"||/^\d{12,}$/.test(String(v))){
      var d=new Date(Number(v));
      return isNaN(d)?"":d.toLocaleDateString("en-CA",
        {timeZone:"Asia/Bangkok"});
    }
    var t=String(v).trim();
    var m=t.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if(m) return m[1]+"-"+m[2]+"-"+m[3];
    m=t.match(/(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})/);
    if(m) return m[3]+"-"+String(m[2]).padStart(2,"0")
      +"-"+String(m[1]).padStart(2,"0");
    m=t.match(/(\d{4})(\d{2})(\d{2})/);
    if(m) return m[1]+"-"+m[2]+"-"+m[3];
    return "";
  }
  function isToday466(x){
    var key=dateKey466(x&&(x.createdAt||x.time||x.date
      ||x.createdMs||x.created_ms||x.code||x.id));
    return key===todayKey466();
  }
  function todayRows466(rows){
    return (rows||[]).filter(isToday466);
  }
  function weighStatus466(t){
    var sts=(t.lines||[]).map(function(l){return l.st||l.status;});
    var bought=sts.filter(function(x){
      return x==="ordered"||x==="da-dat";}).length;
    var progress=bought>0
      ?"Đã mua "+bought+"/"+sts.length
        +(bought<sts.length
          ?" · còn "+(sts.length-bought)+" dòng":""):"";
    if(sts.length&&sts.every(function(x){
      return x==="cancelled"||x==="huy"||x==="huy-lay";}))
      return "Hủy";
    if(sts.some(function(x){
      return x==="cho"||x==="waiting"||x==="het"||x==="out"
        ||x==="da-dat-hang"||x==="backordered";}))
      return bought>0?"Chờ cân · "+progress:"Chờ cân";
    if(sts.some(function(x){
      return x==="da-can"||x==="cho-xac-nhan"||x==="weighed";}))
      return bought>0?"Chờ xác nhận · "+progress:"Chờ xác nhận";
    if(bought>0) return progress;
    return "Chờ xác nhận";
  }
  function homeSlipRows466(kind){
    if(kind==="nhap") return todayRows466(state.stockIn);
    if(kind==="xuat") return todayRows466(state.stockOut);
    if(kind==="che-bien")
      return todayRows466(processCache.slips||[]);
    if(kind==="phieu-can")
      return todayRows466(state.weighTickets);
    if(kind==="tao-don"){
      return (window.vitotKhoCounterOrdersToday
        ?window.vitotKhoCounterOrdersToday():[])||[];
    }
    return [];
  }
  function refreshHomeDetailData466(){
    if(!authed()) return;
    var jobs=[];
    if(typeof loadSlips==="function"
        &&(!processCache.slips
          ||Date.now()-processCache.at>=20000))
      jobs.push(loadSlips("che-bien",processCache));
    if(window.vitotKhoCounterOrdersRefresh)
      jobs.push(window.vitotKhoCounterOrdersRefresh(false));
    if(jobs.length) Promise.all(jobs).then(function(){
      if(state.dept==="kho"&&state.screen==="trang-chu"
          &&!modalOpen()) rerender();
    }).catch(function(){});
  }
  function khoHomeHTML(){
    var c=homeCounts();
    refreshHomeDetailData466();
    var nhap=homeSlipRows466("nhap").length;
    var xuat=homeSlipRows466("xuat").length;
    var cheBien=homeSlipRows466("che-bien").length;
    var phieuCan=homeSlipRows466("phieu-can").length;
    var taoDon=homeSlipRows466("tao-don").length;
    return '<div class="panel vt452-home"><div class="vt452-home-grid">'
      +homeItem("kho466-detail","nhap","in","Nhập hàng",
        fmt(nhap),"phiếu nhập hôm nay")
      +homeItem("kho466-detail","xuat","out","Xuất hàng",
        fmt(xuat),"phiếu xuất hôm nay")
      +homeItem("kho466-detail","che-bien","refresh","Chế biến",
        fmt(cheBien),"phiếu chế biến hôm nay")
      +homeItem("kho466-detail","phieu-can","scale","Phiếu cân",
        fmt(phieuCan),"phiếu cân hôm nay · "
          +fmt(c.weigh)+" chờ cân","amber")
      +homeItem("kho466-detail","tao-don","plus","Tạo đơn",
        fmt(taoDon),"phiếu tạo đơn hôm nay")
      +homeItem("kho450-open","sap-het","box","Sắp hết hàng",
        fmt(c.low),"sản phẩm sắp hết","amber")
      +homeItem("kho450-open","het-hang","alert","Hết hàng",
        fmt(c.outStock),"sản phẩm hết hàng POS","red")
      +"</div></div>";
  }
  function qtyText466(v){
    var n=num(v);
    return n.toLocaleString("vi-VN",{maximumFractionDigits:3});
  }
  function lineQty466(l,x){
    var qty=l.finishedQty!=null?l.finishedQty
      :(l.qty!=null?l.qty:(l.inputQty!=null?l.inputQty:""));
    var unit=l.finishedUnit||l.unit||l.inputUnit||"";
    if(qty===""&&l.kg)qty=l.kg,unit=unit||"Kg";
    /* Phiếu xuất từ cân cũ có dòng lưu gram nhưng ĐVT Kg
       (685 thay vì 0,685); ghi chú cân thực tế là số đúng. */
    var actual=String((x&&x.note)||"")
      .match(/Cân thực tế\s*([\d.,]+)\s*Kg/i);
    if(actual&&/^kg$/i.test(unit)&&num(qty)>50){
      var actualQty=num(actual[1]);
      if(actualQty>0&&actualQty<num(qty)/100)qty=actualQty;
    }
    return {qty:qty,unit:unit};
  }
  function lineName466(l){
    return l.finishedName||l.name||l.prod
      ||l.productName||"Sản phẩm";
  }
  function shortWarehouse466(v){
    var t=String(v||"").trim();
    if(!t)return "";
    /* Bỏ quận/huyện dài sau dấu phẩy, giữ kho + địa chỉ chính. */
    return t.split(",")[0].replace(/\s+-\s+/g," · ");
  }
  function timeText466(x){
    var raw=String(x.createdAt||x.time||x.date||x.created||"").trim();
    if(!raw&&x.createdMs){
      var d=new Date(Number(x.createdMs));
      if(!isNaN(d))raw=d.toISOString();
    }
    var m=raw.match(/(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/);
    if(m)return m[4]+":"+m[5]+" · "+m[3]+"/"+m[2]+"/"+m[1];
    m=raw.match(/(\d{1,2})[\/-](\d{1,2})[\/-](\d{4}).*?(\d{1,2}):(\d{2})/);
    if(m)return String(m[4]).padStart(2,"0")+":"+m[5]
      +" · "+String(m[1]).padStart(2,"0")+"/"
      +String(m[2]).padStart(2,"0")+"/"+m[3];
    m=raw.match(/^(\d{1,2}):(\d{2})/);
    if(m)return String(m[1]).padStart(2,"0")+":"+m[2];
    return raw;
  }
  function noteParts466(x){
    var note=String(x.note||"").trim();
    var pos=x.posOrderId||x.order||"";
    var weigh="";
    var m=note.match(/Mã đơn POS\s*([A-Z0-9._-]+)/i);
    if(m&&!pos)pos=m[1];
    m=note.match(/Phiếu cân\s*(CAN-[A-Z0-9-]+)/i);
    if(m)weigh=m[1].toUpperCase();
    var clean=note
      .replace(/Phiếu cân\s*CAN-[A-Z0-9-]+\s*·?/gi,"")
      .replace(/Dòng\s*\d+\s*·?/gi,"")
      .replace(/Mã đơn POS\s*[A-Z0-9._-]+\s*·?/gi,"")
      .replace(/Cân thực tế\s*[\d.,]+\s*Kg\s*·?/gi,"")
      .replace(/^\s*Note\s*:\s*/i,"")
      .replace(/\s*·\s*·\s*/g," · ")
      .replace(/^\s*·\s*|\s*·\s*$/g,"").trim();
    return {pos:String(pos||""),weigh:weigh,note:clean};
  }
  function homeCardHTML466(kind,x){
    var code=x.posOrderId||x.code||x.id||"—";
    var title=kind==="tao-don"?("Đơn POS "+code):code;
    var status=kind==="phieu-can"?weighStatus466(x)
      :(x.status||x.stage||(kind==="tao-don"
        ?"Đã tạo đơn":"Đã ghi"));
    if(x.cancelled||x.voidAll)status="Đã hủy";
    var lines=kind==="tao-don"
      ?[{name:x.productName||x.name,qty:x.qty,unit:x.unit||"kg"}]
      :(x.lines||[]);
    var first=lines[0]||{};
    var q=lineQty466(first,x);
    var parts=noteParts466(x);
    if(kind==="phieu-can"&&!parts.weigh)parts.weigh=String(code);
    if(kind==="tao-don"&&!parts.pos)parts.pos=String(code);
    var creator=x.creatorName||x.by||x.saleName||x.createdBy
      ||x.sale||"";
    var warehouse=shortWarehouse466(x.warehouse||x.warehouseName
      ||first.warehouse||"");
    var meta=[["Người tạo",creator],["Giờ",timeText466(x)],
      ["Kho",warehouse]];
    if(kind==="tao-don"&&x.customerName)
      meta.push(["Khách",x.customerName]);
    var chips="";
    if(parts.pos&&kind!=="tao-don")
      chips+='<span class="vt466-chip pos"><b>Mã đơn POS</b>'
        +escHtml(parts.pos)+"</span>";
    if(parts.weigh&&kind!=="phieu-can")
      chips+='<span class="vt466-chip weigh"><b>Phiếu cân</b>'
        +escHtml(parts.weigh)+"</span>";
    if(lines.length>1)
      chips+='<span class="vt466-chip"><b>Số dòng</b>'
        +lines.length+"</span>";
    var note=parts.note||first.note||"";
    if(kind==="phieu-can")note=first.note||parts.note||"";
    return '<button type="button" class="vt466-detail-row"'
      +' data-vt466-card="'+escHtml(kind)+'"'
      +' data-vt466-code="'+escHtml(code)+'"'
      +' aria-label="Xem chi tiết '+escHtml(title)+'">'
      +'<span class="vt466-card-head"><span class="vt466-card-code">'
      +escHtml(title)+'</span><span class="pill '
      +(status==="Đã hủy"?"red":"green")+'">'
      +escHtml(status)+"</span></span>"
      +'<span class="vt466-card-product"><span class="vt466-card-name">'
      +escHtml(lineName466(first))
      +(lines.length>1?' <span>+'+(lines.length-1)
        +" sản phẩm</span>":"")
      +'</span><span class="vt466-card-qty"><small>Số lượng</small>'
      +escHtml(q.qty===""?"—":qtyText466(q.qty)
        +(q.unit?" "+q.unit:""))+"</span></span>"
      +'<dl class="vt466-card-meta">'
      +meta.filter(function(r){return r[1];}).map(function(r){
        return "<div><dt>"+escHtml(r[0])+"</dt><dd>"
          +escHtml(r[1])+"</dd></div>";
      }).join("")+"</dl>"
      +(chips?'<span class="vt466-card-chips">'+chips+"</span>":"")
      +(note?'<span class="vt466-card-note">'
        +escHtml(note)+"</span>":"")
      +"</button>";
  }
  function fullMeta466(rows){
    return '<dl class="vt466-full-meta">'
      +rows.filter(function(r){return r[1]!=null&&r[1]!=="";})
        .map(function(r){
          return "<div><dt>"+escHtml(r[0])+"</dt><dd>"
            +escHtml(r[1])+"</dd></div>";
        }).join("")+"</dl>";
  }
  function openHomeCardDetail466(kind,code){
    var x=homeSlipRows466(kind).filter(function(r){
      return String(r.posOrderId||r.code||r.id||"")
        ===String(code);
    })[0];
    if(!x)return;
    if(kind==="nhap"||kind==="xuat"){
      if(typeof handleAct==="function")
        handleAct("stock-detail",
          (kind==="nhap"?"in|":"out|")+x.id,"Chi tiết",null);
      return;
    }
    if(kind==="che-bien"){processDetail(x.code||x.id);return;}
    var lines=kind==="tao-don"
      ?[{name:x.productName||x.name,qty:x.qty,unit:x.unit||"kg",
          sampleCode:x.sampleCode,note:""}]
      :(x.lines||[]);
    var lineHtml='<div class="vt466-full-lines">'
      +lines.map(function(l){
        var q=lineQty466(l,x);
        var chips="";
        if(l.code)chips+='<span class="vt466-chip pos">'
          +"<b>Mã SP</b>"+escHtml(l.code)+"</span>";
        if(l.sampleCode)chips+='<span class="vt466-chip">'
          +"<b>Mã mẫu</b>"+escHtml(l.sampleCode)+"</span>";
        return '<article class="vt466-full-line">'
          +'<div class="vt466-card-product">'
          +'<div class="vt466-card-name">'
          +escHtml(lineName466(l))+"</div>"
          +'<div class="vt466-card-qty"><small>Số lượng</small>'
          +escHtml(q.qty===""?"—":qtyText466(q.qty)
            +(q.unit?" "+q.unit:""))+"</div></div>"
          +(chips?'<div class="vt466-card-chips">'
            +chips+"</div>":"")
          +(l.note?'<p class="vt466-card-note">'
            +escHtml(l.note)+"</p>":"")
          +"</article>";
      }).join("")+"</div>";
    var parts=noteParts466(x);
    var meta=kind==="tao-don"
      ?[["Mã đơn POS",x.posOrderId],["Người tạo",x.createdBy],
        ["Giờ",timeText466(x)],["Kho",x.warehouseName],
        ["Khách",x.customerName],["SĐT",x.customerPhone],
        ["Loại đơn",x.orderType],["Nguồn",x.sourceName]]
      :[["Phiếu cân",x.code||x.id],["Mã đơn POS",parts.pos],
        ["Sale",x.sale||x.saleName],["Giờ",timeText466(x)],
        ["Trạng thái",weighStatus466(x)]];
    var body=lineHtml+fullMeta466(meta)
      +(parts.note?'<p class="vt466-card-note">'
        +escHtml(parts.note)+"</p>":"");
    openModal(kind==="tao-don"
        ?"Đơn POS "+(x.posOrderId||code)
        :"Phiếu cân "+(x.code||x.id),
      "Chi tiết đầy đủ",body,"Đóng",function(){closeModal();});
    var modal=document.querySelector(".modal");
    if(modal)modal.classList.add("wide","vt466-detail-modal");
  }
  function openHomeDetail466(kind){
    var labels={nhap:"Phiếu nhập hôm nay",
      xuat:"Phiếu xuất hôm nay",
      "che-bien":"Phiếu chế biến hôm nay",
      "phieu-can":"Phiếu cân hôm nay",
      "tao-don":"Phiếu tạo đơn hôm nay"};
    var rows=homeSlipRows466(kind);
    var body=!rows.length
      ?'<div class="empty">Hôm nay chưa có '
        +escHtml((labels[kind]||"phiếu").toLowerCase())+".</div>"
      :'<div class="vt466-detail-list">'
        +rows.map(function(x){
          return homeCardHTML466(kind,x);
        }).join("")+"</div>";
    openModal(labels[kind]||"Chi tiết phiếu",
      rows.length+" phiếu · ấn thẻ xem chi tiết",
      body,"Đóng",function(){closeModal();});
    var modal=document.querySelector(".modal");
    if(modal)modal.classList.add("wide","vt466-detail-modal");
  }
  document.addEventListener("click",function(e){
    var card=e.target.closest
      &&e.target.closest("[data-vt466-card]");
    if(!card)return;
    e.preventDefault();
    openHomeCardDetail466(card.getAttribute("data-vt466-card"),
      card.getAttribute("data-vt466-code"));
  });
  if(typeof CUSTOM!=="undefined"){
    var origDeptHomeStd=CUSTOM.deptHomeStd;
    CUSTOM.deptHomeStd=function(sc){
      if(state.dept==="kho"&&state.screen==="trang-chu")
        return khoHomeHTML();
      return origDeptHomeStd?origDeptHomeStd(sc):"";
    };
  }
  function openHomeTarget(target){
    if(target==="phieu-can"){
      if(window.__vtWeighFilter)
        window.__vtWeighFilter.tab="cho";
      go("phieu-can");
      return;
    }
    if(target==="sap-het"||target==="het-hang"){
      go("tra-cuu-ton");
      setTimeout(function(){
        var chip=document.querySelector(
          '.fchip[data-filter="'
          +(target==="sap-het"?"sap-het":"het")+'"]');
        if(chip) chip.click();
      },60);
      return;
    }
    go(target);
  }

  /* ---------- sản phẩm: chỉ Tên + Mã mẫu ---------- */
  function productOption(name,code,unit,status,stock,sku,attribute,posActive,extra){
    /* Dropdown chỉ hiện tên + Mã SP + Mã mẫu + Tồn ĐVT một lần;
       cảnh báo trạng thái POS chỉ nằm dưới ô sau khi chọn. */
    var warn=status&&status!=="Hoạt động"
      ?"⚠ "+status+" — vẫn nhập được":"";
    var hasStock=stock!=null&&isFinite(Number(stock));
    return {value:name+"|"+(code||""),label:name,
      code:String(code||"").trim(),sku:sku||"",sampleCode:String(code||"").trim(),
      barcode:(extra&&extra.barcode)||"",attribute:attribute||"",unit:unit||"",
      posActive:posActive,posStatus:status||"",
      stock:hasStock?Number(stock):null,meta:warn,
      price:(extra&&extra.price)||0,
      imageUrl:(extra&&extra.imageUrl)||"",
      incoming:extra&&extra.incoming!=null?extra.incoming:null,
      sellable:extra&&extra.sellable!=null?extra.sellable:null,
      weight:(extra&&extra.weight)||"",
      search:name+" "+(sku||"")+" "+(code||"")+" "
        +((extra&&extra.barcode)||"")+" "+(attribute||"")};
  }
  function inventoryProductOptions(){
    var seen={},out=[];
    (state.inventory||[]).forEach(function(x){
      var name=x.prod||x.name||"",code=String(x.sampleCode||"").trim();
      var key=norm(name)+"|"+norm(code)+"|"+norm(x.sku||"");
      if(!name||seen[key]) return;
      seen[key]=true;
      out.push(productOption(name,code,x.unit||"",x.posStatus||"",x.posStock!=null?x.posStock:(x.stock!=null?x.stock:x.qty),x.sku||x.productCode||"",x.attribute||x.variant||"",x.posActive,
        {barcode:x.barcode||"",price:x.price||x.retailPrice||0,imageUrl:x.imageUrl||x.image||"",
         incoming:x.incoming!=null?x.incoming:x.sapVe,
         sellable:x.sellable!=null?x.sellable:x.posSellable,weight:x.weight||x.kl||""}));
    });
    return out;
  }
  function vt450ProductCombo(id,label,placeholder,value,code,unit){
    var selected=value?value+"|"+(code||""):"";
    return productComboHTMLSafe({
      id:id,label:label,placeholder:placeholder,
      value:value||"",selected:selected,code:code||"",
      unit:unit||"",options:inventoryProductOptions()});
  }
  function productComboHTMLSafe(opts){
    if(typeof productComboHTML==="function")
      return '<div class="field"><label>'+escHtml(opts.label)
        +"</label>"+productComboHTML(opts)+"</div>";
    return '<div class="field"><label>'+escHtml(opts.label)
      +'</label><input type="text" id="'+escHtml(opts.id)
      +'" value="'+escHtml(opts.value)+'" placeholder="'
      +escHtml(opts.placeholder)+'"></div>';
  }
  var prodSearchTimer=null,prodSearchSeq=0;
  function searchProducts(combo){
    var input=combo.querySelector("input");
    if(!input||!authed()) return;
    /* v2.221226.6: data-vt450-src nằm trên thẻ bọc .vt450-combo,
       combo truyền vào là .prod-combo bên trong — đọc từ thẻ bọc,
       không thì phiếu nhập luôn tìm src=warehouse (chỉ hàng đã
       từng nhập) và hàng POS mới đồng bộ không bao giờ hiện. */
    var wrap=combo.closest(".vt450-combo");
    var src=(wrap&&wrap.getAttribute("data-vt450-src"))
      ||combo.getAttribute("data-vt450-src")||"warehouse";
    var q=input.value.trim();
    clearTimeout(prodSearchTimer);
    var mySeq=++prodSearchSeq;
    prodSearchTimer=setTimeout(function(){
      var attempt=0;
      var runSearch=function(){
      /* v2.221226.12: bỏ blind=1 — blind che tồn kho nên dữ liệu
         kho đã có không hiện trong form. Kèm kho đang chọn để
         tồn đúng kho nhập. Backend vẫn tự che theo quyền. */
      var whEl=document.getElementById("vt450Warehouse");
      api("/api/legacy/kho/products?src="
          +encodeURIComponent(src)+"&limit=20&warehouse="
          +encodeURIComponent(whEl?whEl.value:"")+"&q="
          +encodeURIComponent(q))
        .then(function(j){
          /* v2.221226.6: backend trả {items:[...]}, bản cũ đọc
             j.products nên luôn rỗng và return im lặng — phiếu
             nhập tìm không thấy hàng dù đã đồng bộ POS. */
          var rows=(j&&(j.items||j.products))||[];
          var opts=rows.map(function(p){
            return productOption(p.label||p.name||"",
              String(p.sampleCode||"").trim(),p.unit||p.storeUnit||"",
              p.posStatus||(p.posActive===false
                ?"Không hoạt động":""),
              p.posStock!=null?p.posStock:p.stock,
              p.sku||p.productCode||"",p.attribute||p.variant||"",p.posActive,
              {barcode:p.barcode||"",price:p.price||p.retailPrice||0,imageUrl:p.imageUrl||p.image||"",
               incoming:p.incoming!=null?p.incoming:p.sapVe,
               sellable:p.sellable!=null?p.sellable:p.posSellable,weight:p.weight||p.kl||""});
          }).filter(function(o){ return o.label; });
          combo.setAttribute("data-options",
            encodeURIComponent(JSON.stringify(opts)));
          if(j&&j.posNote)
            combo.setAttribute("data-empty-text",j.posNote);
          else combo.removeAttribute("data-empty-text");
          /* Rỗng cũng vẽ menu: hiện rõ không thấy/danh mục trống,
             không im lặng để người dùng tưởng chưa tải. */
          if(!rows.length&&j&&j.posCatalog&&j.posCatalog.syncing&&attempt<2){
            attempt++;setTimeout(runSearch,3000);return;
          }
          if(typeof comboRenderMenu==="function"
              &&document.contains(combo))
            comboRenderMenu(combo,false);
        }).catch(function(){
          if(mySeq!==prodSearchSeq||!document.contains(combo)) return;
          combo.setAttribute("data-options",
            encodeURIComponent("[]"));
          combo.setAttribute("data-empty-text",
            "Chưa tìm được sản phẩm, đã báo Admin. Thử lại sau ít phút.");
          if(typeof comboRenderMenu==="function"
              &&document.contains(combo))
            comboRenderMenu(combo,false);
        });
      };
      runSearch();
    },180);
  }
  function readCombo(combo){
    if(!combo) return {name:"",code:"",unit:""};
    var input=combo.querySelector("input");
    var selected=(input&&input.getAttribute("data-selected"))||"";
    var name=input?input.value.trim():"";
    var code=(input&&input.getAttribute("data-code"))||"";
    if(selected){
      var pos=selected.lastIndexOf("|");
      if(pos>=0){
        name=selected.slice(0,pos);
        code=selected.slice(pos+1)||code;
      }
    }
    return {name:name,code:code,
      unit:(input&&input.getAttribute("data-unit"))||""};
  }
  function syncComboHead(combo){
    var card=combo.closest(".vt450-card");
    if(!card) return;
    var head=card.querySelector(".vt450-code");
    if(!head) return;
    var p=readCombo(combo);
    head.textContent=p.code?("Mã mẫu: "+p.code):"";
    var unitSel=card.querySelector("select.vt450-unit");
    if(unitSel&&p.unit
        &&unitSel.getAttribute("data-vt450-touched")!=="1"){
      if(![].some.call(unitSel.options,function(o){
        return o.value===p.unit;
      })){
        var opt=document.createElement("option");
        opt.value=p.unit; opt.textContent=p.unit;
        unitSel.appendChild(opt);
      }
      unitSel.value=p.unit;
    }
  }

  /* Tồn phần mềm dòng kiểm: chỉ hiển thị từ tồn thật đã nạp
     (state.inventory), không gửi kèm phiếu, không đổi logic. */
  function updateCheckSystemStock(card){
    if(!card) return;
    var el=card.querySelector("[data-vt452-system-stock]");
    if(!el) return;
    var combo=card.querySelector(".prod-combo");
    var pp=combo?readCombo(combo):{name:"",code:""};
    var rows=(state.inventory||[]).filter(function(x){
      return pp.name
        &&norm(x.prod||x.name)===norm(pp.name)
        &&(!pp.code||norm(x.code||x.sampleCode)===norm(pp.code));
    });
    if(!rows.length){ el.textContent="—"; return; }
    var sum=rows.reduce(function(acc,x){
      var q=x.book!=null?Number(x.book)
        :(x.stock!=null?Number(x.stock):Number(x.qty)||0);
      return acc+(isFinite(q)?q:0);
    },0);
    var unit=(rows[0]&&(rows[0].unit||""))||"";
    el.textContent=fmt(sum)+(unit?" "+unit:"");
  }
  function refreshCheckSystemStocks(){
    document.querySelectorAll(".vt450-slip-line")
      .forEach(updateCheckSystemStock);
  }

  /* June 28/12/2026: bỏ hẳn chụp ảnh chung; chỉ ảnh từng dòng. */
  var currentForm=null;
  function linePhotosHTML(){
    /* June 28/12/2026: bỏ chụp ảnh chung; ảnh nút dưới thẻ đã chọn
       (data-photo-file/url trên ô sản phẩm) gom vào photos của phiếu. */
    var seen={},out=[];
    document.querySelectorAll("[data-prod-input][data-photo-file]")
      .forEach(function(input){
        var fileId=input.getAttribute("data-photo-file")||"";
        var url=input.getAttribute("data-photo-url")||"";
        if(!fileId||seen[fileId]) return;
        seen[fileId]=true;
        out.push({fileId:fileId,url:url,webViewLink:url,kind:"line"});
      });
    return out;
  }
  function uploadPhotoIfAny(kind){
    return Promise.resolve(linePhotosHTML());
  }
  function cleanupFormPhoto(){ currentForm=null; }
  function openFormModal(title,sub,body,saveLabel,onSave){
    var modal=openModal(title,sub,body,saveLabel,function(){
      return onSave();
    });
    var cancel=document.getElementById("modalCancel");
    if(cancel) cancel.textContent="Hủy";
    var box=document.querySelector(".modal");
    if(box) box.classList.add("wide");
    return modal;
  }
  function setSaving(on,saveLabel){
    var ok=document.getElementById("modalOk");
    var cancel=document.getElementById("modalCancel");
    if(ok){ ok.disabled=!!on;
      ok.textContent=on?"Đang lưu…":saveLabel; }
    if(cancel) cancel.disabled=!!on;
  }
  function closeFormModal(){
    cleanupFormPhoto();
    if(typeof closeModal==="function") closeModal();
  }
  function afterSlipSaved(code,kindLabel,extra){
    closeFormModal();
    invCache.at=0;
    checkCache.at=0; processCache.at=0; wipCache.at=0;
    toastOk("Đã lưu "+kindLabel+" "+code+"."
      +(extra?" "+extra:""));
    if(typeof window.vitotReloadKhoStandard==="function")
      window.vitotReloadKhoStandard();
    rerender();
  }
  function postSlip(payload,legacyType){
    return api("/api/legacy/kho/slips",payload)
      .catch(function(e){
        var msg=String((e&&e.message)||e||"");
        if(legacyType&&payload.type!==legacyType
            &&/Loại phiếu không hợp lệ/i.test(msg)){
          var retry=Object.assign({},payload,
            {type:legacyType});
          return api("/api/legacy/kho/slips",retry);
        }
        throw e;
      });
  }
  function saveSlipWithCollision(payload,legacyType){
    return postSlip(payload,legacyType).catch(function(e){
      var d=e&&e.data;
      if(d&&d.codeCollision&&d.proposedCode){
        return new Promise(function(resolve,reject){
          var settled=false;
          openConfirm("Mã phiếu trùng",
            "Mã phiếu vừa sinh đã có phiếu khác giữ ("
            +((d.conflicting&&d.conflicting.creator)||"")
            +"). Lưu phiếu này với mã "+d.proposedCode+"?",
            function(){
              settled=true;
              var retry=Object.assign({},payload,
                {confirmedCode:d.proposedCode});
              postSlip(retry,legacyType)
                .then(resolve,reject);
            });
          /* Hủy hộp xác nhận (modal đóng, chưa chốt) thì
             dừng lưu; form đã bị hộp xác nhận thay chỗ nên
             báo rõ phiếu chưa lưu. */
          var poll=setInterval(function(){
            if(settled){ clearInterval(poll); return; }
            if(!modalOpen()){
              clearInterval(poll);
              reject(new Error(
                "Chưa lưu phiếu (mã phiếu trùng)."));
            }
          },300);
          setTimeout(function(){ clearInterval(poll); },
            120000);
        });
      }
      throw e;
    });
  }
  function slipErrorText(e){
    var msg=String((e&&e.message)||e||"Chưa lưu được phiếu.");
    if(/vượt tồn/i.test(msg)&&msg.indexOf("Vượt tồn")!==0)
      return "Vượt tồn, báo quản lí. "+msg;
    return msg;
  }

  /* ---------- Form Nhập / Xuất / Kiểm (Mục 4.1–4.3) ---------- */
  var SLIP_CFG={
    nhap:{legacy:"in",title:"Tạo phiếu nhập",
      save:"Lưu phiếu nhập",total:"Số sản phẩm đang nhập",
      qtyLabel:"Số lượng nhập",src:"pos"},
    xuat:{legacy:"out",title:"Tạo phiếu xuất",
      save:"Lưu phiếu xuất",total:"Số sản phẩm đang xuất",
      qtyLabel:"Số lượng xuất",src:"warehouse"},
    kiem:{legacy:"check",title:"Tạo phiếu kiểm kho",
      save:"Lưu phiếu kiểm",total:"Số sản phẩm đang kiểm",
      qtyLabel:"Số lượng đếm thực tế",src:"warehouse"}
  };
  var EXPORT_PURPOSES=["Sang chế biến","Xuất bán",
    "Hủy hàng hỏng","Chuyển kho"];
  function slipLineHTML(kind,idx,line){
    line=line||{};
    var cfg=SLIP_CFG[kind];
    return '<div class="vt450-card vt450-slip-line">'
      +'<div class="vt450-card-head"><b>Dòng #'
      +String(idx+1).padStart(2,"0")+'</b><span class="vt450-code">'
      +(line.code||line.sampleCode
        ?"Mã mẫu: "+escHtml(line.code||line.sampleCode):"")
      +'</span><button class="icon-btn" type="button"'
      +' title="Xóa dòng" aria-label="Xóa dòng"'
      +' data-vt450-act="slip-line-del">'
      +icon("trash","ic-sm")+"</button></div>"
      +'<div class="vt450-combo" data-vt450-src="'
      +cfg.src+'">'
      +vt450ProductCombo("vt450Prod"+kind+idx+"-"
          +Math.random().toString(36).slice(2,7),
        "Tên sản phẩm","Tìm theo tên hoặc mã mẫu",
        line.name||line.prod||"",
        line.code||line.sampleCode||"",line.unit||"")
      +"</div>"
      +(kind==="kiem"
        ?'<div class="vt452-check-nums">'
          +'<div class="field"><label>Tồn phần mềm</label>'
          +'<div class="vt452-system-stock"'
          +' data-vt452-system-stock>—</div></div>'
        :'<div class="vt450-grid">')
      +'<div class="field"><label>'+cfg.qtyLabel+'</label>'
      +'<input class="vt450-qty" type="number" min="0"'
      +' step="any" inputmode="decimal" value="'
      +escHtml(line.qty!=null?line.qty:"")+'"></div>'
      +'<div class="field"><label>ĐVT</label>'
      +'<select class="vt450-unit">'
      +unitOptionsHTML(line.unit||"")+"</select></div>"
      +"</div></div>";
  }
  function renumberSlipLines(){
    document.querySelectorAll(".vt450-slip-line")
      .forEach(function(card,i){
        var b=card.querySelector(".vt450-card-head b");
        if(b) b.textContent="Dòng #"+String(i+1).padStart(2,"0");
      });
    updateSlipTotal();
    refreshCheckSystemStocks();
  }
  function readSlipLines(){
    return [].map.call(
      document.querySelectorAll(".vt450-slip-line"),
      function(card){
        var combo=card.querySelector(".prod-combo");
        var p=readCombo(combo);
        var qtyEl=card.querySelector(".vt450-qty");
        var unitEl=card.querySelector("select.vt450-unit");
        return {name:p.name,code:p.code,
          qty:qtyEl?qtyEl.value:"",
          unit:unitEl?unitEl.value:""};
      });
  }
  function updateSlipTotal(){
    var el=document.getElementById("vt450SlipTotal");
    if(!el||!currentForm||!SLIP_CFG[currentForm.kind]) return;
    var n=readSlipLines().filter(function(l){
      return l.name;}).length;
    el.innerHTML=escHtml(SLIP_CFG[currentForm.kind].total)
      +": <b>"+n+"</b>";
  }
  function checkExportStock(lines,warehouse){
    var need={};
    lines.forEach(function(l){
      var key=norm(l.name)+"|"+norm(l.code);
      need[key]=need[key]||{name:l.name,code:l.code,
        unit:l.unit,qty:0};
      need[key].qty+=num(l.qty);
    });
    for(var key in need){
      var n=need[key];
      var rows=(state.inventory||[]).filter(function(x){
        return norm(x.prod||x.name)===norm(n.name)
          &&(!n.code||norm(x.code||x.sampleCode)===norm(n.code))
          &&(!warehouse||!x.warehouse
            ||x.warehouse===warehouse)
          &&(!x.unit||!n.unit
            ||norm(x.unit)===norm(n.unit));
      });
      if(!rows.length) continue;
      var have=rows.reduce(function(sum,x){
        var q=x.real!=null?Number(x.real)
          :(x.actualStock!=null?Number(x.actualStock)
            :(x.book!=null?Number(x.book):Number(x.qty)||0));
        return sum+(isFinite(q)?q:0);
      },0);
      if(n.qty>have+1e-9)
        return "Vượt tồn, báo quản lí. \""+n.name+"\""
          +(n.unit?" ("+n.unit+")":"")
          +" chỉ còn "+fmt(have)+", phiếu xuất cần "
          +fmt(n.qty)+".";
    }
    return "";
  }
  function normalizeSlipKind(kind){
    return {in:"nhap",out:"xuat",check:"kiem",
      process:"che-bien"}[kind]||kind;
  }
  function slipPrefill(arg){
    if(!arg) return {};
    if(typeof arg==="object") return arg;
    var s=String(arg);
    if(s.indexOf("suggest|")===0){
      var id=s.slice(8);
      var hit=(state.khoSuggests||[]).find(function(x){
        return String(x.id)===id;});
      if(hit) return {lines:[{name:hit.prod||hit.name||"",
        code:hit.code||hit.sampleCode||"",
        qty:hit.qty!=null?hit.qty:"",
        unit:hit.unit||""}]};
      return {};
    }
    return {};
  }
  function openSlipForm(kind,arg){
    kind=normalizeSlipKind(kind);
    if(kind==="che-bien") return openProcessForm(arg);
    var cfg=SLIP_CFG[kind];
    if(!cfg) return;
    var pre=slipPrefill(arg);
    var lines=(pre.lines&&pre.lines.length)?pre.lines
      :[{name:pre.name||pre.prod||"",
        code:pre.code||pre.sampleCode||"",
        qty:pre.qty!=null?pre.qty:"",unit:pre.unit||""}];
    cleanupFormPhoto();
    currentForm={kind:kind,
      saving:false};
    var w=warehouseNames();
    var whSel=pre.warehouse||w.def;
    var head='<div class="vt452-form-sec"><h4>Thông tin chung</h4>'
      +'<div class="vt452-info-grid">'
      +'<div class="field"><label>Địa chỉ kho</label>'
      +'<select id="vt450Warehouse">'
      +(w.list.length?w.list:(whSel?[whSel]:[])).map(function(n){
        return '<option value="'+escHtml(n)+'"'
          +(n===whSel?" selected":"")+">"+escHtml(n)
          +"</option>";}).join("")
      +"</select></div>";
    if(kind==="xuat"){
      var purpose=EXPORT_PURPOSES.indexOf(
        pre.exportType||pre.purpose)>=0
        ?(pre.exportType||pre.purpose):"";
      head+='<div class="field"><label>Mục đích xuất *</label>'
        +'<select id="vt450Purpose" required>'
        +'<option value=""'+(purpose?"":" selected")
        +'>Chọn mục đích xuất</option>'
        +EXPORT_PURPOSES.map(function(p){
          return '<option value="'+escHtml(p)+'"'
            +(p===purpose?" selected":"")+">"+escHtml(p)
            +"</option>";}).join("")
        +"</select></div>";
    }else{
      head+='<div class="field"><label>Nhà cung cấp</label>'
        +'<input id="vt450Supplier" type="text" value="'
        +escHtml(pre.supplier||"")
        +'" placeholder="Không bắt buộc"></div>';
    }
    head+="</div></div>";
    var listTitle={nhap:"Danh sách hàng hóa nhập kho",
      xuat:"Danh sách hàng hóa xuất kho",
      kiem:"Danh sách hàng hóa kiểm kho"}[kind];
    var body=head
      +'<div class="vt452-form-sec"><h4>'+listTitle
      +'<button class="btn gray" type="button"'
      +' data-vt450-act="slip-line-add">'
      +icon("plus","ic-sm")+" Thêm sản phẩm</button></h4>"
      +'<div id="vt450SlipLines">'
      +lines.map(function(l,i){
        return slipLineHTML(kind,i,l);}).join("")
      +"</div>"
      +'<div class="vt452-total-bar">'
      +'<div class="vt450-total" id="vt450SlipTotal"></div></div>'
      +"</div>"
      +'<div class="vt452-form-sec"><h4>Ghi chú</h4>'
      +'<div class="vt452-note-grid">'
      +'<div class="field"><label>Ghi chú</label>'
      +'<textarea id="vt450Note" rows="2">'
      +escHtml(pre.note||"")+"</textarea></div>"
      +"</div></div>";
    openFormModal(cfg.title,"",body,cfg.save,function(){
      saveSlipForm(kind,cfg);
    });
    updateSlipTotal();
    refreshCheckSystemStocks();
    loadWarehouses(false).then(function(){
      refreshWarehouseSelect(
        document.getElementById("vt450Warehouse"));
    });
    loadCatalog(false).then(function(){
      refreshUnitSelects(document);
    });
  }
  function saveSlipForm(kind,cfg){
    if(!currentForm||currentForm.saving) return;
    var whEl=document.getElementById("vt450Warehouse");
    var warehouse=whEl?whEl.value.trim():"";
    if(!warehouse){ toastErr("Chưa chọn địa chỉ kho."); return; }
    var lines=readSlipLines();
    if(!lines.length){
      toastErr("Phiếu cần ít nhất 1 dòng sản phẩm."); return;
    }
    for(var i=0;i<lines.length;i++){
      var l=lines[i];
      if(!l.name){
        toastErr("Dòng "+(i+1)
          +": chưa chọn sản phẩm từ gợi ý."); return;
      }
      if(kind==="kiem"){
        if(l.qty===""||!(num(l.qty)>=0)){
          toastErr("Dòng "+(i+1)+" (\""+l.name
            +"\"): chưa nhập số lượng đếm thực tế."); return;
        }
      }else if(!(num(l.qty)>0)){
        toastErr("Dòng "+(i+1)+" (\""+l.name
          +"\"): "+cfg.qtyLabel.toLowerCase()
          +" phải lớn hơn 0."); return;
      }
      if(!l.unit){
        toastErr("Dòng "+(i+1)+" (\""+l.name
          +"\"): chưa chọn ĐVT."); return;
      }
    }
    if(kind==="xuat"){
      var purposeCheck=document.getElementById("vt450Purpose");
      if(!purposeCheck||EXPORT_PURPOSES.indexOf(
          purposeCheck.value)<0){
        toastErr("Phiếu xuất bắt buộc chọn mục đích xuất.");
        if(purposeCheck)purposeCheck.focus();
        return;
      }
      var over=checkExportStock(lines,warehouse);
      if(over){ toastErr(over); return; }
    }
    var supplierEl=document.getElementById("vt450Supplier");
    var purposeEl=document.getElementById("vt450Purpose");
    var noteEl=document.getElementById("vt450Note");
    currentForm.saving=true;
    setSaving(true,cfg.save);
    uploadPhotoIfAny(kind).then(function(photos){
      var payload={
        type:kind,legacyType:cfg.legacy,warehouse:warehouse,
        supplier:supplierEl?supplierEl.value.trim():"",
        exportType:purposeEl?purposeEl.value:"",
        purpose:purposeEl?purposeEl.value:"",
        note:noteEl?noteEl.value.trim():"",
        photos:photos,photo:photos[0]||null,
        clientRequestId:"vt450-"+kind+"-"+Date.now()+"-"
          +Math.random().toString(36).slice(2,8),
        lines:lines.map(function(x){
          return {name:x.name,sampleCode:x.code,code:x.code,
            qty:num(x.qty),counted:num(x.qty),unit:x.unit,
            note:""};
        })};
      return saveSlipWithCollision(payload,cfg.legacy);
    }).then(function(j){
      afterSlipSaved((j&&j.code)||"",
        {nhap:"phiếu nhập",xuat:"phiếu xuất",
          kiem:"phiếu kiểm"}[kind],
        kind==="kiem"?"Chờ duyệt kiểm.":"");
    }).catch(function(e){
      if(currentForm) currentForm.saving=false;
      setSaving(false,cfg.save);
      toastErr(slipErrorText(e));
    });
  }

  /* ---------- Chế biến (Mục 4.4): phiếu xuất còn tồn thật ---------- */
  var wipCache={slips:null,at:0,loading:null};
  function loadWip(force){
    if(!authed()) return Promise.resolve([]);
    if(wipCache.loading) return wipCache.loading;
    if(!force&&wipCache.slips&&Date.now()-wipCache.at<30000)
      return Promise.resolve(wipCache.slips);
    wipCache.loading=api("/api/legacy/kho/proc-control")
      .then(function(j){
        var slips=((j&&j.exportType==="Sang chế biến"&&j.wip)||[])
          .filter(function(s){
            return s&&(s.exportType||s.purpose)==="Sang chế biến";
          }).map(function(s){
          return {code:s.code,exportType:s.exportType||s.purpose,
            warehouse:s.warehouse||"",
            createdAt:s.createdAt||"",creatorName:s.creatorName||"",
            lines:(s.lines||[]).filter(function(l){
              return Number(l.remaining)>0;
            }).map(function(l){
              return {name:l.name||"",
                code:l.sampleCode||l.code||"",
                unit:l.unit||"",
                exported:Number(l.exported)||0,
                remaining:Number(l.remaining)||0};
            })};
        }).filter(function(s){
          return s.code&&s.lines.length;
        });
        wipCache.slips=slips; wipCache.at=Date.now();
        return slips;
      }).catch(function(){
        /* Dự phòng dữ liệu đã nạp: phiếu xuất Sang chế biến
           chưa hủy trong state.stockOut. */
        var slips=(state.stockOut||[]).filter(function(s){
          return (s.exportType||s.purpose||s.why)==="Sang chế biến"
            &&!s.voided&&!s.cancelled;
        }).map(function(s){
          return {code:s.code,exportType:"Sang chế biến",
            warehouse:s.warehouse||"",
            createdAt:s.time||"",creatorName:s.by||"",
            lines:(s.lines||[]).map(function(l){
              return {name:l.prod||l.name||"",
                code:l.code||l.sampleCode||"",
                unit:l.unit||"",exported:Number(l.qty)||0,
                remaining:Number(l.qty)||0};
            }).filter(function(l){
              return l.name&&l.remaining>0;})};
        }).filter(function(s){ return s.code&&s.lines.length; });
        wipCache.slips=slips; wipCache.at=Date.now();
        return slips;
      }).then(function(r){ wipCache.loading=null; return r; });
    return wipCache.loading;
  }
  function processUnitRowHTML(mainUnit,isMain,row){
    row=row||{};
    var unitCell=isMain
      ?'<div class="field"><label>ĐVT chính</label>'
        +'<input class="vt450-p-unit" type="text" readonly value="'
        +escHtml(mainUnit)+'"></div>'
      :'<div class="field"><label>ĐVT</label>'
        +'<select class="vt450-unit vt450-p-unit">'
        +unitOptionsHTML(row.unit||"")+"</select></div>";
    function qtyField(cls,label,val){
      return '<div class="field"><label>'+label+'</label>'
        +'<input class="'+cls+'" type="number" min="0"'
        +' step="any" inputmode="decimal" value="'
        +escHtml(val!=null?val:"")+'"></div>';
    }
    return '<div class="vt450-unit-row" data-main="'
      +(isMain?"1":"0")+'">'
      +'<div class="vt450-grid">'+unitCell
      +qtyField("vt450-p-input","Nguyên liệu",row.inputQty)
      +qtyField("vt450-p-finished","Thành phẩm",row.finishedQty)
      +qtyField("vt450-p-discard","Hủy",row.discardQty)
      +qtyField("vt450-p-leftover","Dư còn dùng được",
        row.leftoverQty)
      +"</div>"
      +'<div class="vt452-pct-row">'
      +'<span class="vt452-pct fin">Thành phẩm: '
      +'<b class="vt450-pct-fin">—</b></span>'
      +'<span class="vt452-pct dis">Hủy: '
      +'<b class="vt450-pct-dis">—</b></span>'
      +(isMain?"":' <button class="btn gray" type="button"'
        +' data-vt450-act="process-unit-del">Xóa ĐVT</button>')
      +"</div></div>";
  }
  function processLineHTML(line,idx){
    return '<div class="vt450-card vt450-process-line"'
      +' data-name="'+escHtml(line.name)+'"'
      +' data-code="'+escHtml(line.code)+'"'
      +' data-unit="'+escHtml(line.unit)+'"'
      +' data-remaining="'+escHtml(line.remaining)+'">'
      +'<div class="vt450-card-head"><b>'
      +escHtml(line.name)+'</b><span class="vt450-code">'
      +(line.code?"Mã mẫu: "+escHtml(line.code):"")
      +'</span><button class="icon-btn" type="button"'
      +' title="Xóa dòng" aria-label="Xóa dòng"'
      +' data-vt450-act="process-line-del">'
      +icon("trash","ic-sm")+"</button></div>"
      +'<div class="vt450-pct">Còn tồn dở dang: <b>'
      +fmt(line.remaining)+" "+escHtml(line.unit)+"</b></div>"
      +'<div class="vt450-combo" data-vt450-src="pos">'
      +vt450ProductCombo("vt450Fin"+idx+"-"
          +Math.random().toString(36).slice(2,7),
        "Thành phẩm","Tìm theo tên hoặc mã mẫu",
        line.name,line.code,line.unit)
      +"</div>"
      +'<div class="vt450-unit-rows">'
      +processUnitRowHTML(line.unit,true,{})
      +"</div>"
      +'<button class="btn gray" type="button"'
      +' data-vt450-act="process-unit-add">'
      +icon("plus","ic-sm")+" Thêm ĐVT</button>"
      +'<div class="field"><label>Lý do hủy</label>'
      +'<textarea class="vt450-discard-reason" rows="2">'
      +"</textarea></div>"
      +"</div>";
  }
  function renderProcessLines(slip){
    var box=document.getElementById("vt450ProcessLines");
    var whEl=document.getElementById("vt450Warehouse");
    if(whEl&&slip) whEl.value=slip.warehouse||"";
    if(!box) return;
    if(!slip){
      box.innerHTML='<div class="empty">Chưa có phiếu xuất'
        +" Sang chế biến còn tồn dở dang. Xuất nguyên liệu"
        +" sang chế biến trước rồi tạo phiếu chế biến.</div>";
      return;
    }
    box.innerHTML=slip.lines.map(function(l,i){
      return processLineHTML(l,i);}).join("");
    updateProcessPct();
  }
  function updateProcessPct(){
    document.querySelectorAll(".vt450-unit-row")
      .forEach(function(row){
        var input=num(row.querySelector(".vt450-p-input")
          &&row.querySelector(".vt450-p-input").value);
        var fin=num(row.querySelector(".vt450-p-finished")
          &&row.querySelector(".vt450-p-finished").value);
        var dis=num(row.querySelector(".vt450-p-discard")
          &&row.querySelector(".vt450-p-discard").value);
        var finEl=row.querySelector(".vt450-pct-fin");
        var disEl=row.querySelector(".vt450-pct-dis");
        if(finEl) finEl.textContent=input>0
          ?fmt(Math.round(fin/input*1000)/10)+"%":"—";
        if(disEl) disEl.textContent=input>0
          ?fmt(Math.round(dis/input*1000)/10)+"%":"—";
      });
  }
  function readProcessLines(){
    return [].map.call(
      document.querySelectorAll(".vt450-process-line"),
      function(card){
        var combo=card.querySelector(".prod-combo");
        var fin=readCombo(combo);
        var units=[].map.call(
          card.querySelectorAll(".vt450-unit-row"),
          function(row){
            function v(sel){
              var el=row.querySelector(sel);
              return el?el.value:"";
            }
            var input=num(v(".vt450-p-input"));
            var finished=num(v(".vt450-p-finished"));
            var discard=num(v(".vt450-p-discard"));
            return {unit:v(".vt450-p-unit"),
              inputQty:input,finishedQty:finished,
              discardQty:discard,
              leftoverQty:num(v(".vt450-p-leftover")),
              finishedPct:input>0
                ?Math.round(finished/input*1000)/10:null,
              discardPct:input>0
                ?Math.round(discard/input*1000)/10:null,
              isMain:row.getAttribute("data-main")==="1"};
          });
        var reasonEl=card.querySelector(
          ".vt450-discard-reason");
        return {name:card.getAttribute("data-name")||"",
          code:card.getAttribute("data-code")||"",
          mainUnit:card.getAttribute("data-unit")||"",
          remaining:num(card.getAttribute("data-remaining")),
          finishedName:fin.name,finishedCode:fin.code,
          discardReason:reasonEl?reasonEl.value.trim():"",
          units:units};
      });
  }
  function openProcessForm(arg){
    var wanted=(typeof arg==="string")?arg:"";
    cleanupFormPhoto();
    currentForm={kind:"che-bien",
      saving:false,slips:[]};
    var body='<div class="vt452-form-sec"><h4>Thông tin chung</h4>'
      +'<div class="vt452-info-grid">'
      +'<div class="field"><label>Phiếu xuất Sang chế biến</label>'
      +'<select id="vt450SrcOut"><option value="">'
      +"Đang tải phiếu xuất còn tồn…</option></select></div>"
      +'<div class="field"><label>Địa chỉ kho</label>'
      +'<input id="vt450Warehouse" type="text" readonly value="">'
      +"</div>"
      +'<div class="field" id="vt450StageField" hidden>'
      +"<label>Công đoạn</label>"
      +'<select id="vt450Stage"><option value="">'
      +"Chọn công đoạn</option></select></div>"
      +"</div></div>"
      +'<div class="vt452-form-sec"><h4>Danh sách nguyên liệu'
      +' chế biến</h4>'
      +'<div id="vt450ProcessLines"></div></div>'
      +'<div class="vt452-form-sec"><h4>Ghi chú</h4>'
      +'<div class="vt452-note-grid">'
      +'<div class="field"><label>Ghi chú</label>'
      +'<textarea id="vt450Note" rows="2"></textarea></div>'
      +"</div></div>";
    openFormModal("Tạo phiếu chế biến","",body,
      "Lưu phiếu chế biến",function(){ saveProcessForm(); });
    loadCatalog(false).then(function(){
      var stages=catCache.stages||[];
      var field=document.getElementById("vt450StageField");
      var sel=document.getElementById("vt450Stage");
      if(field&&sel&&stages.length){
        sel.innerHTML='<option value="">Chọn công đoạn</option>'
          +stages.map(function(s){
            return '<option value="'+escHtml(s)+'">'
              +escHtml(s)+"</option>";}).join("");
        field.hidden=false;
      }
      refreshUnitSelects(document);
    });
    loadWip(false).then(function(slips){
      if(!currentForm||currentForm.kind!=="che-bien") return;
      currentForm.slips=slips;
      var sel=document.getElementById("vt450SrcOut");
      if(!sel) return;
      if(!slips.length){
        sel.innerHTML='<option value="">'
          +"Chưa có phiếu xuất còn tồn</option>";
        renderProcessLines(null);
        return;
      }
      sel.innerHTML=slips.map(function(s){
        var label=s.code+" · "+s.lines.map(function(l){
          return l.name+" còn "+fmt(l.remaining)+" "+l.unit;
        }).join(", ");
        return '<option value="'+escHtml(s.code)+'"'
          +(s.code===wanted?" selected":"")+">"
          +escHtml(label)+"</option>";
      }).join("");
      var current=slips.find(function(s){
        return s.code===sel.value;})||slips[0];
      sel.value=current.code;
      renderProcessLines(current);
    });
  }
  function saveProcessForm(){
    if(!currentForm||currentForm.saving) return;
    var srcEl=document.getElementById("vt450SrcOut");
    var srcOut=srcEl?srcEl.value:"";
    if(!srcOut){
      toastErr("Chưa chọn phiếu xuất Sang chế biến còn tồn.");
      return;
    }
    var stageEl=document.getElementById("vt450Stage");
    var stageField=document.getElementById("vt450StageField");
    var stage=(stageEl&&stageField&&!stageField.hidden)
      ?stageEl.value:"";
    if(stageField&&!stageField.hidden&&!stage){
      toastErr("Chưa chọn công đoạn."); return;
    }
    var lines=readProcessLines();
    if(!lines.length){
      toastErr("Phiếu chế biến cần ít nhất 1 dòng sản phẩm.");
      return;
    }
    var anyDiscard=false;
    for(var i=0;i<lines.length;i++){
      var l=lines[i];
      var main=l.units.find(function(u){return u.isMain;})
        ||l.units[0];
      if(!main||!(main.inputQty>0)){
        toastErr("Dòng \""+l.name
          +"\": chưa nhập nguyên liệu theo ĐVT chính ("
          +l.mainUnit+")."); return;
      }
      if(main.inputQty>l.remaining+1e-9){
        toastErr("Dòng \""+l.name
          +"\": nguyên liệu vượt tồn dở dang còn lại "
          +fmt(l.remaining)+" "+l.mainUnit+"."); return;
      }
      for(var j=0;j<l.units.length;j++){
        var u=l.units[j];
        if(!u.unit){
          toastErr("Dòng \""+l.name
            +"\": có ĐVT chưa chọn."); return;
        }
        if(u.finishedQty<0||u.discardQty<0
            ||u.leftoverQty<0){
          toastErr("Dòng \""+l.name
            +"\": số lượng không được âm."); return;
        }
        if(u.inputQty>0&&u.finishedQty+u.discardQty
            +u.leftoverQty>u.inputQty+1e-9){
          toastErr("Dòng \""+l.name+"\" ("+u.unit
            +"): thành phẩm + hủy + dư vượt nguyên liệu.");
          return;
        }
        if(u.discardQty>0) anyDiscard=true;
      }
      if(main.finishedQty>0&&!l.finishedName){
        toastErr("Dòng \""+l.name
          +"\": có thành phẩm nhưng chưa chọn thành phẩm.");
        return;
      }
      var lineDiscard=l.units.some(function(u){
        return u.discardQty>0;});
      if(lineDiscard&&!l.discardReason){
        toastErr("Dòng \""+l.name
          +"\": có hàng hủy, bắt buộc ghi lý do hủy.");
        return;
      }
    }
    if(anyDiscard&&!linePhotosHTML().length){
      toastErr("Có hàng hủy, bắt buộc chụp ảnh bằng chứng ở nút Chụp ảnh dưới thẻ sản phẩm đã chọn.");
      return;
    }
    var whEl=document.getElementById("vt450Warehouse");
    var noteEl=document.getElementById("vt450Note");
    currentForm.saving=true;
    setSaving(true,"Lưu phiếu chế biến");
    uploadPhotoIfAny("che-bien").then(function(photos){
      var photo=photos[0]||null;
      var payload={
        type:"che-bien",legacyType:"process",
        warehouse:whEl?whEl.value.trim():"",
        srcOut:srcOut,sourceOutCode:srcOut,stage:stage,
        note:noteEl?noteEl.value.trim():"",
        photos:photos,photo:photo,
        clientRequestId:"vt450-che-bien-"+Date.now()+"-"
          +Math.random().toString(36).slice(2,8),
        lines:lines.map(function(l){
          var main=l.units.find(function(u){
            return u.isMain;})||l.units[0];
          return {name:l.name,sampleCode:l.code,code:l.code,
            inputQty:main.inputQty,inputUnit:l.mainUnit,
            mainUnit:l.mainUnit,consumeExport:main.inputQty,
            finishedName:l.finishedName,
            finishedSampleCode:l.finishedCode,
            finishedSku:l.finishedCode,
            finishedQty:main.finishedQty,
            finishedUnit:l.mainUnit,
            leftover:main.leftoverQty,discard:main.discardQty,
            discardReason:l.discardReason,
            discardPhotoFileId:photo?photo.fileId:"",
            discardPhotoUrl:photo?photo.url:"",
            units:l.units};
        })};
      return saveSlipWithCollision(payload,"process");
    }).then(function(j){
      afterSlipSaved((j&&j.code)||"","phiếu chế biến","");
    }).catch(function(e){
      if(currentForm) currentForm.saving=false;
      setSaving(false,"Lưu phiếu chế biến");
      toastErr(slipErrorText(e));
    });
  }

  /* ---------- phiếu kiểm / chế biến thật + chờ duyệt ---------- */
  var checkCache={slips:null,at:0,loading:null};
  var processCache={slips:null,at:0,loading:null};
  function loadSlips(kind,cache){
    if(!authed()) return Promise.resolve(cache.slips||[]);
    if(cache.loading) return cache.loading;
    if(cache.slips&&Date.now()-cache.at<20000)
      return Promise.resolve(cache.slips);
    var legacy=kind==="kiem"?"check":"process";
    cache.loading=api("/api/legacy/kho/slips?type="+kind
        +"&page=1&size=100")
      .catch(function(e){
        if(/Loại phiếu không hợp lệ/i.test(
            String((e&&e.message)||e)))
          return api("/api/legacy/kho/slips?type="+legacy
            +"&page=1&size=100");
        throw e;
      }).then(function(j){
        cache.slips=(j&&j.slips)||[];
        cache.at=Date.now();
        return cache.slips;
      }).catch(function(){ return cache.slips||[]; })
      .then(function(r){ cache.loading=null; return r; });
    return cache.loading;
  }
  function checkStatusOf(s){
    var v=String(s.checkStatus||s.approvalStatus||"")
      .toLowerCase();
    if(v==="approved"||v==="rejected"||v==="pending")
      return v;
    var st=String(s.status||s.stage||"");
    if(st.indexOf("đã điều chỉnh")>=0) return "approved";
    if(st.indexOf("không điều chỉnh")>=0) return "rejected";
    return "pending";
  }
  function checkStatusLabel(s){
    return {pending:"Chờ duyệt kiểm",
      approved:"Đã kiểm – đã điều chỉnh tồn",
      rejected:"Đã kiểm – không điều chỉnh"}
      [checkStatusOf(s)];
  }
  function slipTime(s){
    return s.createdAt||s.time||s.date||"";
  }
  function slipCardSummary(s,kind){
    var lines=s.lines||[],byUnit={},order=[],kg=0,hasKg=false;
    lines.forEach(function(l){
      var qty=kind==="check"
        ?num(l.counted!=null?l.counted:l.qty)
        :num(l.finishedQty!=null?l.finishedQty:l.qty);
      var unit=String((kind==="process"
        ?(l.finishedUnit||l.unit):l.unit)||"").trim();
      if(qty){
        var key=unit||"ĐVT";
        if(byUnit[key]==null){byUnit[key]=0;order.push(key);}
        byUnit[key]+=qty;
      }
      var lineKg=num(l.kg);
      if(lineKg>0&&!/^kg$/i.test(unit)){
        kg+=Math.max(0,lineKg-num(l.bi||l.tare));hasKg=true;
      }
    });
    var totals=order.slice(0,3).map(function(unit){
      return fmt(byUnit[unit])+" "+unit;
    });
    if(hasKg&&kg>0)totals.push(fmt(kg)+" kg sau bì");
    return totals.join(" · ");
  }
  function slipCardPhoto(s){
    var photos=Array.isArray(s.photos)?s.photos:[];
    var first=photos[0]||s.photo||null;
    var url=typeof first==="string"?first
      :(first&&(first.url||first.webViewLink||first.photoUrl))||"";
    if(url)return '<div class="vt-slip-card-photo"><img src="'
      +escHtml(url)+'" alt="Ảnh phiếu '+escHtml(s.code||"")
      +'" loading="lazy"></div>';
    return photos.length||s.hasPhoto||s.photoLabel
      ?'<div class="vt-slip-card-photo is-empty" aria-label="Có ảnh">'
        +icon("camera","sm")+'<span>Có ảnh</span></div>':"";
  }
  function slipCardMeta(rows){
    return '<dl class="vt-slip-card-meta">'
      +rows.filter(function(x){return x[1];}).map(function(x){
        return '<div><dt>'+escHtml(x[0])+'</dt><dd>'
          +escHtml(x[1])+'</dd></div>';
      }).join("")+'</dl>';
  }
  function checkItemHTML(s){
    var lines=s.lines||[];
    var first=lines[0]||{};
    var name=first.name||first.prod||"";
    var more=lines.length>1
      ?" +"+(lines.length-1)+" sản phẩm":"";
    var status=checkStatusOf(s);
    var actions='<button class="btn gray" type="button"'
      +' data-act="kho450-check-detail" data-arg="'
      +escHtml(s.code)+'">Chi tiết</button>';
    if(status==="pending"&&isApprover()){
      actions+='<button class="btn primary" type="button"'
        +' data-act="kho450-check-approve" data-arg="'
        +escHtml(s.code)+'">Duyệt kiểm</button>'
        +'<button class="btn gray" type="button"'
        +' data-act="kho450-check-reject" data-arg="'
        +escHtml(s.code)+'">Từ chối</button>';
    }
    var summary=slipCardSummary(s,"check");
    return '<article class="vt452-slip-card vt-slip-list-card"'
      +' data-search="'+escHtml([s.code,name,s.warehouse,
        s.creatorName||s.by,slipTime(s)].join(" "))+'">'
      +'<div class="vt-slip-card-head"><div class="vt-slip-card-id">'
      +'<span>Phiếu kiểm</span><b>'+escHtml(s.code)+'</b></div>'
      +'<span class="pill '+(status==="pending"?"amber"
        :status==="approved"?"green":"red")+'">'
      +escHtml(checkStatusLabel(s))+'</span></div>'
      +'<div class="vt-slip-card-main">'+slipCardPhoto(s)
      +'<div class="vt-slip-card-product"><h4>'+escHtml(name||"Chưa có sản phẩm")
      +(more?' <span>'+escHtml(more.trim())+'</span>':"")+'</h4>'
      +'<div class="vt-slip-card-summary"><span>'+lines.length
      +' dòng</span>'+(summary?'<b>'+escHtml(summary)+'</b>':"")
      +'</div></div></div>'
      +slipCardMeta([["Kho",s.warehouse],
        ["Người tạo",s.creatorName||s.by],
        ["Thời gian",slipTime(s)],["Nguồn",s.supplier]])
      +'<div class="row-actions vt-slip-card-actions">'+actions
      +'</div></article>';
  }
  function maybeLoadCheckList(){
    if(!authed()) return;
    var stale=!checkCache.slips
      ||Date.now()-checkCache.at>=20000;
    if(!stale) return;
    loadSlips("kiem",checkCache).then(function(){
      var onScreen=(state.dept==="kho"
          &&state.screen==="kiem-kho")
        ||(isApprover()
          &&document.querySelector("[data-vt450-queue]"));
      if(onScreen&&!modalOpen())
        rerender();
    });
  }
  function checkListHTML(){
    maybeLoadCheckList();
    var slips=checkCache.slips;
    if(!slips)
      return '<div class="panel"><div class="empty">'
        +"Đang tải phiếu kiểm…</div></div>";
    if(!slips.length)
      return '<div class="panel"><div class="empty">'
        +"Chưa có phiếu kiểm kho.</div></div>";
    return '<div class="vt452-slip-list">'
      +slips.map(checkItemHTML).join("")+"</div>";
  }
  function pendingCheckQueueHTML(){
    if(!isApprover()) return "";
    maybeLoadCheckList();
    var slips=(checkCache.slips||[]).filter(function(s){
      return checkStatusOf(s)==="pending";});
    var body=!checkCache.slips
      ?'<div class="empty">Đang tải phiếu kiểm chờ duyệt…</div>'
      :(!slips.length
        ?'<div class="empty">Không có phiếu kiểm chờ duyệt.</div>'
        :'<div class="vt452-slip-list">'
          +slips.map(checkItemHTML).join("")+"</div>");
    return '<div class="panel" data-vt450-queue="1">'
      +'<div class="panel-head vt452-queue-head">'
      +"<h3>Phiếu kiểm chờ duyệt</h3>"
      +(slips.length?'<span class="vt452-queue-count">'
        +slips.length+"</span>":"")
      +"</div>"+body+"</div>";
  }
  function processItemHTML(s){
    var lines=s.lines||[];
    var first=lines[0]||{};
    var name=first.finishedName||first.name||first.prod||"";
    var more=lines.length>1
      ?" +"+(lines.length-1)+" sản phẩm":"";
    var summary=slipCardSummary(s,"process");
    var status=s.cancelled||s.voidAll?"Đã hủy"
      :(s.status||s.stage||"Đã chế biến");
    return '<article class="vt452-slip-card vt-slip-list-card"'
      +' data-search="'+escHtml([s.code,name,s.warehouse,
        s.creatorName||s.by,slipTime(s)].join(" "))+'">'
      +'<div class="vt-slip-card-head"><div class="vt-slip-card-id">'
      +'<span>Phiếu chế biến</span><b>'+escHtml(s.code)+'</b></div>'
      +'<span class="pill '+(s.cancelled||s.voidAll?"red":"green")
      +'">'+escHtml(status)+'</span></div>'
      +'<div class="vt-slip-card-main">'+slipCardPhoto(s)
      +'<div class="vt-slip-card-product"><h4>'
      +escHtml(name||"Chưa có sản phẩm")
      +(more?' <span>'+escHtml(more.trim())+'</span>':"")+'</h4>'
      +'<div class="vt-slip-card-summary"><span>'+lines.length
      +' dòng</span>'+(summary?'<b>'+escHtml(summary)+'</b>':"")
      +'</div></div></div>'
      +slipCardMeta([["Kho",s.warehouse],
        ["Người tạo",s.creatorName||s.by],
        ["Thời gian",slipTime(s)]])
      +'<div class="row-actions vt-slip-card-actions">'
      +'<button class="btn gray" type="button"'
      +' data-act="kho450-process-detail" data-arg="'
      +escHtml(s.code)+'">Chi tiết</button></div></article>';
  }
  function processListHTML(){
    if(authed()&&(!processCache.slips
        ||Date.now()-processCache.at>=20000)){
      loadSlips("che-bien",processCache).then(function(){
        if(state.dept==="kho"&&state.screen==="che-bien"
            &&!modalOpen()) rerender();
      });
    }
    var slips=processCache.slips;
    if(!slips)
      return '<div class="panel"><div class="empty">'
        +"Đang tải phiếu chế biến…</div></div>";
    if(!slips.length)
      return '<div class="panel"><div class="empty">'
        +"Chưa có phiếu chế biến.</div></div>";
    return '<div class="vt452-slip-list">'
      +slips.map(processItemHTML).join("")+"</div>";
  }
  if(typeof DYNAMIC!=="undefined"){
    DYNAMIC["kho:kiem-kho"]=function(){ return checkListHTML(); };
    DYNAMIC["kho:che-bien"]=function(){
      return processListHTML(); };
  }
  if(typeof CUSTOM!=="undefined"){
    ["adminKho","ktKhoControl"].forEach(function(key){
      var orig=CUSTOM[key];
      if(typeof orig!=="function") return;
      CUSTOM[key]=function(){
        return pendingCheckQueueHTML()+orig.apply(this,arguments);
      };
    });
  }
  function findSlip(cache,code){
    return (cache.slips||[]).find(function(s){
      return s.code===code;});
  }
  function slipPhotosHTML(s){
    var photos=s.photos||[];
    if(!photos.length&&s.photo) photos=[s.photo];
    return photos.map(function(p){
      var url=typeof p==="string"?p:(p.url||p.webViewLink||"");
      if(!url) return "";
      return '<div><a href="'+escHtml(url)+'" target="_blank"'
        +' rel="noopener">Xem ảnh chứng từ</a></div>';
    }).join("");
  }
  function checkDetail(code){
    var s=findSlip(checkCache,code);
    if(!s){ toastErr("Chưa tải được phiếu kiểm "+code+".");
      return; }
    var rows=(s.lines||[]).map(function(l){
      var counted=l.counted!=null?l.counted:l.qty;
      var unit=l.unit||"";
      var sys=l.systemStock;
      var variance=l.variance;
      if(variance==null&&sys!=null&&counted!=null)
        variance=Math.round((num(counted)-num(sys))*100)/100;
      var diffCls=variance==null?""
        :(Number(variance)<0?"diff-neg":"diff-pos");
      return '<div class="vt452-check-line"><b>'
        +escHtml(l.name||l.prod||"")
        +((l.sampleCode||l.code)
          ?' <span class="vt450-code">Mã mẫu: '
            +escHtml(l.sampleCode||l.code)+"</span>":"")
        +"</b>"
        +'<div class="vt452-check-figs">'
        +"<div><span>Tồn phần mềm</span><b>"
        +(sys!=null?fmt(sys)+" "+escHtml(unit):"—")+"</b></div>"
        +"<div><span>Đếm thực tế</span><b>"
        +fmt(counted)+" "+escHtml(unit)+"</b></div>"
        +'<div><span>Chênh lệch</span><b class="'+diffCls+'">'
        +(variance!=null
          ?(Number(variance)>0?"+":"")+fmt(variance)
            +" "+escHtml(unit):"—")
        +"</b></div></div></div>";
    }).join("");
    var body='<div class="vt450-sub">'
      +escHtml([s.warehouse,s.supplier,
        s.creatorName||s.by,slipTime(s),
        checkStatusLabel(s)].filter(Boolean).join(" · "))
      +"</div>"
      +(s.note?'<div class="vt450-sub">Ghi chú: '
        +escHtml(s.note)+"</div>":"")
      +(s.rejectReason?'<div class="vt450-sub">Lý do từ chối: '
        +escHtml(s.rejectReason)+"</div>":"")
      +rows+slipPhotosHTML(s);
    openModal("Phiếu kiểm "+code,"",body,"Đóng",function(){
      closeModal();
    });
  }
  function processDetail(code){
    var s=findSlip(processCache,code);
    if(!s){ toastErr("Chưa tải được phiếu chế biến "+code+".");
      return; }
    var rows=(s.lines||[]).map(function(l){
      var input=l.inputQty!=null?l.inputQty:l.qty;
      var fin=l.finishedQty!=null?l.finishedQty:"";
      var pct=(Number(input)>0&&fin!=="")
        ?" · thành phẩm "
          +fmt(Math.round(Number(fin)/Number(input)*1000)/10)+"%"
        :"";
      var disPct=(Number(input)>0&&l.discard!=null)
        ?" · hủy "
          +fmt(Math.round(Number(l.discard)/Number(input)
            *1000)/10)+"%":"";
      return '<div class="row"><div class="r-main">'
        +'<b>'+escHtml(l.name||l.prod||"")
        +(l.finishedName?" → "+escHtml(l.finishedName):"")
        +'</b><span class="vt450-sub">'
        +escHtml((l.sampleCode||l.code)
          ?"Mã mẫu: "+(l.sampleCode||l.code)+" · ":"")
        +"nguyên liệu "+fmt(input)+" "
        +escHtml(l.inputUnit||l.unit||"")
        +(fin!==""?" · thành phẩm "+fmt(fin)+" "
          +escHtml(l.finishedUnit||l.inputUnit||l.unit||""):"")
        +(l.discard!=null?" · hủy "+fmt(l.discard):"")
        +(l.leftover!=null?" · dư "+fmt(l.leftover):"")
        +escHtml(pct+disPct)
        +(l.discardReason?" · lý do hủy: "
          +escHtml(l.discardReason):"")
        +"</span></div></div>";
    }).join("");
    var body='<div class="vt450-sub">'
      +escHtml([s.warehouse,s.creatorName||s.by,slipTime(s),
        "Đã chế biến"].filter(Boolean).join(" · "))
      +"</div>"
      +(s.note?'<div class="vt450-sub">Ghi chú: '
        +escHtml(s.note)+"</div>":"")
      +'<div class="rows">'+rows+"</div>"
      +slipPhotosHTML(s);
    openModal("Phiếu chế biến "+code,"",body,"Đóng",function(){
      closeModal();
    });
  }
  function decideCheck(code,approve){
    if(!isApprover()){
      toastErr("Chỉ Kế toán/Giám đốc/Admin mới duyệt "
        +"phiếu kiểm kho được."); return;
    }
    function send(reason){
      api("/api/legacy/kho/slips/kiem-approve",
        {code:code,id:code,approve:approve,
          action:approve?"approve":"reject",
          decision:approve?"approved":"rejected",
          reason:reason||""})
        .then(function(j){
          checkCache.at=0;
          toastOk(approve
            ?"Đã duyệt phiếu kiểm "+code
              +" — tồn đã điều chỉnh."
            :"Đã từ chối phiếu kiểm "+code
              +" — tồn không đổi.");
          if(typeof window.vitotReloadKhoStandard==="function")
            window.vitotReloadKhoStandard();
          return loadSlips("kiem",checkCache);
        }).then(function(){ rerender(); })
        .catch(function(e){ toastErr(slipErrorText(e)); });
    }
    if(approve){
      openConfirm("Duyệt phiếu kiểm",
        "Duyệt phiếu kiểm "+code+"? Tồn sẽ điều chỉnh "
        +"theo số đếm thực tế.",
        function(){ send(""); });
      return;
    }
    var body='<div class="field"><label>Lý do từ chối</label>'
      +'<textarea id="vt450RejectReason" rows="3"></textarea>'
      +"</div>";
    openModal("Từ chối phiếu kiểm "+code,"",body,"Từ chối",
      function(){
        var el=document.getElementById("vt450RejectReason");
        var reason=el?el.value.trim():"";
        if(!reason){
          toastErr("Từ chối phiếu kiểm bắt buộc ghi lý do.");
          return;
        }
        closeModal();
        send(reason);
      });
    var cancel=document.getElementById("modalCancel");
    if(cancel) cancel.textContent="Hủy";
  }

  /* ---------- sự kiện trong form (ủy quyền) ---------- */
  document.addEventListener("click",function(e){
    var btn=e.target.closest
      ?e.target.closest("[data-vt450-act]"):null;
    if(!btn) return;
    var act=btn.getAttribute("data-vt450-act");
    if(act==="slip-line-add"&&currentForm){
      var box=document.getElementById("vt450SlipLines");
      if(!box) return;
      var idx=box.querySelectorAll(".vt450-slip-line").length;
      box.insertAdjacentHTML("beforeend",
        slipLineHTML(currentForm.kind,idx,{}));
      renumberSlipLines();
      return;
    }
    if(act==="slip-line-del"){
      var card=btn.closest(".vt450-slip-line");
      var all=document.querySelectorAll(".vt450-slip-line");
      if(all.length<=1){
        toastErr("Phiếu cần ít nhất 1 dòng sản phẩm.");
        return;
      }
      if(card) card.remove();
      renumberSlipLines();
      return;
    }
    if(act==="process-line-del"){
      var pcard=btn.closest(".vt450-process-line");
      var pall=document.querySelectorAll(
        ".vt450-process-line");
      if(pall.length<=1){
        toastErr("Phiếu chế biến cần ít nhất 1 dòng sản phẩm.");
        return;
      }
      if(pcard) pcard.remove();
      return;
    }
    if(act==="process-unit-add"){
      var line=btn.closest(".vt450-process-line");
      if(!line) return;
      var rows=line.querySelector(".vt450-unit-rows");
      if(rows) rows.insertAdjacentHTML("beforeend",
        processUnitRowHTML("",false,{}));
      refreshUnitSelects(line);
      return;
    }
    if(act==="process-unit-del"){
      var row=btn.closest(".vt450-unit-row");
      if(row) row.remove();
      return;
    }
  });
  document.addEventListener("focusin",function(e){
    var t=e.target;
    if(!t||!t.closest) return;
    var combo=t.closest(".prod-combo");
    if(combo&&combo.closest(".vt450-combo")) searchProducts(combo);
  });
  document.addEventListener("input",function(e){
    var t=e.target;
    if(!t||!t.closest) return;
    var combo=t.closest(".prod-combo");
    if(combo&&combo.closest(".vt450-combo")){
      searchProducts(combo);
      setTimeout(function(){
        syncComboHead(combo);
        updateSlipTotal();
        refreshCheckSystemStocks();
      },0);
    }
    if(t.closest(".vt450-unit-row")) updateProcessPct();
  });
  document.addEventListener("change",function(e){
    var t=e.target;
    if(!t||!t.closest) return;
    if(t.id==="vt450SrcOut"&&currentForm
        &&currentForm.kind==="che-bien"){
      var slip=(currentForm.slips||[]).find(function(s){
        return s.code===t.value;});
      renderProcessLines(slip||null);
      return;
    }
    if(t.matches&&t.matches("select.vt450-unit"))
      t.setAttribute("data-vt450-touched","1");
    var combo=t.closest(".prod-combo");
    if(combo&&combo.closest(".vt450-combo")){
      syncComboHead(combo);
      updateSlipTotal();
      refreshCheckSystemStocks();
    }
    if(t.closest(".vt450-unit-row")) updateProcessPct();
  });

  /* ---------- nối action sẵn có + xuất API mở form ---------- */
  if(typeof handleAct==="function"){
    var origHandleAct=handleAct;
    var wrappedHandleAct=function(act,arg,label,el){
      if(act==="kho450-form"){
        openSlipForm(arg); return;
      }
      if(act==="kho466-detail"){
        openHomeDetail466(arg); return;
      }
      if(act==="kho450-open"){
        openHomeTarget(arg); return;
      }
      if(act==="form:stock-in"){
        openSlipForm("nhap",arg); return;
      }
      if(act==="form:stock-out"){
        openSlipForm("xuat",arg); return;
      }
      if(act==="form:stock-check"){
        openSlipForm("kiem",arg); return;
      }
      if(act==="form:process"){
        openProcessForm(arg); return;
      }
      if(act==="kho450-check-detail"){
        checkDetail(arg); return;
      }
      if(act==="kho450-check-approve"){
        decideCheck(arg,true); return;
      }
      if(act==="kho450-check-reject"){
        decideCheck(arg,false); return;
      }
      if(act==="kho450-process-detail"){
        processDetail(arg); return;
      }
      return origHandleAct(act,arg,label,el);
    };
    handleAct=wrappedHandleAct;
    window.handleAct=wrappedHandleAct;
  }
  /* Mọi caller cũ của form nhập/xuất nhiều dòng mở form mới. */
  window.openKhoMulti=function(kind,arg){
    openSlipForm(kind,arg);
  };
  try{ openKhoMulti=window.openKhoMulti; }catch(e){}
  window.vitotKhoOpenSlipForm=function(kind,prefill){
    openSlipForm(kind,prefill||{});
  };
  window.vitotKhoOpenProcessForm=function(code){
    openProcessForm(code||"");
  };
})();
