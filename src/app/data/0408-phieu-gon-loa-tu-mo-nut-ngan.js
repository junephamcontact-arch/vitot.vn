"use strict";
/* v67 June: phiếu dài tiêu đề chỉ số dòng + mã; phiếu xuất có kho
   mặc định 263 Hoàng Văn Thái; mọi danh sách phiếu một ô tìm trống
   đầu trang; bỏ nhãn Dữ liệu thật; loa tự mở quét mã + cân. */
(function(){
  var DEFAULT_WH="Hà Nội - 263 Hoàng Văn Thái, Thanh Xuân";
  function lineCount(s){return (s&&s.lines&&s.lines.length)||1;}
  function slipTitle(kind,s){
    return (kind==="in"?"Phiếu nhập ":"Phiếu xuất ")
      +lineCount(s)+" dòng · "+s.id;
  }
  function whOf(s){return (s&&s.warehouse)||DEFAULT_WH;}

  /* Thẻ phiếu: tiêu đề gọn, kho nhập/xuất luôn hiện, tìm vẫn khớp
     từng sản phẩm trong dòng phiếu. */
  if(typeof stockCardHTML==="function"){
    stockCardHTML=function(kind,s){
      var title=slipTitle(kind,s);
      var sub=(kind==="in"?"Kho nhập: ":"Kho xuất: ")+whOf(s)
        +(s.why?" · "+s.why:"")+" · "+s.time;
      var acts=[["Chi tiết","stock-detail",kind+"|"+s.id,"gray","eye"]];
      if(kind==="out"&&s.why==="Sang chế biến"&&s.status==="Còn tồn")
        acts.unshift(["Mở chế biến","go","kho:che-bien","tinted","refresh"]);
      var hasPhoto=s.hasPhoto!=null?s.hasPhoto:!!s.photoLabel;
      var search=[s.id,title,s.prod,s.by,s.why||"",s.status,s.time,whOf(s)]
        .concat((s.lines||[]).map(function(l){return l.prod;}))
        .join(" ");
      return '<div class="card item-card stock-card" data-search="'
        +esc(search)+'"><div class="stock-main">'
        +(hasPhoto&&typeof stockPhotoHTML==="function"
          ?stockPhotoHTML(kind,s):"")
        +'<div class="stock-info"><h4>'+esc(title)+' '
        +pill(s.cancelled?"Đã hủy":s.status,s.cancelled?"red":s.tone)
        +'</h4><div class="stock-sub">'+esc(sub)+'</div>'
        +actorLineHTML([(kind==="in"?"Người nhập: ":"Người xuất: ")
          +"<b>"+esc(s.by)+"</b>",
          hasPhoto?"Có ảnh kèm phiếu":"Không ảnh (tùy chọn)"])
        +'</div></div><div class="row-actions">'
        +acts.map(function(a){return actBtn(a,true);}).join("")
        +'</div></div>';
    };
  }
  if(typeof openStockDetail==="function"){
    openStockDetail=function(kind,id){
      var s=(kind==="in"?state.stockIn:state.stockOut)
        .filter(function(x){return x.id===id;})[0];
      if(!s){toast("err","Chưa mở được phiếu này, đã báo Admin");return;}
      var hasPhoto=s.hasPhoto!=null?s.hasPhoto:!!s.photoLabel;
      var rows="";
      if(s.photo)rows+='<div class="stock-detail-photo"><img src="'
        +esc(s.photo)+'" alt="'+esc(s.photoLabel||("Ảnh phiếu "+s.id))
        +'"></div>';
      if(s.lines&&s.lines.length){
        rows+='<table class="kho-lines" aria-label="Dòng hàng phiếu '
          +esc(s.id)+'"><thead><tr><th>Sản phẩm</th><th>Số lượng</th>'
          +'<th>ĐVT</th><th>Kg</th><th>Bì</th><th></th></tr></thead><tbody>'
          +s.lines.map(function(l){
            return '<tr><td data-label="Sản phẩm"><b>'+esc(l.prod)
              +'</b>'+(l.code?' <span class="dt-sub">'+esc(l.code)
              +'</span>':"")+'</td><td data-label="Số lượng">'
              +esc(l.qty||"—")+'</td><td data-label="ĐVT">'
              +esc(l.unit)+'</td><td data-label="Kg">'+esc(l.kg||"—")
              +'</td><td data-label="Bì">'+esc(l.bi||0)
              +'</td><td class="kl-act"></td></tr>';}).join("")
          +'</tbody></table><div class="kho-total"><span>'
          +s.lines.length+' dòng</span><span>Tổng kg sau bì <b>'
          +esc(String(Math.round(s.lines.reduce(function(a,l){
            return a+(l.kg>0?Math.max(0,l.kg-(l.bi||0)):0);},0)*100)/100)
            .replace(".",","))+' kg</b></span></div>';
      }
      rows+='<div class="d-row"><span>'
        +(kind==="in"?"Kho nhập":"Kho xuất")+'</span><b>'
        +esc(whOf(s))+'</b></div>'
        +'<div class="d-row"><span>Người tạo phiếu</span><b>'
        +esc(s.by)+'</b></div>'
        +'<div class="d-row"><span>Thời gian tạo</span><b>'
        +esc(s.time)+'</b></div>'
        +'<div class="d-row"><span>Trạng thái</span><b>'
        +esc(s.cancelled?"Đã hủy":s.status)+'</b></div>'
        +(s.cancelled?'<div class="d-row"><span>Hủy phiếu</span><b>'
          +esc(s.cancelled)+'</b></div>':"")
        +'<div class="d-row"><span>Ảnh chụp</span><b>'
        +(hasPhoto?"Đã có ảnh kèm phiếu":"Không ảnh (tùy chọn)")
        +'</b></div><div class="d-row"><span>Xóa phiếu</span>'
        +'<b>Chỉ Admin xóa kèm lý do</b></div>';
      openModal(slipTitle(kind,s),
        (kind==="in"?"Nhập hàng":"Xuất hàng")+" · "+s.by
        +" tạo phiếu · "+s.time,rows,"",null);
      var modal=document.querySelector(".modal");
      if(modal&&s.lines)modal.classList.add("wide");
    };
  }

  /* Phiếu cân: Tạo lúc / Trả cân lúc / thời gian chờ rõ ngày giờ. */
  function parseMs(v,ms){
    if(ms)return Number(ms);
    var s=String(v||"");
    var m=s.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})[ T](\d{1,2}):(\d{2})/);
    if(m)return new Date(+m[3],+m[2]-1,+m[1],+m[4],+m[5]).getTime();
    var t=Date.parse(s);return isNaN(t)?0:t;
  }
  function fmtDT(ms){
    if(!ms)return "—";
    try{
      var parts=new Intl.DateTimeFormat("vi-VN",{timeZone:"Asia/Bangkok",
        day:"2-digit",month:"2-digit",year:"numeric",
        hour:"2-digit",minute:"2-digit",hour12:false})
        .formatToParts(new Date(ms));
      var g={};parts.forEach(function(x){g[x.type]=x.value;});
      return g.day+"/"+g.month+"/"+g.year+" "+g.hour+":"+g.minute;
    }catch(e){return "—";}
  }
  function fmtWait(ms){
    if(!(ms>=0))return "—";
    var min=Math.round(ms/60000);
    if(min<60)return min+" phút";
    var h=Math.floor(min/60),m=min%60;
    if(h<24)return h+" giờ"+(m?" "+m+" phút":"");
    return Math.floor(h/24)+" ngày "+(h%24)+" giờ";
  }
  if(typeof weighTicketCardHTML==="function"){
    /* v96 June 21/12: thẻ cân gọn một nguồn thông tin.
       Đầu thẻ: mã + trạng thái; dòng phụ: Sale/giờ/chờ;
       thân thẻ chỉ sản phẩm + ghi chú/kg. Không lặp tên sản
       phẩm ở tiêu đề, pill không bị bóp bẻ chữ dọc. */
    weighTicketCardHTML=function(t,mine){
      updateWeighStatus(t);
      var createdMs=parseMs(t.createdAt,t.createdMs);
      if(!createdMs){
        var c=String(t.id||"").match(/CAN-(\d{2})(\d{2})(\d{2})-(\d{2})(\d{2})/i);
        if(c)createdMs=new Date(2000+ +c[3],+c[2]-1,+c[1],+c[4],+c[5]).getTime();
      }
      var weighedMs=Math.max.apply(null,[0].concat((t.lines||[])
        .map(function(l){return parseMs(l.weighedAt,l.weighedMs);})));
      var waiting=(t.lines||[]).some(function(l){return l.st==="cho";});
      var timeText=weighedMs&&!waiting
        ?"Trả cân "+fmtDT(weighedMs)+" · chờ "+fmtWait(weighedMs-createdMs)
        :fmtDT(createdMs)+" · đã chờ "+fmtWait(Date.now()-createdMs);
      var lines=(t.lines||[]).map(function(l,i){
        var st=weighLineStatus(l),meta=[];
        if(l.note)meta.push("Ghi chú: "+l.note);
        if(l.khoBy)meta.push("Người cân: "+l.khoBy);
        if(l.order)meta.push("Đơn "+l.order);
        if(l.takenBy)meta.push("Lấy bởi "+l.takenBy);
        if(l.hetReason&&l.st==="het")meta.push(l.hetReason);
        if(l.cancelReason)meta.push("Lý do hủy: "+l.cancelReason
          +(l.cancelledBy?" · "+l.cancelledBy:""));
        if(l.recall)meta.push("Gọi lại cân "+l.recall+"/2 lần");
        return '<div class="weigh-tline st-'+esc(l.st)+'">'
          +'<div class="weigh-tline-top"><b>'+esc(l.prod)+'</b>'
          +(l.kg?'<span class="weigh-tline-kg">'+esc(l.kg)
            +' <small>kg</small></span>'
            :(l.st!=="cho"?pill(st[0],st[1]):""))
          +'</div>'
          +(meta.length?'<div class="weigh-tline-meta">'
            +esc(meta.join(" · "))+'</div>':"")
          +weighLineActsHTML(t,l,i,mine)+'</div>';
      }).join("");
      return '<article class="weigh-ticket '+weighTicketClass(t)
        +'" data-search="'+esc(t.id+" "+t.sale+" "
          +(t.lines||[]).map(function(l){return l.prod;}).join(" ")
          +" "+t.status)+'">'
        +'<div class="weigh-ticket-head"><div class="weigh-ticket-title">'
        +'<h4>'+esc(t.id)+'</h4>'
        +'<div class="weigh-ticket-meta">Sale '+esc(t.sale)
        +' · '+esc(timeText)
        +((t.lines||[]).length>1?' · '+t.lines.length+' dòng':"")
        +'</div></div>'+pill(t.status,weighTicketTone(t))+'</div>'
        +'<div class="weigh-ticket-lines">'+lines+'</div></article>';
    };
  }

  /* Bỏ nhãn Dữ liệu thật toàn app, giữ nhãn trạng thái khác. */
  if(typeof srcTag==="function"){
    var origSrcTag=srcTag;
    srcTag=function(src){
      if(src==="real")return "";
      return origSrcTag(src);
    };
  }
  function stripRealLabel(){
    document.querySelectorAll(".src-tag.src-real").forEach(function(el){
      el.remove();});
    document.querySelectorAll(".pill,.badge,.src-tag").forEach(function(el){
      if(/^Dữ liệu thật\b/.test((el.textContent||"").trim()))el.remove();
    });
  }

  /* Mọi danh sách phiếu: một ô tìm trống ở đầu trang nếu chưa có. */
  var SLIP_SCREENS=/phieu|lich-su|nhap-hang|xuat-hang|kiem-kho|che-bien|doi-soat|de-xuat/;
  function norm(s){
    return String(s||"").toLowerCase().normalize("NFD")
      .replace(/[\u0300-\u036f]/g,"").replace(/đ/g,"d");
  }
  function ensureSlipSearch(){
    var c=document.getElementById("content");
    if(!c||typeof state==="undefined")return;
    if(!SLIP_SCREENS.test(state.screen||""))return;
    if(c.querySelector("[data-list-search],[data-vt-slip-search]"))return;
    var items=c.querySelectorAll(
      ".card.item-card,.weigh-ticket,.row[data-search],tr[data-search]");
    if(!items.length)return;
    var box=document.createElement("div");
    box.className="list-search vt-slip-search";
    box.innerHTML='<label>'+(typeof ic==="function"?ic("search","sm"):"")
      +'<input type="search" data-vt-slip-search value="" '
      +'placeholder="Tìm mã phiếu, sản phẩm, người tạo…" '
      +'aria-label="Tìm mã phiếu, sản phẩm, người tạo" '
      +'autocomplete="off"></label>';
    c.insertBefore(box,c.firstChild);
    box.querySelector("input").addEventListener("input",function(){
      var q=norm(this.value.trim());
      items.forEach(function(el){
        var hay=norm(el.getAttribute("data-search")||el.textContent);
        el.style.display=!q||hay.indexOf(q)>=0?"":"none";
      });
    });
  }

  /* Loa tự mở: quét mã vạch + cân, mặc định to, không nút bật/thử.
     Trình duyệt chỉ cho tiếng sau chạm đầu tiên nên mở khóa ngay ở
     chạm/phím đầu tiên bất kỳ, không hiện nút riêng. */
  /* v2.201226.80: dùng chung một AudioContext với loa cân
     (0404) qua window.__vtAudioCtx, tạo/resume trong cử chỉ
     chạm để context không kẹt suspended ở lượt báo nền. */
  function loudCtx(){
    var ctx=window.__vtAudioCtx;
    if(!ctx){
      var AC=window.AudioContext||window.webkitAudioContext;
      if(!AC)return null;
      try{ctx=window.__vtAudioCtx=new AC();}catch(e){return null;}
    }
    return ctx;
  }
  function loudBeep(){
    try{
      var ctx=loudCtx();if(!ctx)return;
      var play=function(){
        if(ctx.state!=="running")return;
        [880,1174].forEach(function(f,i){
          var o=ctx.createOscillator(),g=ctx.createGain();
          o.frequency.value=f;o.connect(g);g.connect(ctx.destination);
          g.gain.setValueAtTime(0.3,ctx.currentTime+i*0.16);
          g.gain.exponentialRampToValueAtTime(0.001,
            ctx.currentTime+i*0.16+0.15);
          o.start(ctx.currentTime+i*0.16);
          o.stop(ctx.currentTime+i*0.16+0.16);});
      };
      if(ctx.state==="running")play();
      else ctx.resume().then(play).catch(function(){});
    }catch(e){}
  }
  function loudSpeak(text){
    loudBeep();
    try{
      if(!window.speechSynthesis)return;
      var u=new SpeechSynthesisUtterance(text);
      u.lang="vi-VN";u.rate=0.95;u.volume=1;
      var vi=(window.speechSynthesis.getVoices()||[])
        .filter(function(v){return /^vi/i.test(v.lang);})[0];
      if(vi)u.voice=vi;
      window.speechSynthesis.resume();
      window.speechSynthesis.speak(u);
    }catch(e){}
  }
  window.vitotSpeakLoud=loudSpeak;
  ["pointerdown","keydown","touchstart"].forEach(function(ev){
    document.addEventListener(ev,function(){
      var ctx=window.__vtAudioCtx;
      if(!ctx||ctx.state!=="running")loudBeep();
    },{passive:true});
  });
  if(typeof openScan==="function"){
    var origOpenScan=openScan;
    openScan=function(dept){
      loudSpeak(dept==="kho"
        ?"Loa đã mở. Đưa mã phiếu hoặc mã hàng vào khung quét"
        :dept==="ship"
          ?"Loa đã mở. Đưa mã đơn vào khung quét"
          :"Loa đã mở. Nhập mã cần tra cứu");
      return origOpenScan(dept);
    };
  }
  document.addEventListener("click",function(e){
    var scanBtn=e.target.closest&&e.target.closest(
      '[data-act="scan"],[data-scan],.scan-fab');
    if(scanBtn)loudBeep();
  },true);

  var timer=0;
  function decorate(){
    stripRealLabel();ensureSlipSearch();
  }
  new MutationObserver(function(){
    clearTimeout(timer);timer=setTimeout(decorate,30);
  }).observe(document.documentElement,{childList:true,subtree:true});
  setTimeout(decorate,300);
})();
