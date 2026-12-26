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
      var m=r.mismatch===true||(r.diff!=null&&num(r.diff)!==0);
      if(o)out++; if(l)low++; if(m)mis++; if(o||l||m)alert++;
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
      weighWaiting:num(d.weighWaiting),stockAlerts:num(d.stockAlerts),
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
      ["alert","Lệch tồn",c.mismatch+" <small>mặt hàng</small>","warn"],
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
      ["Lệch tồn so POS",c.mismatch+" mặt hàng","ton-kho"]
    ];};
  }
  /* Danh sách cảnh báo tồn: cùng cờ định nghĩa với summary. */
  if(typeof window.invAlerts==="function"||true){
    window.invAlerts=function(){
      return ((window.state&&state.inventory)||[])
        .filter(function(r){ return r.stockAlert===true
          ||r.outStock===true||r.lowStock===true||r.mismatch===true; })
        .map(function(r){
          var kind=r.outStock?"out":(r.lowStock?"low":"mismatch");
          return Object.assign({},r,{kind:kind,
            label:kind==="out"?"Hết hàng":kind==="low"?"Sắp hết":"Lệch tồn"});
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
            ["Lệch tồn",c.mismatch+" mặt hàng"],
            ["Đề xuất chờ duyệt",c.proposalsPending+" đề xuất"]
          ];
          b.note="Hết "+c.outStock+" · Sắp hết "+c.lowStock
            +" · Lệch "+c.mismatch+" mặt hàng";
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

  var kho5Period="today", kho5Range=null, kho5From="", kho5To="";
  function kho5Dates(){
    var now=new Date(), fmt=function(d){return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");};
    var today=fmt(now);
    if(kho5Period==="yesterday"){var y=new Date(now);y.setDate(y.getDate()-1);return[fmt(y),fmt(y)];}
    if(kho5Period==="7d"){var a=new Date(now);a.setDate(a.getDate()-6);return[fmt(a),today];}
    if(kho5Period==="month")return[today.slice(0,8)+"01",today];
    if(kho5Period==="custom"&&kho5From&&kho5To)return[kho5From,kho5To];
    return[today,today];
  }
  function kho5Fetch(){
    var r=kho5Dates();
    if(!window.vitotApiFetch)return;
    window.vitotApiFetch("/api/legacy/kho/summary?from="+r[0]+"&to="+r[1])
      .then(function(d){kho5Range=d;applySummary(d);
        if(typeof renderPreservingScroll==="function")renderPreservingScroll();})
      .catch(function(){});
  }
  document.addEventListener("click",function(e){
    var b=e.target.closest&&e.target.closest("[data-kho5-period]");
    if(!b)return; kho5Period=b.getAttribute("data-kho5-period");
    if(kho5Period!=="custom")kho5Fetch();
    else if(typeof renderPreservingScroll==="function")renderPreservingScroll();
  });
  document.addEventListener("change",function(e){
    if(e.target.id==="kho5From")kho5From=e.target.value;
    if(e.target.id==="kho5To")kho5To=e.target.value;
    if(kho5Period==="custom"&&kho5From&&kho5To)kho5Fetch();
  });
  function adminKho5Table(st,c){
    var rows=[["Chế biến",st.process,"phiếu trong kỳ"],
      ["Xuất",st.out,"phiếu trong kỳ"],["Nhập",st.in,"phiếu trong kỳ"],
      ["Đề xuất nhập",c.proposalsPending,"đề xuất chờ duyệt"]];
    var total=rows.reduce(function(t,r){return t+r[1];},0);
    function pct(n){return total?Math.round(n*1000/total)/10:0;}
    var body=rows.map(function(r){
      var pc=pct(r[1]);
      return '<tr><td style="white-space:nowrap"><b>'+esc(r[0])+'</b></td>'
        +'<td style="white-space:nowrap;text-align:right">'+r[1]+'</td>'
        +'<td style="white-space:nowrap;text-align:right">'+String(pc).replace(".",",")+'%</td>'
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
      +'<tfoot><tr><td><b>Tổng 4 chỉ số</b></td><td style="text-align:right"><b>'+total+'</b></td>'
      +'<td style="text-align:right"><b>'+(total?"100%":"0%")+'</b></td><td></td>'
      +'<td style="white-space:nowrap">Tỉ lệ trên tổng 4 chỉ số</td></tr></tfoot>'
      +'</table></div></div>';
  }
  if(window.CUSTOM){
    CUSTOM.adminKho5=function(){
      var c=counts(), st=c.slipsToday||{in:0,out:0,process:0};
      var periods=[["today","Hôm nay"],["yesterday","Hôm qua"],["7d","7 ngày"],["month","Tháng này"],["custom","Tùy chọn"]];
      var filter='<div class="sm-card"><div class="sm-top"><div><h2>Kho</h2></div></div>'
        +'<div class="sm-periods" role="group" aria-label="Kỳ Kho">'
        +periods.map(function(x){return '<button type="button" data-kho5-period="'+x[0]+'" aria-pressed="'+(kho5Period===x[0])+'">'+x[1]+'</button>';}).join("")
        +'</div>'
        +(kho5Period==="custom"?'<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px"><input type="date" id="kho5From" value="'+esc(kho5From)+'"><input type="date" id="kho5To" value="'+esc(kho5To)+'"></div>':"")
        +'</div>';
      var cards=[
        ["out","Xuất",st.out,"phiếu trong kỳ","kho-so"],
        ["in","Nhập",st.in,"phiếu trong kỳ","kho-so"],
        ["refresh","Chế biến",st.process,"phiếu trong kỳ","kho-so"],
        ["scale","Phiếu cân",c.weighWaiting,"phiếu chờ cân","kho-so"],
        ["flag","Đề xuất nhập",c.proposalsPending,"đề xuất chờ duyệt","de-xuat-nhap"]
      ];
      return filter+'<style>.vt-kho5{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:12px}'
        +'@media(max-width:760px){.vt-kho5{grid-template-columns:repeat(2,minmax(0,1fr))}.vt-kho5>*:last-child{grid-column:span 2}}</style>'
        +'<div class="kpi-grid admin-kpis vt-kho5">'
        +cards.map(function(m){
          return '<button type="button" class="kpi" data-go="'+m[4]+'" style="text-align:left;cursor:pointer;font:inherit">'
            +'<span class="lbl">'+ic(m[0],"sm")+esc(m[1])+'</span><span class="num">'+m[2]+'</span>'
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
