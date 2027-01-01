/* ============================================================
   v2.221226.31 — MỘT NGUỒN SỐ KHO, MỘT MỐC THỜI GIAN.
   Gốc lệch 16:42 22/12: thẻ trên đếm phiếu cân từ state, biểu đồ
   khối lượng việc parse DOM lúc KPI còn 0; cảnh báo tồn mỗi màn
   một định nghĩa (100 dòng đầu min=0 / hết hàng trộn đã bán chưa
   trừ / sắp hết theo ngưỡng); lệch tồn 0 vì diff không được map;
   đề xuất 0 vì state.khoSuggests chưa nạp; Admin ghi cứng lệch 1.
   Nay mọi màn đọc summary máy chủ /api/kho/summary (asOf + rev
   chung): phiếu cân chờ, cảnh báo tồn = hết ∪ sắp hết ∪ lệch,
   lệch tồn, đề xuất chờ duyệt. Delta weigh/kho/kho-config/
   workflow làm tươi summary một lượt rồi vẽ lại — thẻ, khối
   lượng việc, Admin home, sổ Kho cùng một số, cùng một mốc.
   ============================================================ */
(function(){
  "use strict";
  var summary=null, flight=null, loadedAt=0;
  function num(v){ var n=Number(v); return isFinite(n)?n:0; }
  /* Dự phòng khi summary chưa về: tính từ state bằng ĐÚNG định
     nghĩa máy chủ (cờ outStock/lowStock/mismatch trên từng dòng),
     không dùng min=0 hay book-real như trước. */
  function fallback(){
    var inv=(window.state&&state.inventory)||[];
    var out=0,low=0,mis=0,alert=0;
    inv.forEach(function(r){
      var o=r.outStock===true||num(r.qty!=null?r.qty:r.stock)<=0;
      var l=r.lowStock===true;
      if(o)out++; if(l)low++; if(o||l)alert++;
    });
    var weigh=0;
    ((window.state&&state.weighTickets)||[]).forEach(function(t){
      if(String(t.createdAt||"").slice(0,10)===new Date().toLocaleDateString("en-CA",{timeZone:"Asia/Bangkok"})&&(t.lines||[]).some(function(l){return l.st==="cho";}))weigh++;
    });
    var prop=0;
    ((window.state&&state.khoSuggests)||[]).forEach(function(g){
      if(g.status==="Chờ duyệt"||g.status==="pending")prop++;
    });
    return {asOf:"",rev:"fallback",weighWaiting:weigh,
      stockAlerts:alert,lowStock:low,outStock:out,mismatch:mis,
      proposalsPending:prop,slipsToday:{in:0,out:0,process:0},total:inv.length,
      available:inv.filter(function(r){return num(r.qty!=null?r.qty:r.stock)>0;}).length};
  }
  function counts(){ return summary||fallback(); }
  function applySummary(d){
    if(!d||typeof d!=="object")return counts();
    summary={asOf:String(d.asOf||""),rev:String(d.rev||""),
      weighWaiting:num(d.weighWaiting),weighTotal:num(d.weighTotal),range:d.range||null,stockAlerts:num(d.stockAlerts),
      lowStock:num(d.lowStock),outStock:num(d.outStock),
      mismatch:num(d.mismatch),proposalsPending:num(d.proposalsPending),slipsToday:{in:num(d.slipsToday&&d.slipsToday.in),out:num(d.slipsToday&&d.slipsToday.out),process:num(d.slipsToday&&d.slipsToday.process)},
      total:num(d.total),available:num(d.available),heldQty:num(d.heldQty)};
    loadedAt=Date.now();
    return summary;
  }
  function relevant(){
    var d=window.state&&state.dept, r=window.state&&state.route;
    return d==="kho"||d==="admin"||d==="giam-doc"||d==="quan-tri"
      ||/kho|vh-kho/.test(String(r||""));
  }
  function hotScreen(){
    var sc=String((window.state&&state.screen)||"");
    return (window.state&&state.dept==="kho")
      ||/can|kho/.test(sc);
  }
  function refresh(force){
    /* 31/12 June chốt A: delta cân/Kho làm tươi KPI Admin Kho
       ngay (gộp 5 giây ở kho5DeltaRefresh), không chờ summary
       chung bị TTL/gap 15 giây của Admin. */
    if(force&&typeof kho5DeltaRefresh==="function")kho5DeltaRefresh();
    if(flight)return flight;
    /* v40: force (delta) không bypass TTL 15s ngoài màn Kho/cân;
       đang Kho/cân giữ tươi ngay cho chuông/thẻ. Chưa có summary
       thì vẫn nạp lần đầu ở mọi màn liên quan. */
    if(summary&&Date.now()-loadedAt<15000
        &&(!force||!hotScreen()||Date.now()-loadedAt<5000))
      return Promise.resolve(summary); /* v106 delta cân dồn dập: summary nóng vẫn gộp 5 giây */
    if(!window.vitotApiFetch)return Promise.resolve(counts());
    if(!(document.body&&document.body.classList.contains("authed")))
      return Promise.resolve(counts());
    flight=window.vitotApiFetch("/api/legacy/kho/summary")
      .then(function(d){
        var before=summary&&summary.rev;
        var s=applySummary(d);
        /* Summary chung hôm nay ghi ngược vào kho5Range để thẻ
           Admin Kho không đứng số cũ khi delta đã về. */
        if(typeof kho5Dates==="function"&&d&&d.range){
          var kr=kho5Dates();
          if(d.range.from===kr[0]&&d.range.to===kr[1]
              &&d.weighTotal!=null&&d.slipsToday){
            kho5Range=d;kho5Key=kr[0]+"|"+kr[1];kho5At=Date.now();
          }
        }
        if(relevant()&&s.rev!==before
          &&typeof renderPreservingScroll==="function")
          renderPreservingScroll();
        return s;
      })
      .catch(function(){ return counts(); })
      .then(function(s){ flight=null; return s; });
    return flight;
  }
  window.vitotKhoSummaryCounts=counts;
  window.vitotKhoSummaryRefresh=refresh;
  window.__vtKhoSummaryTest={fallback:fallback,applySummary:applySummary,
    counts:counts};

  /* Thẻ tổng quan Kho (DEPT_HOME) + việc/ngoại lệ cùng summary. */
  function metrics(){
    var c=counts();
    return [
      ["scale","Phiếu cân chờ",c.weighWaiting+" <small>phiếu</small>","warn"],
      ["box","Cảnh báo tồn",c.stockAlerts+" <small>mặt hàng</small>","warn"],
      ["alert","Hết hàng",c.outStock+" <small>mặt hàng</small>","warn"],
      ["in","Đề xuất nhập chờ",
        c.proposalsPending+" <small>đề xuất</small>","warn"],
      ["check","Đã xác nhận chờ Kho",
        (window.SNAP?num(SNAP.xacNhan):0)+" <small>đơn</small>"]
    ];
  }
  if(window.DEPT_HOME&&DEPT_HOME.kho){
    DEPT_HOME.kho.metrics=metrics;
    DEPT_HOME.kho.viec=function(){ var c=counts(); return [
      ["Cân hàng chờ",c.weighWaiting+" phiếu","can-hang"],
      ["Xử lí cảnh báo tồn",c.stockAlerts+" mặt hàng","ton-kho"],
      ["Duyệt đề xuất nhập",c.proposalsPending+" đề xuất","de-xuat-nhap"]
    ];};
    DEPT_HOME.kho.ngoai=function(){ var c=counts(); return [
      ["Hết hàng POS",c.outStock+" mặt hàng","ton-kho"]
    ];};
  }
  /* Danh sách cảnh báo tồn: cùng cờ định nghĩa với summary. */
  if(typeof window.invAlerts==="function"||true){
    window.invAlerts=function(){
      return ((window.state&&state.inventory)||[])
        .filter(function(r){ return r.stockAlert===true
          ||r.outStock===true||r.lowStock===true; })
        .map(function(r){
          var kind=r.outStock?"out":"low";
          return Object.assign({},r,{kind:kind,
            label:kind==="out"?"Hết hàng":"Sắp hết"});
        });
    };
  }
  /* Admin home: khối Kho thay số cứng bằng summary chung. */
  if(typeof window.adminDeptBlocks==="function"){
    var origBlocks=window.adminDeptBlocks;
    window.adminDeptBlocks=function(){
      var blocks=origBlocks();
      var c=counts();
      (blocks||[]).forEach(function(b){
        if(b&&b.dept==="kho"){
          b.metrics=[
            ["Phiếu cân chờ",c.weighWaiting+" phiếu"],
            ["Cảnh báo tồn",c.stockAlerts+" mặt hàng"],
            ["Hết hàng",c.outStock+" mặt hàng"],
            ["Đề xuất chờ duyệt",c.proposalsPending+" đề xuất"]
          ];
          b.note="Hết "+c.outStock+" · Sắp hết "+c.lowStock+" mặt hàng";
          b.status=c.stockAlerts>0?"warn":"ok";
          b.statusText=c.stockAlerts>0
            ?c.stockAlerts+" cảnh báo tồn":"Tồn ổn";
        }
      });
      return blocks;
    };
  }
  /* Nạp summary khi vào màn liên quan; delta gọi refresh(true)
     từ 0435. Kiểm tra nhẹ mỗi lần đổi route qua sự kiện click
     điều hướng sẵn có — không polling riêng. */
  document.addEventListener("click",function(){
    setTimeout(function(){ if(relevant())refresh(false); },0);
  },true);
  setTimeout(function(){ if(relevant())refresh(false); },800);

  /* 25/12/2026 June: màn Kho của Admin chỉ xem 5 chỉ số
     Xuất · Nhập · Chế biến · Phiếu cân · Đề xuất nhập.
     Bỏ Việc cần làm ngay/Bàn giao/khối phụ. Số thật một nguồn
     summary Neon Kho: phiếu hôm nay + cân chờ + đề xuất chờ. */

  var kho5Period="today", kho5Range=null, kho5From="", kho5To="", kho5Key="", kho5At=0;
  var kho5Flight=null, kho5FlightKey="", kho5DeltaAt=0,
    kho5DeltaTimer=null, kho5DeltaPending=false;
  function kho5Dates(){
    var now=new Date(), fmt=function(d){return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");};
    var today=fmt(now);
    if(kho5Period==="yesterday"){var y=new Date(now);y.setDate(y.getDate()-1);return[fmt(y),fmt(y)];}
    if(kho5Period==="7d"){var a=new Date(now);a.setDate(a.getDate()-6);return[fmt(a),today];}
    if(kho5Period==="month")return[today.slice(0,8)+"01",today];
    if(kho5Period==="custom"&&kho5From&&kho5To)return[kho5From,kho5To];
    return[today,today];
  }
  var kho5Retry=0;
  function adminKho5Open(){
    var d=window.state&&state.dept, sc=String((window.state&&state.screen)||""),
      r=String((window.state&&state.route)||"");
    return (d==="admin"||d==="giamdoc"||d==="giam-doc"||d==="quantri")
      &&(sc==="vh-kho"||/vh-kho/.test(r)
        ||!!document.querySelector("[data-kho5-detail]"));
  }
  function kho5Fetch(force){
    var r=kho5Dates(), key=r[0]+"|"+r[1];
    if(!window.vitotApiFetch)return Promise.resolve(null);
    if(kho5Flight&&kho5FlightKey===key)return kho5Flight;
    if(!force&&kho5Key===key&&Date.now()-kho5At<15000)
      return Promise.resolve(kho5Range);
    kho5Key=key;kho5At=Date.now();kho5FlightKey=key;
    kho5Flight=window.vitotApiFetch("/api/legacy/kho/summary?from="+r[0]+"&to="+r[1],null,{noDedupe:true})
      .then(function(d){
        if(kho5Key!==key)return;
        /* 31/12 June: đáp rỗng/304 hoặc sai kỳ không được ghi đè
           KPI thành 0; giữ trạng thái đang đồng bộ và thử lại. */
        if(!d||!d.range||d.range.from!==r[0]||d.range.to!==r[1]
            ||d.weighTotal==null||!d.slipsToday){
          kho5At=0;
          if(kho5Retry<3){kho5Retry++;setTimeout(function(){kho5Fetch(true);},700);}
          return;
        }
        kho5Retry=0;kho5Range=d;
        if(kho5Period==="today")applySummary(d);
        if(typeof renderPreservingScroll==="function")renderPreservingScroll();})
      .catch(function(){kho5At=0;
        if(kho5Retry<3){kho5Retry++;setTimeout(function(){kho5Fetch(true);},900);}})
      .then(function(d){if(kho5FlightKey===key){kho5Flight=null;kho5FlightKey="";}return d;});
    return kho5Flight;
  }
  /* Phương án A (June chốt 31/12): delta phiếu cân/phiếu Kho/
     đề xuất tự làm tươi KPI Admin Kho, gộp tối đa 1 lượt/5 giây
     (lượt dồn chạy trailing đúng mốc 5 giây), chỉ khi màn Admin
     Kho đang mở và tab đang hiện. Dự phòng 60 giây cùng điều
     kiện — không polling toàn app. */
  function kho5DeltaRefresh(){
    if(!adminKho5Open())return;
    if(document.hidden){kho5DeltaPending=true;return;}
    var wait=5000-(Date.now()-kho5DeltaAt);
    if(wait>0){
      kho5DeltaPending=true;
      if(!kho5DeltaTimer)kho5DeltaTimer=setTimeout(function(){
        kho5DeltaTimer=null;
        if(kho5DeltaPending){kho5DeltaPending=false;kho5DeltaRefresh();}
      },wait);
      return;
    }
    kho5DeltaPending=false;kho5DeltaAt=Date.now();
    kho5Fetch(true);
  }
  window.vitotAdminKho5DeltaRefresh=kho5DeltaRefresh;
  document.addEventListener("visibilitychange",function(){
    if(!document.hidden&&kho5DeltaPending)kho5DeltaRefresh();
  });
  setInterval(function(){
    if(!document.hidden&&adminKho5Open())kho5Fetch(true);
  },60000);
  function kho5Counts(){
    var r=kho5Dates();
    if(kho5Range&&kho5Range.range&&kho5Range.range.from===r[0]&&kho5Range.range.to===r[1])
      return {weighWaiting:num(kho5Range.weighWaiting),weighTotal:num(kho5Range.weighTotal),
        proposalsPending:num(kho5Range.proposalsPending),slipsToday:kho5Range.slipsToday||{in:0,out:0,process:0}};
    kho5Fetch(false);
    var c=counts();
    if(c.range&&c.range.from===r[0]&&c.range.to===r[1]&&summary)
      return {weighWaiting:c.weighWaiting,weighTotal:c.weighTotal||0,
        proposalsPending:c.proposalsPending,slipsToday:c.slipsToday||{in:0,out:0,process:0}};
    return {loading:true,weighWaiting:null,weighTotal:null,
      proposalsPending:null,slipsToday:{in:null,out:null,process:null}};
  }
  function kho5Esc(v){return typeof esc==="function"?esc(v==null?"":v):String(v==null?"":v);}
  function kho5Time(v){
    var t=String(v||""); if(!t)return "—";
    var d=new Date(t);
    if(!isNaN(d)&&/T|\d{4}-\d{2}-\d{2}/.test(t))
      return d.toLocaleString("vi-VN",{timeZone:"Asia/Bangkok",day:"2-digit",month:"2-digit",year:"numeric",hour:"2-digit",minute:"2-digit",hour12:false}).replace(",","");
    return t;
  }
  function kho5Status(v){
    var t=String(v||"—"), cls="vt-k5-st";
    if(/hủy|huỷ|kho cần sửa/i.test(t))cls+=" bad";
    else if(/chờ/i.test(t))cls+=" warn";
    else if(/đã|POS tự/i.test(t))cls+=" ok";
    return '<span class="'+cls+'">'+kho5Esc(t)+'</span>';
  }
  function kho5SyncKpi(kind,total){
    var r=kho5Dates();
    if(!kho5Range||!kho5Range.range||kho5Range.range.from!==r[0]||kho5Range.range.to!==r[1])
      kho5Range={range:{from:r[0],to:r[1]},weighWaiting:0,weighTotal:0,proposalsPending:0,slipsToday:{in:0,out:0,process:0}};
    if(kind==="weigh")kho5Range.weighTotal=total;
    else if(kind==="proposal")kho5Range.proposalsPending=total;
    else {kho5Range.slipsToday=kho5Range.slipsToday||{};kho5Range.slipsToday[kind]=total;}
    kho5Key=r[0]+"|"+r[1];kho5At=Date.now();
    document.querySelectorAll('[data-kho5-detail="'+kind+'"]').forEach(function(el){
      el.querySelectorAll(".num,.vt-k5-count").forEach(function(n){n.textContent=String(total);});
    });
  }
  function kho5OpenWide(title,sub,body){
    openModal(title,sub,body,"",null);
    var m=document.querySelector(".modal");
    if(m){m.classList.add("wide","report-wide","vt-kho5-modal");
      m.style.width="min(1180px,96vw)";m.style.maxWidth="1180px";}
  }
  var KHO5_CSS='<style>'
    +'.vt-kho5-modal{width:min(1180px,96vw)!important;max-width:1180px!important}'
    +'.vt-k5-wrap{overflow:auto;max-height:68dvh;border:1px solid var(--line,#dfe8e1);border-radius:12px;background:var(--surface,#fff)}'
    +'.vt-k5-table{width:100%;min-width:980px;border-collapse:separate;border-spacing:0;font-size:13.5px}'
    +'.vt-k5-table th{position:sticky;top:0;z-index:1;background:#e9f4ec;color:#14532d;text-align:left;white-space:nowrap;padding:11px 12px;border-bottom:1px solid #cfe3d4;font-size:12px;text-transform:uppercase;letter-spacing:.02em}'
    +'.vt-k5-table td{padding:10px 12px;border-bottom:1px solid var(--line,#e7eee9);vertical-align:top;line-height:1.35}'
    +'.vt-k5-table tbody tr:nth-child(even){background:#f7fbf8}.vt-k5-table tbody tr:hover{background:#eef7f0}'
    +'.vt-k5-stt{width:48px;text-align:center!important;font-weight:800;color:#1F6B2E;white-space:nowrap}'
    +'.vt-k5-code{white-space:nowrap;font-weight:800;color:#14532d;font-variant-numeric:tabular-nums}'
    +'.vt-k5-prod{min-width:240px;max-width:340px;font-weight:600}'
    +'.vt-k5-nowrap{white-space:nowrap}.vt-k5-muted{color:var(--muted,#64746a)}'
    +'.vt-k5-st{display:inline-flex;align-items:center;white-space:nowrap;border-radius:999px;padding:3px 9px;background:#eef2f0;color:#43534a;font-weight:700;font-size:12px}'
    +'.vt-k5-st.ok{background:#e2f3e6;color:#166534}.vt-k5-st.warn{background:#fff3d6;color:#92400e}.vt-k5-st.bad{background:#fde8e8;color:#991b1b}'
    +'.vt-k5-tabs{display:flex;gap:8px;overflow-x:auto;padding:0 0 12px;margin:0 0 2px;scrollbar-width:none}.vt-k5-tabs::-webkit-scrollbar{display:none}'
    +'.vt-k5-tab{flex:0 0 auto;display:inline-flex;align-items:center;gap:7px;border:1px solid #cfe3d4;background:#fff;color:#14532d;border-radius:999px;padding:7px 12px;font:inherit;font-size:13px;font-weight:700;cursor:pointer;white-space:nowrap}'
    +'.vt-k5-tab:hover{background:#eef7f0}.vt-k5-tab.active{background:#1F6B2E;border-color:#1F6B2E;color:#fff}'
    +'.vt-k5-tab b{min-width:22px;text-align:center;background:#e2f3e6;color:#166534;border-radius:999px;padding:1px 7px;font-size:12px;font-variant-numeric:tabular-nums}'
    +'.vt-k5-tab.active b{background:#fff;color:#14532d}'
    +'.vt-k5-empty{padding:34px 18px;text-align:center;color:var(--muted,#64746a);font-weight:600}'
    +'@media(max-width:760px){.vt-kho5-modal{width:100%!important;max-width:100%!important}.vt-k5-wrap{max-height:72dvh;border-radius:10px}.vt-k5-table{min-width:880px;font-size:13px}.vt-k5-prod{min-width:210px}}'
    +'</style>';
  function kho5Detail(kind,label){
    var r=kho5Dates(), period=r[0]===r[1]?r[0].split("-").reverse().join("/"):r[0].split("-").reverse().join("/")+" – "+r[1].split("-").reverse().join("/");
    if(typeof openModal!=="function")return;
    kho5OpenWide("Chi tiết "+label,period,KHO5_CSS+'<div class="vt-k5-empty">Đang tải phiếu thật…</div>');
    var url,mapRows;
    if(kind==="weigh"){
      var todayKey=new Date().toLocaleDateString("en-CA",{timeZone:"Asia/Bangkok"});
      if(r[0]>todayKey||r[1]<todayKey){
        url="/api/legacy/weigh?from="+todayKey+"&to="+todayKey;
        mapRows=function(){return {total:0,rows:[]};};
      }else{
      period=todayKey.split("-").reverse().join("/")+" · chỉ hôm nay";
      url="/api/legacy/weigh?from="+todayKey+"&to="+todayKey;
      mapRows=function(j){
        var fromMs=Date.parse(todayKey+"T00:00:00+07:00"),toMs=fromMs+86400000;
        var rows=(j.requests||[]).filter(function(x){return x.createdMs>=fromMs&&x.createdMs<toMs;});
        var known=kho5Counts(), total=Math.max(rows.length,num(known.weighTotal));
        return {total:total,rows:rows.map(function(x){
          var lines=x.lines||[],sts=[];lines.forEach(function(l){var v=l.statusLabel||l.status;if(v&&sts.indexOf(v)<0)sts.push(v);});
          return [x.code,(lines[0]&&(lines[0].productName||lines[0].name)||"—")+(lines.length>1?" +"+(lines.length-1)+" dòng":""),
            sts.join(", ")||"—",x.saleName||"—",kho5Time(x.createdAt||x.createdMs),x.posOrderId?"POS "+x.posOrderId:"—",sts];})};
      };
      }
    }else if(kind==="proposal"){
      url="/api/legacy/kho/proposals?status=pending&limit=100";
      mapRows=function(j){var rows=j.proposals||[];return {total:num(j.pending)||rows.length,rows:rows.map(function(x){
        return ["DX-"+(x.id||""),x.productName||x.name||"—","Chờ duyệt",x.createdBy||x.creatorName||"—",
          kho5Time(x.createdAt||x.createdAtText),(x.qty!=null?x.qty+" "+(x.unit||""):"—")+(x.expectedDate?" · về "+x.expectedDate:""),["Chờ duyệt"]];})};};
    }else{
      url="/api/legacy/kho/slips?type="+kind+"&from="+r[0]+"&to="+r[1]+"&excludeVoid=1&page=1&size=100";
      mapRows=function(j){var rows=j.slips||[];return {total:num(j.total)||rows.length,rows:rows.map(function(x){
        var lines=x.lines||[],pc=x.posConfirm||{},stShort=pc.status==="not_required"?"POS tự trừ tồn":(pc.confirmed&&pc.posSlipId?"Đã đẩy POS":(pc.returned||pc.status==="returned_to_warehouse"?"Kho cần sửa":"Chờ Kế toán xác nhận")),
          st=stShort==="Đã đẩy POS"?"Đã đẩy POS · ID "+pc.posSlipId:stShort,
          purpose=kind==="out"?(x.exportType||"Chưa ghi mục đích"):null;
        return [x.code,(lines[0]&&(lines[0].name||lines[0].prod||lines[0].finishedName)||"—")+(lines.length>1?" +"+(lines.length-1)+" dòng":""),
          purpose?purpose+" · "+st:st,x.creatorName||x.by||"—",kho5Time(x.createdAt||x.time),x.warehouse||"—",
          purpose?[purpose,stShort]:[stShort]];})};};
    }
    window.vitotApiFetch(url,null,{noDedupe:true}).then(function(j){
      var d=mapRows(j);
      kho5SyncKpi(kind,d.total);
      /* 31/12 June: thay chip ngày/số phiếu/KPI bằng tab lọc
         trạng thái/mục đích thực tế, mỗi tab kèm số lượng. */
      var order=["Chờ cân","Đã cân","Chờ xác nhận","Đã đặt hàng","Đã mua","Hủy",
        "Chờ Kế toán xác nhận","Kho cần sửa","Đã đẩy POS","POS tự trừ tồn",
        "Sang chế biến","Xuất bán","Hủy hàng hỏng","Chuyển kho",
        "Bán hàng yêu cầu cân","Bán hàng (yêu cầu cân)","Chưa ghi mục đích","Chờ duyệt"];
      var counts={};
      d.rows.forEach(function(row){(row[6]||[]).forEach(function(k){
        if(k)counts[k]=(counts[k]||0)+1;});});
      var keys=Object.keys(counts).sort(function(a,b){
        var ia=order.indexOf(a),ib=order.indexOf(b);
        return (ia<0?999:ia)-(ib<0?999:ib)||a.localeCompare(b,"vi");});
      var active="";
      function tabsHtml(){
        return '<div class="vt-k5-tabs" role="tablist" aria-label="Lọc trạng thái">'
          +'<button type="button" class="vt-k5-tab'+(active===""?" active":"")
          +'" data-kho5-filter="" role="tab" aria-selected="'+(active==="")+'">Tất cả <b>'
          +d.rows.length+"</b></button>"
          +keys.map(function(k){
            return '<button type="button" class="vt-k5-tab'+(active===k?" active":"")
              +'" data-kho5-filter="'+kho5Esc(k)+'" role="tab" aria-selected="'
              +(active===k)+'">'+kho5Esc(k)+" <b>"+counts[k]+"</b></button>";}).join("")
          +"</div>";
      }
      function bodyHtml(){
        var rows=active?d.rows.filter(function(row){
          return (row[6]||[]).indexOf(active)>=0;}):d.rows;
        if(!rows.length)
          return KHO5_CSS+tabsHtml()
            +'<div class="vt-k5-wrap"><div class="vt-k5-empty">Không có phiếu nào trong kỳ này.</div></div>';
        return KHO5_CSS+tabsHtml()
          +'<div class="vt-k5-wrap"><table class="vt-k5-table"><thead><tr>'
          +'<th class="vt-k5-stt">STT</th>'
          +["Mã phiếu","Sản phẩm","Trạng thái / mục đích","Người tạo","Thời gian","Kho / ghi chú"].map(function(h){return "<th>"+h+"</th>";}).join("")
          +"</tr></thead><tbody>"+rows.map(function(row,i){
            return '<tr><td class="vt-k5-stt">'+(i+1)+'</td>'
              +'<td class="vt-k5-code">'+kho5Esc(row[0])+'</td>'
              +'<td class="vt-k5-prod">'+kho5Esc(row[1])+'</td>'
              +'<td class="vt-k5-nowrap">'+kho5Status(row[2])+'</td>'
              +'<td class="vt-k5-nowrap">'+kho5Esc(row[3])+'</td>'
              +'<td class="vt-k5-nowrap vt-k5-muted">'+kho5Esc(row[4])+'</td>'
              +'<td class="vt-k5-nowrap vt-k5-muted">'+kho5Esc(row[5])+'</td></tr>';}).join("")
          +"</tbody></table></div>"
          +(d.total>d.rows.length?'<p class="vt-k5-muted">Hiển thị '+d.rows.length+" / "+d.total+" phiếu.</p>":"");
      }
      function renderDetail(first){
        var oldTabs=document.querySelector(".vt-k5-tabs"),
          tabsLeft=oldTabs?oldTabs.scrollLeft:0;
        if(first||!document.getElementById("modalBody"))
          kho5OpenWide("Chi tiết "+label,period+" · "+d.total+" phiếu",bodyHtml());
        else document.getElementById("modalBody").innerHTML=bodyHtml();
        var tabs=document.querySelector(".vt-k5-tabs");
        if(tabs)tabs.scrollLeft=tabsLeft;
        document.querySelectorAll("[data-kho5-filter]").forEach(function(b){
          b.addEventListener("click",function(){
            active=b.getAttribute("data-kho5-filter")||"";
            renderDetail(false);
          });});
      }
      renderDetail(true);
    }).catch(function(){kho5OpenWide("Chi tiết "+label,period,KHO5_CSS+'<div class="vt-k5-empty">Chưa tải được phiếu thật, thử lại sau.</div>');});
  }
  document.addEventListener("click",function(e){
    var b=e.target.closest&&e.target.closest("[data-kho5-detail]");
    if(!b)return;e.preventDefault();
    kho5Detail(b.getAttribute("data-kho5-detail"),b.getAttribute("data-kho5-label")||"Kho");
  });
  document.addEventListener("click",function(e){
    var b=e.target.closest&&e.target.closest("[data-kho5-period]");
    if(!b)return; kho5Period=b.getAttribute("data-kho5-period");kho5Range=null;kho5Retry=0;kho5At=0;
    if(kho5Period!=="custom")kho5Fetch(true);
    else if(typeof renderPreservingScroll==="function")renderPreservingScroll();
  });
  document.addEventListener("change",function(e){
    if(e.target.id==="kho5From")kho5From=e.target.value;
    if(e.target.id==="kho5To")kho5To=e.target.value;
    if(kho5Period==="custom"&&kho5From&&kho5To)kho5Fetch(true);
  });
  function adminKho5Table(st,c){
    var rows=[["Chế biến",st.process,"phiếu trong kỳ","process"],
      ["Xuất",st.out,"phiếu trong kỳ","out"],["Nhập",st.in,"phiếu trong kỳ","in"],
      ["Phiếu cân",c.weighTotal,c.loading?"đang đồng bộ dữ liệu":"phiếu hôm nay · "+c.weighWaiting+" chờ cân","weigh"],
      ["Đề xuất nhập",c.proposalsPending,"đề xuất chờ duyệt","proposal"]];
    var total=rows.reduce(function(t,r){return t+(r[1]==null?0:r[1]);},0);
    function pct(n){return total&&n!=null?Math.round(n*1000/total)/10:0;}
    var body=rows.map(function(r){
      var pc=pct(r[1]);
      return '<tr data-kho5-detail="'+r[3]+'" data-kho5-label="'+esc(r[0])+'" style="cursor:pointer" title="Xem chi tiết"><td style="white-space:nowrap"><b>'+esc(r[0])+'</b></td>'
        +'<td class="vt-k5-count" style="white-space:nowrap;text-align:right">'+(r[1]==null?"…":r[1])+'</td>'
        +'<td style="white-space:nowrap;text-align:right">'+(r[1]==null?"…":String(pc).replace(".",",")+"%")+'</td>'
        +'<td style="min-width:180px"><div style="height:10px;border-radius:999px;background:var(--line,#e5eae6);overflow:hidden">'
        +'<div style="height:100%;width:'+pc+'%;background:#1F6B2E;border-radius:999px"></div></div></td>'
        +'<td style="white-space:nowrap">'+esc(r[2])+'</td></tr>';
    }).join("");
    return '<div class="panel" style="margin-top:12px"><div class="panel-head">'
      +'<span class="chip teal">'+ic("chart")+'</span><h3>Tỉ lệ chế biến · xuất nhập · đề xuất</h3></div>'
      +'<div style="overflow-x:auto"><table style="width:100%;min-width:720px;border-collapse:collapse">'
      +'<thead><tr><th style="text-align:left;white-space:nowrap">Chỉ số</th>'
      +'<th style="text-align:right;white-space:nowrap">Số phiếu</th>'
      +'<th style="text-align:right;white-space:nowrap">Tỉ lệ</th>'
      +'<th style="text-align:left;white-space:nowrap">Trực quan</th>'
      +'<th style="text-align:left;white-space:nowrap">Ghi chú</th></tr></thead>'
      +'<tbody>'+body+'</tbody>'
      +'<tfoot><tr><td><b>Tổng 5 chỉ số</b></td><td style="text-align:right"><b>'+(c.loading?"…":total)+'</b></td>'
      +'<td style="text-align:right"><b>'+(c.loading?"…":(total?"100%":"0%"))+'</b></td><td></td>'
      +'<td style="white-space:nowrap">Tỉ lệ trên tổng 5 chỉ số</td></tr></tfoot>'
      +'</table></div></div>';
  }
  if(window.CUSTOM){
    CUSTOM.adminKho5=function(){
      var c=kho5Counts(), st=c.slipsToday||{in:0,out:0,process:0};
      var periods=[["today","Hôm nay"],["yesterday","Hôm qua"],["7d","7 ngày"],["month","Tháng này"],["custom","Tùy chọn"]];
      var filter='<div class="sm-card"><div class="sm-top"><div><h2>Kho</h2></div></div>'
        +'<div class="sm-periods" role="group" aria-label="Kỳ Kho">'
        +periods.map(function(x){return '<button type="button" data-kho5-period="'+x[0]+'" aria-pressed="'+(kho5Period===x[0])+'">'+x[1]+'</button>';}).join("")
        +'</div>'
        +(kho5Period==="custom"?'<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px"><input type="date" id="kho5From" value="'+esc(kho5From)+'"><input type="date" id="kho5To" value="'+esc(kho5To)+'"></div>':"")
        +'</div>';
      var cards=[
        ["out","Xuất",st.out,c.loading?"đang đồng bộ dữ liệu":"phiếu trong kỳ","out"],
        ["in","Nhập",st.in,c.loading?"đang đồng bộ dữ liệu":"phiếu trong kỳ","in"],
        ["refresh","Chế biến",st.process,c.loading?"đang đồng bộ dữ liệu":"phiếu trong kỳ","process"],
        ["scale","Phiếu cân",c.weighTotal,c.loading?"đang đồng bộ dữ liệu":"phiếu hôm nay · "+c.weighWaiting+" chờ cân","weigh"],
        ["flag","Đề xuất nhập",c.proposalsPending,c.loading?"đang đồng bộ dữ liệu":"đề xuất chờ duyệt","proposal"]
      ];
      return filter+'<style>.vt-kho5{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:12px}'
        +'@media(max-width:760px){.vt-kho5{grid-template-columns:repeat(2,minmax(0,1fr))}.vt-kho5>*:last-child{grid-column:span 2}}</style>'
        +'<div class="kpi-grid admin-kpis vt-kho5">'
        +cards.map(function(m){
          return '<button type="button" class="kpi" data-kho5-detail="'+m[4]+'" data-kho5-label="'+esc(m[1])+'" title="Xem chi tiết '+esc(m[1])+'" style="text-align:left;cursor:pointer;font:inherit">'
            +'<span class="lbl">'+ic(m[0],"sm")+esc(m[1])+'</span><span class="num">'+(m[2]==null?"…":m[2])+'</span>'
            +'<div class="sub"><span>'+esc(m[3])+'</span></div></button>';
        }).join("")+'</div>'
        +adminKho5Table(st,c);
    };
    if(window.S){
      ["admin:vh-kho","giamdoc:vh-kho"].forEach(function(k){
        if(S[k]) S[k]=Object.assign({},S[k],{custom:"adminKho5",hideHead:true});
      });
    }
  }
})();
