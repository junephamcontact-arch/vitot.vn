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
          +'<b>Neon '+esc(g.label)+'</b>'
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
          +'<div><dt>Lỗi</dt><dd>'+Number(cur.errors||0).toLocaleString("vi-VN")+'</dd></div>'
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
