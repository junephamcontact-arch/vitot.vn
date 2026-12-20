/* v62/v68: PHIẾU CÂN 4 TAB + LỌC THỜI GIAN + TÌM KIẾM (June 20/12/2026).
   Áp dụng Kho (khoWeigh), Sale (saleWeigh) và Admin khi mở hai màn
   này. Tab: Chờ cân / Đã đặt hàng / Đã cân / Hủy, số phiếu hiện ngay trên tab.
   Biểu đồ cột so sánh tỉ lệ đặt hàng từng Sale theo kỳ lọc.
   Lọc thời gian theo ngày tạo (Asia/Bangkok): Hôm nay, Hôm qua,
   7 ngày, Tháng này, Tùy chọn từ–đến. Tìm theo mã phiếu, sản
   phẩm, Sale (không dấu). Số trên tab tính theo đúng bộ lọc
   thời gian + tìm kiếm đang chọn. Không đổi thẻ/nút nghiệp vụ. */
(function(){
  "use strict";
  var F=window.__vtWeighFilter||(window.__vtWeighFilter={
    tab:"cho",range:"7d",q:"",from:"",to:""});
  var TABS=[["cho","Chờ cân"],["da-dat","Đã đặt hàng"],
    ["da-can","Đã cân"],["huy","Hủy"]];
  var RANGES=[["today","Hôm nay"],["yesterday","Hôm qua"],
    ["7d","7 ngày"],["month","Tháng này"],["custom","Tùy chọn"]];

  function norm(s){
    return String(s||"").toLowerCase()
      .normalize("NFD").replace(/[̀-ͯ]/g,"")
      .replace(/đ/g,"d").replace(/\s+/g," ").trim();
  }
  function bkkKey(ms){
    try{return new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Bangkok",
      year:"numeric",month:"2-digit",day:"2-digit"})
      .format(new Date(ms));}
    catch(e){var d=new Date(ms);return d.getFullYear()+"-"
      +String(d.getMonth()+1).padStart(2,"0")+"-"
      +String(d.getDate()).padStart(2,"0");}
  }
  function shiftKey(key,days){
    var p=key.split("-"),d=new Date(Date.UTC(+p[0],+p[1]-1,+p[2]));
    d.setUTCDate(d.getUTCDate()+days);
    return d.toISOString().slice(0,10);
  }
  /* Ngày tạo phiếu dạng yyyy-mm-dd (Bangkok). Ưu tiên createdMs/
     createdAt thật; phiếu cũ chỉ có mã CAN-DDMMYY-... thì lấy từ mã. */
  function ticketKey(t){
    if(t.createdMs)return bkkKey(Number(t.createdMs));
    var s=String(t.createdAt||"");
    if(s){
      var ms=Date.parse(s);
      if(!isNaN(ms)&&/[T ]\d{2}:\d{2}/.test(s))return bkkKey(ms);
      var m=s.match(/(\d{4})-(\d{2})-(\d{2})/);
      if(m)return m[1]+"-"+m[2]+"-"+m[3];
      m=s.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
      if(m)return m[3]+"-"+String(m[2]).padStart(2,"0")+"-"
        +String(m[1]).padStart(2,"0");
    }
    var c=String(t.id||"").match(/CAN-(\d{2})(\d{2})(\d{2})-/i);
    if(c)return "20"+c[3]+"-"+c[2]+"-"+c[1];
    return "";
  }
  function rangeBounds(){
    var today=bkkKey(Date.now());
    if(F.range==="today")return [today,today];
    if(F.range==="yesterday"){
      var y=shiftKey(today,-1);return [y,y];}
    if(F.range==="month")return [today.slice(0,8)+"01",today];
    if(F.range==="custom"){
      var a=F.from||"",b=F.to||"";
      if(a&&b&&a>b){var tmp=a;a=b;b=tmp;}
      return [a,b];
    }
    return [shiftKey(today,-6),today]; /* 7 ngày */
  }
  /* Phân loại phiếu vào đúng 1 trong 4 tab:
     - Hủy: mọi dòng đã hủy lấy.
     - Chờ cân: còn dòng chờ cân / hết hàng.
     - Đã đặt hàng: không còn dòng chờ, còn dòng đã đặt hàng.
     - Đã cân: còn lại (đã cân xong / đã xác nhận lấy, có thể kèm
       dòng hủy lấy). */
  function lineTab(l){
    var raw=String(l.rawStatus||l.st||"").toLowerCase();
    if(/cancel|huy/.test(raw))return "huy";
    if(/waiting|pending|^cho$|chờ/.test(raw))return "cho";
    if(/out|het|hết/.test(raw))return "cho";
    if(/ordered|da-dat|đã đặt/.test(raw))return "da-dat";
    if(/weighed|da-can|da-lay|done|confirmed|đã cân|đã lấy/.test(raw))
      return "da-can";
    return l.st==="cho"?"cho":"da-can";
  }
  function ticketTab(t){
    var lines=t.lines||[];
    if(!lines.length){
      /* Phiếu thiếu dòng vẫn phải hiện theo trạng thái phiếu,
         không giấu phiếu chờ. */
      return /huy|hủy/i.test(t.status||"")?"huy"
        :/đã đặt|da dat/i.test(t.status||"")?"da-dat"
        :/đã cân|da can/i.test(t.status||"")?"da-can":"cho";
    }
    var tabs=lines.map(lineTab);
    if(tabs.every(function(x){return x==="huy";}))return "huy";
    if(tabs.some(function(x){return x==="cho";}))return "cho";
    if(tabs.some(function(x){return x==="da-dat";}))return "da-dat";
    return "da-can";
  }
  function matches(t){
    /* Phiếu chờ cân mọi ngày luôn hiện, lọc thời gian không
       được giấu phiếu đang chờ Kho xử lí. */
    if(ticketTab(t)==="cho"){
      var q0=norm(F.q);
      if(!q0)return true;
      var hay0=norm(t.id+" "+(t.sale||"")+" "+(t.prod||"")+" "
        +(t.lines||[]).map(function(l){
          return l.prod+" "+(l.code||"")+" "+(l.sampleCode||"")
            +" "+(l.order||"");}).join(" "));
      return q0.split(" ").every(function(w){
        return hay0.indexOf(w)>=0;});
    }
    var b=rangeBounds(),k=ticketKey(t);
    if(k){
      if(b[0]&&k<b[0])return false;
      if(b[1]&&k>b[1])return false;
    }else if(F.range!=="custom"||F.from||F.to){
      /* Không đọc được ngày tạo: chỉ hiện khi không lọc ngày cụ thể
         để không giấu phiếu oan ở Tùy chọn trống. */
      if(F.range!=="custom")return false;
    }
    var q=norm(F.q);
    if(!q)return true;
    var hay=norm(t.id+" "+(t.sale||"")+" "+(t.prod||"")+" "
      +(t.lines||[]).map(function(l){
        return l.prod+" "+(l.code||"")+" "+(l.sampleCode||"")
          +" "+(l.order||"");}).join(" "));
    return q.split(" ").every(function(w){return hay.indexOf(w)>=0;});
  }
  function filtered(){
    return (state.weighTickets||[]).filter(matches);
  }
  function counts(list){
    var c={"cho":0,"da-dat":0,"da-can":0,"huy":0};
    list.forEach(function(t){c[ticketTab(t)]++;});
    return c;
  }

  function hasOrderedLine(t){
    return (t.lines||[]).some(function(l){
      return lineTab(l)==="da-dat";})
      ||ticketTab(t)==="da-dat";
  }
  /* Biểu đồ theo đúng kỳ + từ khóa đang lọc (không theo tab):
     tỉ lệ = phiếu có dòng Đã đặt hàng / tổng phiếu của Sale. */
  function periodList(){
    var b=rangeBounds(),q=norm(F.q);
    return (state.weighTickets||[]).filter(function(t){
      var k=ticketKey(t);
      if(k){
        if(b[0]&&k<b[0])return false;
        if(b[1]&&k>b[1])return false;
      }else if(F.range!=="custom"||F.from||F.to){
        if(F.range!=="custom")return false;
      }
      if(!q)return true;
      var hay=norm(t.id+" "+(t.sale||"")+" "+(t.prod||"")+" "
        +(t.lines||[]).map(function(l){
          return l.prod+" "+(l.code||"")+" "+(l.sampleCode||"")
            +" "+(l.order||"");}).join(" "));
      return q.split(" ").every(function(w){
        return hay.indexOf(w)>=0;});
    });
  }
  function rangeLabel(){
    var x=RANGES.filter(function(r){return r[0]===F.range;})[0];
    var label=x?x[1]:"7 ngày";
    if(F.range==="custom"&&(F.from||F.to))
      label+=" "+(F.from||"…")+" → "+(F.to||"…");
    return label;
  }
  function orderedChartHTML(){
    var bySale={};
    periodList().forEach(function(t){
      var sale=(t.sale||"").trim()||"Chưa rõ Sale";
      var g=bySale[sale]||(bySale[sale]={sale:sale,total:0,ordered:0});
      g.total++;
      if(hasOrderedLine(t))g.ordered++;
    });
    var rows=Object.keys(bySale).map(function(k){
      var g=bySale[k];
      g.rate=g.total?g.ordered/g.total*100:0;
      return g;
    }).sort(function(a,b){
      return b.rate-a.rate||b.ordered-a.ordered
        ||b.total-a.total||a.sale.localeCompare(b.sale,"vi");
    });
    var total=rows.reduce(function(a,g){return a+g.total;},0);
    var ordered=rows.reduce(function(a,g){return a+g.ordered;},0);
    var pct=function(v){
      return (Math.round(v*10)/10).toString().replace(".",",")+"%";};
    var h='<section class="vt-order-chart" '
      +'aria-label="Biểu đồ tỉ lệ đặt hàng của các Sale">'
      +'<div class="vt-order-chart-head"><div>'
      +'<h3>Tỉ lệ đặt hàng theo Sale</h3>'
      +'<p>'+esc(rangeLabel())
      +(F.q?' · tìm “'+esc(F.q)+'”':"")
      +' · phiếu có dòng Đã đặt hàng / tổng phiếu</p></div>'
      +'<b>'+ordered+'/'+total+' phiếu · '
      +pct(total?ordered/total*100:0)+'</b></div>';
    if(!rows.length)
      return h+'<p class="vt-order-chart-empty">'
        +'Chưa có phiếu cân trong kỳ lọc.</p></section>';
    h+='<div class="vt-order-chart-cols" role="img" '
      +'aria-label="'+esc(rows.map(function(g){
        return g.sale+" "+g.ordered+"/"+g.total+" phiếu, "
          +pct(g.rate);}).join("; "))+'">'
      +rows.map(function(g){
        return '<div class="vt-order-col" title="'
          +esc(g.sale+": "+g.ordered+"/"+g.total+" phiếu · "
            +pct(g.rate))+'">'
          +'<b class="vt-order-rate">'+pct(g.rate)+'</b>'
          +'<span class="vt-order-count">'+g.ordered+"/"+g.total
          +' phiếu</span>'
          +'<span class="vt-order-track"><i style="height:'
          +Math.max(g.rate,g.ordered?4:0).toFixed(1)+'%"></i></span>'
          +'<span class="vt-order-sale">'+esc(g.sale)+'</span></div>';
      }).join("")+'</div></section>';
    return h;
  }
  function filterHTML(c){
    var h='<div class="vt-weigh-filter">'
      +'<div class="vt-weigh-tabs" role="tablist" '
      +'aria-label="Trạng thái phiếu cân">'
      +TABS.map(function(x){
        return '<button type="button" role="tab" '
          +'aria-selected="'+(F.tab===x[0])+'" '
          +'class="vt-weigh-tab'+(F.tab===x[0]?" on":"")+'" '
          +'data-vt-weigh-tab="'+x[0]+'">'+esc(x[1])
          +'<span class="vt-weigh-count">'+c[x[0]]+'</span></button>';
      }).join("")+'</div>'
      +'<div class="vt-weigh-tools">'
      +'<label class="vt-weigh-search">'+ic("search","sm")
      +'<input type="search" data-vt-weigh-q value="'+esc(F.q)+'" '
      +'placeholder="Tìm mã phiếu, sản phẩm, Sale" '
      +'aria-label="Tìm phiếu cân"></label>'
      +'<div class="vt-weigh-ranges" aria-label="Lọc thời gian">'
      +RANGES.map(function(x){
        return '<button type="button" class="vt-weigh-range'
          +(F.range===x[0]?" on":"")+'" data-vt-weigh-range="'
          +x[0]+'">'+esc(x[1])+'</button>';
      }).join("")+'</div>';
    if(F.range==="custom")
      h+='<div class="vt-weigh-custom">'
        +'<label>Từ <input type="date" data-vt-weigh-from value="'
        +esc(F.from)+'"></label>'
        +'<label>Đến <input type="date" data-vt-weigh-to value="'
        +esc(F.to)+'"></label></div>';
    return h+'</div></div>';
  }
  function emptyHTML(){
    var label=(TABS.filter(function(x){return x[0]===F.tab;})[0]
      ||[])[1]||"";
    return '<div class="empty"><b>Không có phiếu '+esc(label)
      +' nào</b><p>Đổi tab, khoảng thời gian hoặc từ khóa tìm kiếm '
      +'để xem phiếu khác.</p></div>';
  }
  function khoCard(t){
    updateWeighStatus(t);
    var pend=pendingWeighLines(t);
    var het=t.lines.filter(function(l){return l.st==="het";});
    var tab=ticketTab(t);
    var doneLines=t.lines.filter(function(l){
      return l.st==="da-can"||l.st==="da-lay";});
    var acts="";
    if(tab==="da-dat"||tab==="huy")acts="";
    else if(pend.length)
      acts=actBtn(["Cân + chụp ảnh","form:weigh-do",t.id,
          "primary","camera"],true)
        +actBtn(["Báo hết hàng","weigh-out",t.id+"|"+t.lines.indexOf(pend[0]),
          "danger-tinted","alert"],true);
    else if(het.length)
      acts=actBtn(["Đã có hàng","weigh-restock",t.id+"|"+t.lines.indexOf(het[0]),
          "primary","check"],true)
        +(doneLines.length?actBtn(["Xem ảnh cân","weigh-photo",
          t.id,"tinted","img"],true):"");
    else if(doneLines.length)
      acts=actBtn(["Xem ảnh cân","weigh-photo",t.id,
        "tinted","img"],true);
    var card=weighTicketCardHTML(t,false);
    if(acts)card=card.replace(/<\/article>$/,
      '<div class="weigh-ticket-lines" style="padding-top:0">'
      +'<div class="weigh-tline-acts" style="margin-top:0">'+acts
      +'</div></div></article>');
    return card;
  }
  function gridHTML(list,cardFn){
    if(!list.length)return emptyHTML();
    return '<div class="weigh-ticket-grid">'
      +list.map(cardFn).join("")+'</div>';
  }

  CUSTOM.khoWeigh=function(){
    var list=filtered(),c=counts(list);
    var shown=weighSortForSale(list.filter(function(t){
      return ticketTab(t)===F.tab;}));
    return filterHTML(c)+orderedChartHTML()+gridHTML(shown,khoCard);
  };

  CUSTOM.saleWeigh=function(){
    var h='<div class="panel"><div class="panel-head">'
      +'<span class="chip green">'+ic("scale")+'</span>'
      +'<h3>Tạo phiếu cân mới</h3></div>'
      +'<div id="weighLines">'
      +weighLineHTML("","")
      +'</div><div class="row-actions weigh-form-actions">'
      +actBtn(["Thêm dòng","add-weigh-line","","gray","plus"],true)
      +actBtn(["Gửi phiếu cân","submit-weigh","","primary","check"],
        true)
      +'</div></div>';
    var list=filtered(),c=counts(list);
    var shown=weighSortForSale(list.filter(function(t){
      return ticketTab(t)===F.tab;}));
    var mine=shown.filter(function(t){return t.sale===MY_SALE;});
    var team=shown.filter(function(t){return t.sale!==MY_SALE;});
    h+='<div class="panel"><div class="panel-head">'
      +'<span class="chip orange">'+ic("list")+'</span>'
      +'<h3>Phiếu cân</h3></div>'+filterHTML(c)+orderedChartHTML();
    if(!shown.length)h+=emptyHTML();
    else{
      if(mine.length)
        h+='<h4 class="vt-weigh-group">Phiếu của tôi ('
          +mine.length+')</h4>'
          +gridHTML(mine,function(t){
            return weighTicketCardHTML(t,true);});
      if(team.length)
        h+='<h4 class="vt-weigh-group">Phiếu Sale khác ('
          +team.length+') · chỉ xem</h4>'
          +gridHTML(team,function(t){
            return weighTicketCardHTML(t,false);});
    }
    return h+'</div>';
  };

  /* ---------- Sự kiện lọc: giữ cuộn, giữ con trỏ ô tìm ---------- */
  var focusQ=false,caret=0;
  function rerender(){
    var active=document.activeElement;
    focusQ=!!(active&&active.hasAttribute
      &&active.hasAttribute("data-vt-weigh-q"));
    caret=focusQ?(active.selectionStart||0):0;
    if(typeof renderPreservingScroll==="function")
      renderPreservingScroll();
    else if(typeof renderScreen==="function")renderScreen();
    if(focusQ){
      var q=document.querySelector("[data-vt-weigh-q]");
      if(q){q.focus();
        try{q.setSelectionRange(caret,caret);}catch(e){}}
    }
  }
  if(!window.__vtWeighFilterBound){
    window.__vtWeighFilterBound=true;
    document.addEventListener("click",function(e){
      var tab=e.target.closest&&e.target.closest("[data-vt-weigh-tab]");
      if(tab){F.tab=tab.getAttribute("data-vt-weigh-tab");
        rerender();return;}
      var rg=e.target.closest
        &&e.target.closest("[data-vt-weigh-range]");
      if(rg){F.range=rg.getAttribute("data-vt-weigh-range");
        rerender();}
    });
    var qTimer=null;
    document.addEventListener("input",function(e){
      var q=e.target;
      if(q&&q.hasAttribute&&q.hasAttribute("data-vt-weigh-q")){
        F.q=q.value;
        clearTimeout(qTimer);
        qTimer=setTimeout(rerender,250);
      }
    });
    document.addEventListener("change",function(e){
      var el=e.target;
      if(!el||!el.hasAttribute)return;
      if(el.hasAttribute("data-vt-weigh-from")){
        F.from=el.value;rerender();}
      else if(el.hasAttribute("data-vt-weigh-to")){
        F.to=el.value;rerender();}
    });
  }
  window.vitotWeighTicketTab=ticketTab;
})();
