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
  function kho5Dates(){
    var now=new Date(), fmt=function(d){return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");};
    var today=fmt(now);
    if(kho5Period==="yesterday"){var y=new Date(now);y.setDate(y.getDate()-1);return[fmt(y),fmt(y)];}
    if(kho5Period==="7d"){var a=new Date(now);a.setDate(a.getDate()-6);return[fmt(a),today];}
    if(kho5Period==="month")return[today.slice(0,8)+"01",today];
    if(kho5Period==="custom"&&kho5From&&kho5To)return[kho5From,kho5To];
    return[today,today];
  }
  function kho5Fetch(force){
    var r=kho5Dates(), key=r[0]+"|"+r[1];
    if(!window.vitotApiFetch)return;
    if(!force&&kho5Key===key&&Date.now()-kho5At<15000)return;
    kho5Key=key;kho5At=Date.now();
    window.vitotApiFetch("/api/legacy/kho/summary?from="+r[0]+"&to="+r[1])
      .then(function(d){if(kho5Key!==key)return;kho5Range=d;
        if(kho5Period==="today")applySummary(d);
        if(typeof renderPreservingScroll==="function")renderPreservingScroll();})
      .catch(function(){kho5At=0;});
  }
  function kho5Counts(){
    var r=kho5Dates();
    if(kho5Range&&kho5Range.range&&kho5Range.range.from===r[0]&&kho5Range.range.to===r[1])
      return {weighWaiting:num(kho5Range.weighWaiting),weighTotal:num(kho5Range.weighTotal),
        proposalsPending:num(kho5Range.proposalsPending),slipsToday:kho5Range.slipsToday||{in:0,out:0,process:0}};
    kho5Fetch(false);
    var c=counts();return {weighWaiting:c.weighWaiting,weighTotal:c.weighTotal||0,
      proposalsPending:c.proposalsPending,slipsToday:c.slipsToday||{in:0,out:0,process:0}};
  }
  function kho5Esc(v){return typeof esc==="function"?esc(v==null?"":v):String(v==null?"":v);}
  function kho5Detail(kind,label){
    var r=kho5Dates(), period=r[0]===r[1]?r[0].split("-").reverse().join("/"):r[0].split("-").reverse().join("/")+" – "+r[1].split("-").reverse().join("/");
    if(typeof openModal!=="function")return;
    openModal("Chi tiết "+label,period,"<p>Đang tải phiếu thật…</p>","",null);
    var url,mapRows;
    if(kind==="weigh"){
      url="/api/legacy/weigh?from="+r[0]+"&to="+r[1];
      mapRows=function(j){
        var fromMs=Date.parse(r[0]+"T00:00:00+07:00"),toMs=Date.parse(r[1]+"T00:00:00+07:00")+86400000;
        var rows=(j.requests||[]).filter(function(x){return x.createdMs>=fromMs&&x.createdMs<toMs;});
        return {total:rows.length,rows:rows.map(function(x){
          var lines=x.lines||[],sts=[];lines.forEach(function(l){var v=l.statusLabel||l.status;if(v&&sts.indexOf(v)<0)sts.push(v);});
          return [x.code,(lines[0]&&(lines[0].productName||lines[0].name)||"—")+(lines.length>1?" +"+(lines.length-1)+" dòng":""),
            sts.join(", ")||"—",x.saleName||"—",x.createdAt||"—",x.posOrderId?"POS "+x.posOrderId:"—"];})};
      };
    }else if(kind==="proposal"){
      url="/api/legacy/kho/proposals?status=pending&limit=100";
      mapRows=function(j){var rows=j.proposals||[];return {total:num(j.pending)||rows.length,rows:rows.map(function(x){
        return ["DX-"+(x.id||""),x.productName||x.name||"—","Chờ duyệt",x.createdBy||x.creatorName||"—",
          x.createdAt||x.createdAtText||"—",(x.qty!=null?x.qty+" "+(x.unit||""):"—")+(x.expectedDate?" · về "+x.expectedDate:"")];})};};
    }else{
      url="/api/legacy/kho/slips?type="+kind+"&from="+r[0]+"&to="+r[1]+"&excludeVoid=1&page=1&size=100";
      mapRows=function(j){var rows=j.slips||[];return {total:num(j.total)||rows.length,rows:rows.map(function(x){
        var lines=x.lines||[],pc=x.posConfirm||{},st=pc.status==="not_required"?"POS tự trừ tồn":(pc.confirmed&&pc.posSlipId?"Đã đẩy POS · ID "+pc.posSlipId:(pc.returned||pc.status==="returned_to_warehouse"?"Kho cần sửa":"Chờ Kế toán xác nhận"));
        return [x.code,(lines[0]&&(lines[0].name||lines[0].prod||lines[0].finishedName)||"—")+(lines.length>1?" +"+(lines.length-1)+" dòng":""),
          kind==="out"?(x.exportType||"Chưa ghi mục đích")+" · "+st:st,x.creatorName||x.by||"—",x.createdAt||x.time||"—",x.warehouse||"—"];})};};
    }
    window.vitotApiFetch(url).then(function(j){
      var d=mapRows(j),body;
      if(!d.rows.length)body="<p>Không có phiếu nào trong kỳ này.</p>";
      else body='<div style="overflow-x:auto"><table style="width:100%;min-width:760px;border-collapse:collapse"><thead><tr>'
        +["Mã phiếu","Sản phẩm","Trạng thái / mục đích","Người tạo","Thời gian","Kho / ghi chú"].map(function(h){return '<th style="text-align:left;white-space:nowrap">'+h+"</th>";}).join("")
        +"</tr></thead><tbody>"+d.rows.map(function(row){return "<tr>"+row.map(function(v){return "<td>"+kho5Esc(v)+"</td>";}).join("")+"</tr>";}).join("")
        +"</tbody></table></div>"+(d.total>d.rows.length?'<p>Hiển thị '+d.rows.length+" / "+d.total+" phiếu.</p>":"");
      openModal("Chi tiết "+label,period+" · "+d.total+" phiếu",body,"",null);
    }).catch(function(){openModal("Chi tiết "+label,period,"<p>Chưa tải được phiếu thật, thử lại sau.</p>","",null);});
  }
  document.addEventListener("click",function(e){
    var b=e.target.closest&&e.target.closest("[data-kho5-detail]");
    if(!b)return;e.preventDefault();
    kho5Detail(b.getAttribute("data-kho5-detail"),b.getAttribute("data-kho5-label")||"Kho");
  });
  document.addEventListener("click",function(e){
    var b=e.target.closest&&e.target.closest("[data-kho5-period]");
    if(!b)return; kho5Period=b.getAttribute("data-kho5-period");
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
      ["Phiếu cân",c.weighTotal||0,"phiếu trong kỳ · "+c.weighWaiting+" chờ cân","weigh"],
      ["Đề xuất nhập",c.proposalsPending,"đề xuất chờ duyệt","proposal"]];
    var total=rows.reduce(function(t,r){return t+r[1];},0);
    function pct(n){return total?Math.round(n*1000/total)/10:0;}
    var body=rows.map(function(r){
      var pc=pct(r[1]);
      return '<tr data-kho5-detail="'+r[3]+'" data-kho5-label="'+esc(r[0])+'" style="cursor:pointer" title="Xem chi tiết"><td style="white-space:nowrap"><b>'+esc(r[0])+'</b></td>'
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
      +'<tfoot><tr><td><b>Tổng 5 chỉ số</b></td><td style="text-align:right"><b>'+total+'</b></td>'
      +'<td style="text-align:right"><b>'+(total?"100%":"0%")+'</b></td><td></td>'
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
        ["out","Xuất",st.out,"phiếu trong kỳ","out"],
        ["in","Nhập",st.in,"phiếu trong kỳ","in"],
        ["refresh","Chế biến",st.process,"phiếu trong kỳ","process"],
        ["scale","Phiếu cân",c.weighTotal||0,"phiếu trong kỳ · "+c.weighWaiting+" chờ cân","weigh"],
        ["flag","Đề xuất nhập",c.proposalsPending,"đề xuất chờ duyệt","proposal"]
      ];
      return filter+'<style>.vt-kho5{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:12px}'
        +'@media(max-width:760px){.vt-kho5{grid-template-columns:repeat(2,minmax(0,1fr))}.vt-kho5>*:last-child{grid-column:span 2}}</style>'
        +'<div class="kpi-grid admin-kpis vt-kho5">'
        +cards.map(function(m){
          return '<button type="button" class="kpi" data-kho5-detail="'+m[4]+'" data-kho5-label="'+esc(m[1])+'" title="Xem chi tiết '+esc(m[1])+'" style="text-align:left;cursor:pointer;font:inherit">'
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
