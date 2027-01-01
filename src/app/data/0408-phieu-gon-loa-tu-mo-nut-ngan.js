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
  function slipNum(v){
    var n=Number(String(v==null?"":v).replace(/\s/g,"")
      .replace(",","."));
    return isFinite(n)?n:0;
  }
  function slipFmt(v){
    return typeof fmtQty==="function"?fmtQty(v)
      :(Math.round(slipNum(v)*100)/100).toString().replace(".",",");
  }
  function slipSummary(s){
    var lines=(s&&s.lines)||[],byUnit={},order=[],kg=0,hasKg=false;
    lines.forEach(function(l){
      var unit=String(l.unit||"").trim(),qty=slipNum(l.qty);
      if(qty){
        var key=unit||"ĐVT";
        if(byUnit[key]==null){byUnit[key]=0;order.push(key);}
        byUnit[key]+=qty;
      }
      var lineKg=slipNum(l.kg);
      if(lineKg>0&&!/^kg$/i.test(unit)){
        kg+=Math.max(0,lineKg-slipNum(l.bi));hasKg=true;
      }
    });
    var totals=order.slice(0,3).map(function(unit){
      return slipFmt(byUnit[unit])+" "+unit;
    });
    if(hasKg&&kg>0)totals.push(slipFmt(kg)+" kg sau bì");
    return totals.join(" · ");
  }
  function slipMainProduct(s){
    var lines=(s&&s.lines)||[],first=lines[0]||{};
    var name=first.prod||first.name||first.finishedName
      ||String((s&&s.prod)||"").split(",")[0].trim()
      ||"Chưa có sản phẩm";
    return {name:name,more:Math.max(0,lines.length-1),
      count:lines.length||1};
  }
  if(typeof stockCardHTML==="function"){
    stockCardHTML=function(kind,s){
      var type=kind==="in"?"Phiếu nhập":"Phiếu xuất";
      var main=slipMainProduct(s),summary=slipSummary(s);
      var acts=[["Chi tiết","stock-detail",kind+"|"+s.id,"gray","eye"]];
      if(kind==="out"&&(s.exportType||s.purpose||s.why)==="Sang chế biến"&&!s.cancelled)
        acts.unshift(["Mở chế biến","go","kho:che-bien","tinted","refresh"]);
      var hasPhoto=s.hasPhoto!=null?s.hasPhoto:!!s.photoLabel;
      var search=[s.id,type,s.prod,s.by,s.why||"",s.status,s.time,whOf(s),
        s.posConfirm&&s.posConfirm.posSlipId,
        s.posConfirm&&s.posConfirm.by,s.posConfirm&&s.posConfirm.at]
        .concat((s.lines||[]).map(function(l){
          return [l.prod,l.name,l.code,l.sampleCode].join(" ");
        })).join(" ");
      var meta=[
        ["Kho",whOf(s)],
        [kind==="in"?"Người nhập":"Người xuất",s.by||"—"],
        ["Thời gian",s.time||"—"]
      ];
      if(kind==="out")meta.push(["Mục đích",s.why||"Chưa ghi mục đích"]);
      else if(s.why)meta.push(["Nguồn",s.why]);
      if(kind==="in"||kind==="out"){
        var pc=s.posConfirm||{};
        if(pc.confirmed&&pc.posSlipId){
          meta.push(["ID phiếu POS",pc.posSlipId]);
          meta.push(["Người xác nhận Kế toán",pc.by||"Chưa ghi nhận"]);
          meta.push(["Thời gian xác nhận",pc.at||"Chưa ghi nhận"]);
        }else if(pc.returned||pc.status==="returned_to_warehouse"){
          meta.push(["Lý do trả sửa",pc.reason||"—"]);
          meta.push(["Người xác nhận Kế toán",pc.by||"Chưa ghi nhận"]);
          meta.push(["Thời gian xác nhận",pc.at||"Chưa ghi nhận"]);
        }else if(pc.status==="not_required"){
          meta.push(["POS","Tự trừ tồn theo đơn"]);
        }else meta.push(["POS","Chưa đẩy POS"]);
      }
      return '<article class="card item-card stock-card vt-slip-list-card"'
        +' data-search="'+esc(search)+'">'
        +'<div class="vt-slip-card-head"><div class="vt-slip-card-id">'
        +'<span>'+esc(type)+'</span><b>'+esc(s.id)+'</b></div>'
        +pill(s.cancelled?"Đã hủy":s.status,s.cancelled?"red":s.tone)
        +'</div><div class="vt-slip-card-main">'
        +(hasPhoto&&typeof stockPhotoHTML==="function"
          ?stockPhotoHTML(kind,s):"")
        +'<div class="vt-slip-card-product"><h4>'+esc(main.name)
        +(main.more?' <span>+'+main.more+' sản phẩm</span>':"")
        +'</h4><div class="vt-slip-card-summary">'
        +'<span>'+main.count+' dòng</span>'
        +(summary?'<b>'+esc(summary)+'</b>':"")
        +(hasPhoto?'<span>Có ảnh</span>':"")
        +'</div></div></div>'
        +'<dl class="vt-slip-card-meta">'
        +meta.map(function(x){
          return '<div><dt>'+esc(x[0])+'</dt><dd>'+esc(x[1])
            +'</dd></div>';
        }).join("")+'</dl>'
        +'<div class="row-actions vt-slip-card-actions">'
        +acts.map(function(a){return actBtn(a,true);}).join("")
        +'</div></article>';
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
        +(kind==="out"
          ?'<div class="d-row"><span>Mục đích</span><b>'
            +esc(s.why||"Chưa ghi mục đích")+'</b></div>':"")
        +((kind==="in"||kind==="out")?(function(){
          var pc=s.posConfirm||{};
          if(pc.confirmed&&pc.posSlipId)
            return '<div class="d-row"><span>ID phiếu POS</span><b>'
              +esc(pc.posSlipId)+'</b></div>'
              +'<div class="d-row"><span>Người xác nhận Kế toán</span><b>'
              +esc(pc.by||"Chưa ghi nhận")+'</b></div>'
              +'<div class="d-row"><span>Thời gian xác nhận</span><b>'
              +esc(pc.at||"Chưa ghi nhận")+'</b></div>';
          if(pc.returned||pc.status==="returned_to_warehouse")
            return '<div class="d-row"><span>Lý do trả sửa</span><b>'
              +esc(pc.reason||"—")+'</b></div>'
              +'<div class="d-row"><span>Người xác nhận Kế toán</span><b>'
              +esc(pc.by||"Chưa ghi nhận")+'</b></div>'
              +'<div class="d-row"><span>Thời gian xác nhận</span><b>'
              +esc(pc.at||"Chưa ghi nhận")+'</b></div>';
          return '<div class="d-row"><span>POS</span><b>'+(pc.status==="not_required"?"Tự trừ tồn theo đơn":"Chưa đẩy POS")+'</b></div>';
        })():"")
        +(s.cancelled?'<div class="d-row"><span>Hủy phiếu</span><b>'
          +esc(s.cancelled)+'</b></div>':"")
        +'<div class="d-row"><span>Ảnh chụp</span><b>'
        +(hasPhoto?"Đã có ảnh kèm phiếu":"Không ảnh (tùy chọn)")
        +'</b></div>'
        +(s.posConfirm&&s.posConfirm.confirmed
          &&s.posConfirm.posSlipId?""
          :'<div class="d-row"><span>Xóa phiếu</span>'
            +'<b>Chỉ Admin xóa kèm lý do</b></div>');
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
    if(/phieu-can/.test(state.screen||"")){
      /* June 29/12: màn phiếu cân không ô tìm kiếm; ô tự chèn
         sau render làm nội dung nhảy/nháy mỗi phiếu mới. */
      c.querySelectorAll(".vt-slip-search").forEach(function(el){
        el.remove();});
      return;
    }
    if(!SLIP_SCREENS.test(state.screen||""))return;
    /* 0491 dời ô tìm lên thanh cố định ngoài #content: phải
       kiểm cả slot, không thì mỗi delta lại sinh một ô trùng. */
    if(document.querySelector(
      "#content [data-list-search],#content [data-vt-slip-search],"
      +".vt-fixed-tabbar-slot [data-vt-slip-search]"))return;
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
      /* Delta thay danh sách: luôn lọc trên thẻ hiện tại,
         không giữ danh sách cũ đã bị render thay thế. */
      c.querySelectorAll(
        ".card.item-card,.weigh-ticket,.row[data-search],tr[data-search]"
      ).forEach(function(el){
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
  setTimeout(decorate,0) /* v58 nút hiện ngay */;
})();
