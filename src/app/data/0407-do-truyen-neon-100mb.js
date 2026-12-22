"use strict";
/* v66: đo truyền app <-> Neon thật theo Sale/Kho/Ship/Nhân viên.
   Thanh cảnh báo vận hành 100 MB/ngày mỗi Neon; hạn mức Neon
   Console ghi riêng, không nhầm hai số. */
(function(){
  var report=null,busy=false,loadedAt=0,period="today";
  function fmtBytes(n){
    n=Number(n)||0;
    if(n<1024)return n+" B";
    if(n<1048576)return (n/1024).toFixed(n<10240?1:0).replace(".",",")+" KB";
    if(n<1073741824)return (n/1048576).toFixed(n<10485760?2:1).replace(".",",")+" MB";
    return (n/1073741824).toFixed(2).replace(".",",")+" GB";
  }
  function load(force){
    if(window.vitotUiRefreshOnly||busy||(!force&&report&&Date.now()-loadedAt<30000))return;
    busy=true;
    window.vitotApiFetch("/api/connections/neon-transfer")
      .then(function(j){report=j;loadedAt=Date.now();})
      .catch(function(e){if(!report||!(report.groups||[]).length)report={error:(e&&e.message)||"Chưa đo được truyền Neon",groups:[]};})
      .then(function(){busy=false;
        if(state.screen==="cai-dat"||state.screen==="cai-dat-ket-noi")
          renderScreen({preserve:true});});
  }
  function periodLabel(){
    return period==="today"?"Hôm nay":period==="days7"?"7 ngày":"Tháng này";
  }
  function panel(){
    if(typeof isAdminLike==="function"&&!isAdminLike())return "";
    load(false);
    var h=setSub("Truyền dữ liệu app ↔ Neon · reset 00:00 mỗi ngày · cảnh báo 100 MB/ngày mỗi Neon");
    h+='<div class="vt-neon-transfer set-item">'
      +'<div class="vt-neon-transfer-head"><div>'
      +'<b>Đo thật từ máy chủ app</b><span>'
      +(report&&report.note?esc(report.note)
        :"Byte SQL/tham số gửi và byte kết quả nhận, gom theo chức năng.")
      +'</span><span><b>Hạn mức Neon thật:</b> '
      +(report&&report.neonLimitNote?esc(report.neonLimitNote)
        :"xem riêng trên Neon Console theo từng dự án.")
      +'</span></div><button type="button" class="btn tinted sm" '
      +'data-vt-neon-transfer-refresh>'+ic("refresh","sm")
      +(busy?"Đang đo":"Cập nhật số đo")+'</button></div>'
      +'<div class="vt-neon-periods">'
      +[["today","Hôm nay"],["days7","7 ngày"],["month","Tháng này"]]
        .map(function(x){return '<button type="button" class="btn '
          +(period===x[0]?"primary":"gray")+' sm" data-vt-neon-period="'
          +x[0]+'">'+x[1]+'</button>';}).join("")
      +'</div>';
    if(!report)h+='<p class="vt-neon-empty">Đang tải số đo thật…</p>';
    else if(report.error)h+='<p class="vt-neon-empty">'+esc(report.error)+'</p>';
    else{
      h+='<div class="vt-neon-grid">'+(report.groups||[]).map(function(g){
        var today=g.today||{},cur=g[period]||{};
        var pct=Number(g.warningPct)||0;
        var width=Math.min(100,pct);
        var tone=pct>=100?"red":pct>=70?"amber":"green";
        return '<article class="vt-neon-card"><div class="vt-neon-card-head">'
          +'<b>Neon '+esc(g.label)+(g.project?' · '+esc(g.project):'')+'</b>'
          +pill(g.configured?(pct>=100?"Vượt 100 MB":pct>=70?"Sắp chạm 100 MB":"Trong mốc 100 MB"):"Chưa gắn",
            g.configured?tone:"grey")+'</div>'
          +'<div class="vt-neon-bar" role="meter" aria-valuemin="0" '
          +'aria-valuemax="100" aria-valuenow="'+Math.min(100,pct)+'">'
          +'<i class="'+tone+'" style="width:'+width+'%"></i></div>'
          +'<div class="vt-neon-bar-label"><b>'+fmtBytes(today.total)
          +' / 100 MB hôm nay</b><span>'+String(pct).replace(".",",")
          +'% mốc cảnh báo</span></div>'
          +(g.error?'<p class="vt-neon-error">'+esc(g.error)+'</p>':"")
          +'<dl class="vt-neon-stats">'
          +'<div><dt>'+periodLabel()+' · gửi</dt><dd>'+fmtBytes(cur.sent)+'</dd></div>'
          +'<div><dt>'+periodLabel()+' · nhận</dt><dd>'+fmtBytes(cur.received)+'</dd></div>'
          +'<div><dt>Tổng</dt><dd>'+fmtBytes(cur.total)+'</dd></div>'
          +'<div><dt>Số truy vấn</dt><dd>'+Number(cur.queries||0).toLocaleString("vi-VN")+'</dd></div>'
          +'<div><dt>Trung bình/lượt</dt><dd>'+fmtBytes(cur.avgBytes)+'</dd></div>'
          +'<div><dt>'+esc(cur.errorsScope||"Lỗi trong kỳ")+'</dt><dd>'
          +Number(cur.errorsCurrent!=null?cur.errorsCurrent:cur.errors||0).toLocaleString("vi-VN")
          +(Number(cur.errorsAccumulated||0)>0
            ?' <small>(tích lũy trước cắt Kho-2: '
              +Number(cur.errorsAccumulated).toLocaleString("vi-VN")+')</small>'
            :"")
          +'</dd></div>'
          +'<div><dt>Bản ghi lưu trữ</dt><dd>'+Number((g.storage||{}).records||0).toLocaleString("vi-VN")+'</dd></div>'
          +'<div><dt>Bảng dữ liệu</dt><dd>'+Number((g.storage||{}).tables||0).toLocaleString("vi-VN")+'</dd></div>'
          +'</dl>'
          +(period==="today"&&g.projectedTotal!=null
            ?'<p class="vt-neon-top">Dự kiến cuối ngày: <b>'
              +fmtBytes(g.projectedTotal)+" · "
              +String(g.projectedPct).replace(".",",")+"% mốc 100 MB</b>"
              +(g.hoursToLimit!=null?" · chạm mốc sau ~"
                +String(g.hoursToLimit).replace(".",",")+" giờ nữa":"")
              +'</p>':"")
          +'<p class="vt-neon-top">Tốn nhất: <b>'
          +((cur.topFeatures&&cur.topFeatures.length)
            ?cur.topFeatures.map(function(f){return esc(f.name)+" · "+fmtBytes(f.bytes);}).join(" · ")
            :cur.topFeature?esc(cur.topFeature.name)+" · "+fmtBytes(cur.topFeature.bytes)
            :"Chưa có truy vấn trong kỳ")+'</b></p></article>';
      }).join("")+'</div>';
      if(report.measuredAt)
        h+='<p class="vt-neon-measured">Cập nhật '
          +esc(new Date(report.measuredAt).toLocaleString("vi-VN"))
          +' · số chưa gồm TLS/giao thức và truyền nội bộ Neon.</p>';
    }
    return h+'</div>';
  }
  if(typeof connCardsHTML==="function"){
    var orig=connCardsHTML;
    connCardsHTML=function(overview){
      var h=orig(overview);
      return overview?h:h+panel();
    };
  }
  document.addEventListener("click",function(e){
    var p=e.target.closest&&e.target.closest("[data-vt-neon-period]");
    if(p){period=p.getAttribute("data-vt-neon-period");
      renderScreen({preserve:true});return;}
    if(e.target.closest&&e.target.closest("[data-vt-neon-transfer-refresh]")){
      load(true);
    }
  });
})();
/* v2.221226.30: Kho đã chạy vitot-kho-2 qua DATABASE_URL_KHO,
   công cụ sao chép Kho đã gỡ (không chạm Neon Kho cũ). Chỉ còn
   sao chép/đồng bộ Nhân viên sang Neon mới trong Cài đặt Admin
   (Kết nối & đồng bộ); chuỗi đích ở biến *_2 trên Render. */
(function(){
  var DEPTS=[
    {dept:"nhan_vien",title:"Neon Nhân viên mới",dst:"vitot-nhan-vien-2",env:"DATABASE_URL_NHAN_VIEN_2",label:"Nhân viên"}
  ];
  var st={nhan_vien:{busy:false,result:null}};
  function panelOne(d){
    var s=st[d.dept],busy=s.busy,result=s.result;
    var h='<div class="vt-neon-transfer set-item"><div class="vt-neon-transfer-head"><div>'
      +'<b>'+esc(d.title)+'</b><span>June nhập chuỗi kết nối đích thẳng vào biến '+esc(d.env)+' trên Render, không gửi qua chat. '
      +'Sao chép dừng nếu Neon mới đã có dữ liệu; đã sao chép rồi thì dùng Đồng bộ phần phát sinh.</span></div></div>'
      +'<div class="vt-neon-periods">'
      +'<button type="button" class="btn gray sm" data-vt-migrate-dept="'+d.dept+'" data-vt-migrate-mode="inventory"'+(busy?" disabled":"")+'>Kiểm kê '+esc(d.title)+'</button>'
      +'<button type="button" class="btn primary sm" data-vt-migrate-dept="'+d.dept+'" data-vt-migrate-mode="copy"'+(busy?" disabled":"")+'>Sao chép sang '+esc(d.title)+'</button>'
      +'<button type="button" class="btn primary sm" data-vt-migrate-dept="'+d.dept+'" data-vt-migrate-mode="sync"'+(busy?" disabled":"")+'>Đồng bộ phần phát sinh</button>'
      +'<button type="button" class="btn gray sm" data-vt-migrate-dept="'+d.dept+'" data-vt-migrate-mode="verify"'+(busy?" disabled":"")+'>Đối chiếu sau sao chép</button>'
      +'</div>';
    if(busy)h+='<p class="vt-neon-empty">Đang chạy, chờ kết quả…</p>';
    else if(result){
      if(result.error)h+='<p class="vt-neon-error">'+esc(result.error)+'</p>';
      else{
        h+='<p class="vt-neon-top">'+esc(result.note||"")+'</p>';
        if(result.mode==="inventory")h+='<p class="vt-neon-top">Nguồn: <b>'+Number(result.totalRows||0).toLocaleString("vi-VN")
          +' dòng</b> · Neon mới: <b>'+Number(result.targetRows||0).toLocaleString("vi-VN")+' dòng</b></p>';
        if(result.mode==="copy")h+='<p class="vt-neon-top">Đã sao chép: <b>'+Number(result.copiedTotal||0).toLocaleString("vi-VN")+' dòng</b></p>';
        if(result.mode==="sync")h+='<p class="vt-neon-top">Đã đồng bộ: <b>'+Number(result.upsertedTotal||0).toLocaleString("vi-VN")
          +' dòng</b> · xóa <b>'+Number(result.deletedTotal||0).toLocaleString("vi-VN")+' dòng thừa</b> · đối chiếu: <b>'
          +(result.allOk?"Khớp toàn bộ":"Còn lệch, chưa cắt chuyển")+'</b></p>';
        if(result.mode==="verify")h+='<p class="vt-neon-top">Kết quả: <b>'+(result.allOk?"Khớp toàn bộ":"Còn lệch, chưa cắt chuyển")+'</b></p>';
        h+='<dl class="vt-neon-stats">'+(result.tables||[]).map(function(t){
          var right=t.copied!=null?Number(t.copied).toLocaleString("vi-VN")+" dòng đã chép"
            :t.upserted!=null?Number(t.upserted).toLocaleString("vi-VN")+" dòng đồng bộ"
              +(Number(t.deleted||0)?" · xóa "+Number(t.deleted).toLocaleString("vi-VN")+" thừa":"")
              +(t.match==null?"":t.match?" · khớp":" · LỆCH")
            :(t.targetRows==null?"đích chưa có bảng":Number(t.targetRows).toLocaleString("vi-VN")+" dòng đích")
              +(t.match==null?"":t.match?" · khớp":" · LỆCH");
          return '<div><dt>'+esc(t.table)+' · '+(t.sourceRows==null?"nguồn không có":Number(t.sourceRows).toLocaleString("vi-VN")+" dòng nguồn")
            +'</dt><dd>'+esc(right)+'</dd></div>';}).join("")+'</dl>';
      }
    }
    return h+'</div>';
  }
  function panel(){
    if(typeof isAdminLike==="function"&&!isAdminLike())return "";
    var h=setSub("Kho đang chạy vitot-kho-2 · sao chép Nhân viên sang Neon mới, cắt chuyển ngoài khung 21:00–08:00");
    h+='<div class="vt-neon-transfer set-item"><div class="vt-neon-transfer-head"><div>'
      +'<b>Neon Kho · vitot-kho-2</b><span>Đang chạy qua DATABASE_URL_KHO. '
      +'Đã cắt liên kết Neon Kho cũ, không còn sao chép/đồng bộ Kho.</span></div></div></div>';
    return h+DEPTS.map(panelOne).join("");
  }
  if(typeof connCardsHTML==="function"){
    var orig=connCardsHTML;
    connCardsHTML=function(overview){var h=orig(overview);return overview?h:h+panel();};
  }
  function run(d,mode){
    var s=st[d.dept];
    if(s.busy)return;
    s.busy=true;s.result=null;renderScreen({preserve:true});
    window.vitotApiFetch("/api/admin/migrate-kho",{dept:d.dept,mode:mode},{timeout:300000})
      .then(function(j){s.result=j;})
      .catch(function(err){s.result={error:(err&&err.message)||"Chưa thực hiện được, đã báo Admin"};})
      .then(function(){s.busy=false;
        if(state.screen==="cai-dat"||state.screen==="cai-dat-ket-noi")renderScreen({preserve:true});});
  }
  document.addEventListener("click",function(e){
    var b=e.target.closest&&e.target.closest("[data-vt-migrate-mode]");
    if(!b)return;
    var dept=b.getAttribute("data-vt-migrate-dept"),mode=b.getAttribute("data-vt-migrate-mode");
    var d=DEPTS.filter(function(x){return x.dept===dept;})[0];
    if(!d||st[dept].busy)return;
    /* Hộp xác nhận trong trang như copy v14 (confirm() native bị
       trình duyệt tự hủy). Hủy/Đóng không gọi API. */
    if(mode==="copy"||mode==="sync"){
      var isCopy=mode==="copy";
      openModal((isCopy?"Sao chép":"Đồng bộ phần phát sinh")+" Neon "+d.label+" sang Neon mới?",
        (isCopy?"Sao chép toàn bộ Neon "+d.label+" cũ sang Neon mới "+d.dst+". Sao chép dừng nếu Neon mới đã có dữ liệu."
          :"Đồng bộ phần phát sinh từ Neon "+d.label+" cũ sang Neon mới "+d.dst+": cập nhật/thêm dòng theo khóa chính, xóa dòng đích không còn ở nguồn, xong tự đối chiếu.")
        +" App vẫn chạy Neon cũ, chưa cắt chuyển.",
        '<p class="report-note">Đây là bản chụp tại thời điểm chạy: '
        +'ghi mới trong giờ vận hành vẫn vào Neon cũ. '
        +'Cắt chuyển làm ngoài khung 21:00–08:00 sau lượt đồng bộ cuối.</p>',
        isCopy?"Xác nhận sao chép":"Xác nhận đồng bộ",function(){
          if(st[dept].busy)return false;
          closeModal();
          run(d,mode);
          return false;
        });
      return;
    }
    run(d,mode);
  });
})();
