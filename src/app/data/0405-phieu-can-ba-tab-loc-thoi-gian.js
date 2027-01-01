/* June 01/01/2027: PHIẾU CÂN 5 TAB, CHỈ HIỂN THỊ HÔM NAY.
   Phiếu qua ngày tự hủy dòng chưa hoàn tất ở máy chủ; giao diện
   không còn lọc Hôm qua/7 ngày/Tháng/Tùy chọn và không hiện phiếu
   mở cũ. Lịch sử Neon giữ nguyên để đối soát. */
(function(){
  "use strict";
  var F=window.__vtWeighFilter||(window.__vtWeighFilter={
    tab:"cho",tabKho:"cho",tabSale:"cho",tabAdmin:"cho",
    range:"today",q:"",from:"",to:""});
  if(!F.tabKho)F.tabKho="cho";
  if(!F.tabSale)F.tabSale=F.tab||"cho";
  if(!F.tabAdmin)F.tabAdmin=F.tab||"cho";
  var TABS=[["cho","Chờ cân"],["het-hang","Hết hàng"],
    ["cho-xac-nhan","Chờ xác nhận"],["da-dat","Đã mua"],["huy","Hủy"]];
  var RANGES=[["today","Hôm nay"]];
  F.range="today";F.from="";F.to="";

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
    return [today,today];
  }
  /* Phân loại phiếu vào đúng 1 trong 5 tab (June 01/01/2027):
     Chờ cân chỉ dòng waiting thật; Hết hàng riêng cho out/
     backordered. Phiếu hỗn hợp ưu tiên việc còn phải làm:
     Chờ cân > Chờ xác nhận > Hết hàng > Đã mua > Hủy. */
  function lineTab(l){
    var raw=String(l.rawStatus||l.st||"").toLowerCase();
    if(/cancel|huy/.test(raw))return "huy";
    if(raw==="cho-xac-nhan"||l.st==="cho-xac-nhan")return "cho-xac-nhan";
    if(/waiting|pending|^cho$|chờ/.test(raw))return "cho";
    /* backordered = hết hàng, Sale đặt chờ hàng về: chưa mua,
       chưa trừ kho, thuộc Hết hàng (không vào Chờ cân/Đã mua). */
    if(raw==="backordered"||raw==="da-dat-hang")return "het-hang";
    if(/out|het|hết/.test(raw))return "het-hang";
    if(raw==="ordered"||raw==="da-dat")return "da-dat";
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
        :/hết hàng|het hang/i.test(t.status||"")?"het-hang"
        :/đã cân|da can/i.test(t.status||"")?"da-can":"cho";
    }
    var tabs=lines.map(lineTab);
    if(tabs.every(function(x){return x==="huy";}))return "huy";
    if(tabs.some(function(x){return x==="cho";}))return "cho";
    if(tabs.some(function(x){return x==="cho-xac-nhan";}))return "cho-xac-nhan";
    if(tabs.some(function(x){return x==="het-hang";}))return "het-hang";
    if(tabs.some(function(x){return x==="da-dat";}))return "da-dat";
    return "da-can";
  }
  function matches(t){
    F.q=""; /* June 29/12: bỏ tìm kiếm phiếu cân, không lọc ẩn. */
    var b=rangeBounds(),k=ticketKey(t);
    if(!k||k<b[0]||k>b[1])return false;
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
  function lineTabs(t){
    var tabs=(t.lines||[]).map(lineTab);
    return tabs.length?tabs:[ticketTab(t)];
  }
  function inTab(t,tab,kho){
    var tabs=lineTabs(t);
    if(kho&&tab==="cho")
      return tabs.indexOf("cho")>=0||tabs.indexOf("het-hang")>=0;
    if(tab==="cho-xac-nhan")
      return tabs.indexOf("cho-xac-nhan")>=0||tabs.indexOf("da-can")>=0;
    return tabs.indexOf(tab)>=0;
  }
  function counts(list){
    var c={"cho":0,"het-hang":0,"cho-xac-nhan":0,"da-dat":0,"da-can":0,"huy":0};
    list.forEach(function(t){
      var seen={};
      lineTabs(t).forEach(function(x){
        var k=x==="da-can"?"cho-xac-nhan":x;
        if(!seen[k]){seen[k]=1;c[k]++;}
      });
    });
    return c;
  }
  function createdMs(t){
    if(t.createdMs)return Number(t.createdMs)||0;
    var ms=Date.parse(t.createdAt||"");
    return isNaN(ms)?0:ms;
  }
  function sortShown(list,tab){
    return list.slice().sort(function(a,b){
      if(tab==="cho"){
        var ah=lineTabs(a).indexOf("cho")<0?1:0;
        var bh=lineTabs(b).indexOf("cho")<0?1:0;
        if(ah!==bh)return ah-bh;
        return createdMs(a)-createdMs(b);
      }
      if(tab==="da-dat"||tab==="huy")
        return createdMs(b)-createdMs(a);
      return createdMs(a)-createdMs(b);
    });
  }
  function progressHTML(t){
    var lines=t.lines||[],total=lines.length;
    if(total<2)return "";
    var bought=lines.filter(function(l){return lineTab(l)==="da-dat";}).length;
    var open=lines.filter(function(l){
      return ["cho","het-hang","cho-xac-nhan","da-can"].indexOf(lineTab(l))>=0;
    }).length;
    var het=lines.filter(function(l){return lineTab(l)==="het-hang";}).length;
    return '<div class="vt499-progress">Đã mua '+bought+'/'+total
      +' · còn '+open+' dòng'
      +(het?' · <b class="vt499-het">Hết hàng · chờ có hàng '+het+'</b>':"")
      +'</div>';
  }
  function waitHTML(t){
    var ms=createdMs(t);
    if(!ms||!inTab(t,"cho",true))return "";
    var mins=Math.max(0,Math.floor((Date.now()-ms)/60000));
    var label=mins<60?mins+" phút":Math.floor(mins/60)+" giờ "+(mins%60)+" phút";
    return '<div class="vt499-wait'+(mins>=60?" late":"")+'">Chờ '
      +label+'</div>';
  }

  function hasOrderedLine(t){
    return (t.lines||[]).some(function(l){
      return lineTab(l)==="da-dat";})
      ||ticketTab(t)==="da-dat";
  }
  /* Biểu đồ theo đúng kỳ + từ khóa đang lọc (không theo tab):
     tỉ lệ = phiếu có dòng Đã đặt hàng / tổng phiếu của Sale. */
  function periodList(){
    F.q="";
    var b=rangeBounds(),q="";
    return (state.weighTickets||[]).filter(function(t){
      var k=ticketKey(t);
      if(!k||k<b[0]||k>b[1])return false;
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
    var label=x?x[1]:"Hôm nay";
    if(F.range==="custom"&&(F.from||F.to))
      label+=" "+(F.from||"…")+" → "+(F.to||"…");
    return label;
  }
  function currentTab(kind){
    if(kind==="kho"){
      if(["cho","cho-xac-nhan","da-dat"].indexOf(F.tabKho)<0)F.tabKho="cho";
      F.tab=F.tabKho;return F.tabKho;
    }
    if(kind==="sale"){F.tab=F.tabSale||"cho";return F.tab;}
    F.tab=F.tabAdmin||"cho";return F.tab;
  }
  function filterHTML(c,kind){
    var tab=currentTab(kind);
    if(kind==="kho"){
      var opts=[["cho","Chờ cân "+c.cho+(c["het-hang"]?" · Hết "+c["het-hang"]:"")],
        ["cho-xac-nhan","Chờ xác nhận "+c["cho-xac-nhan"]],
        ["da-dat","Đã mua "+c["da-dat"]]];
      return '<div class="vt-weigh-filter vt499-kho-filter">'
        +'<label class="vt499-kho-select"><span>Phiếu cân Kho</span>'
        +'<select data-vt-weigh-kho-tab aria-label="Chọn trạng thái phiếu cân Kho">'
        +opts.map(function(x){
          return '<option value="'+x[0]+'"'+(tab===x[0]?" selected":"")+'>'
            +esc(x[1])+'</option>';}).join("")
        +'</select></label></div>';
    }
    var h='<div class="vt-weigh-filter">'
      +'<div class="vt-weigh-tabs" role="tablist" '
      +'aria-label="Trạng thái phiếu cân">'
      +TABS.map(function(x){
        return '<button type="button" role="tab" '
          +'aria-selected="'+(tab===x[0])+'" '
          +'class="vt-weigh-tab'+(tab===x[0]?" on":"")+'" '
          +'data-vt-weigh-tab="'+x[0]+'" data-vt-weigh-kind="'+kind+'">'
          +esc(x[1])+'<span class="vt-weigh-count">'+c[x[0]]
          +'</span></button>';
      }).join("")+'</div>';
    return h+'</div>';
  }
  function emptyHTML(){
    var label=(TABS.filter(function(x){return x[0]===F.tab;})[0]
      ||[])[1]||"";
    return '<div class="empty"><b>Không có phiếu '+esc(label)
      +' nào hôm nay</b><p>Phiếu cân chỉ hiển thị trong ngày; '
      +'phiếu qua ngày chưa hoàn tất đã tự hủy.</p></div>';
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
    else if(pend.length)acts="";
    else if(het.length)
      acts=actBtn(["Đã có hàng","weigh-restock",t.id+"|"+t.lines.indexOf(het[0]),
          "primary","check"],true)
        +(doneLines.length?actBtn(["Xem ảnh cân","weigh-photo",
          t.id,"tinted","img"],true):"");
    else if(doneLines.length)
      acts=actBtn(["Xem ảnh cân","weigh-photo",t.id,
        "tinted","img"],true);
    var card=weighTicketCardHTML(t,false);
    var extra=progressHTML(t)+waitHTML(t)
      +(het.length?'<div class="vt499-het-badge">Hết hàng · chờ có hàng</div>':"");
    if(extra)card=card.replace(/<div class="weigh-ticket-lines">/,
      extra+'<div class="weigh-ticket-lines">');
    if(acts)card=card.replace(/<\/article>$/,
      '<div class="weigh-ticket-lines" style="padding-top:0">'
      +'<div class="weigh-tline-acts" style="margin-top:0;flex-wrap:wrap">'+acts
      +'</div></div></article>');
    return card;
  }
  function gridHTML(list,cardFn){
    if(!list.length)return emptyHTML();
    return '<div class="weigh-ticket-grid">'
      +list.map(cardFn).join("")+'</div>';
  }

  CUSTOM.khoWeigh=function(){
    var kind=(typeof state!=="undefined"
      &&(state.dept==="admin"||state.dept==="giamdoc"))?"admin":"kho";
    var tab=currentTab(kind);
    var list=filtered(),c=counts(list);
    var shown=sortShown(list.filter(function(t){
      return inTab(t,tab,kind==="kho");}),tab);
    return filterHTML(c,kind)+gridHTML(shown,khoCard);
  };

  CUSTOM.saleWeigh=function(){
    if(window.vitotLoadWeighNeon&&!window.__vtWeighNeonLoaded&&Date.now()-(window.__vtWeighLoadAt||0)>4000){window.__vtWeighLoadAt=Date.now();window.vitotLoadWeighNeon(true);}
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
    var tab=currentTab("sale");
    var list=filtered();
    var c=counts(list.filter(function(t){return t.sale===MY_SALE;}));
    var shown=sortShown(list.filter(function(t){
      return inTab(t,tab,false);}),tab);
    var mine=shown.filter(function(t){return t.sale===MY_SALE;});
    var team=shown.filter(function(t){return t.sale!==MY_SALE;});
    h+='<div class="panel"><div class="panel-head">'
      +'<span class="chip orange">'+ic("list")+'</span>'
      +'<h3>Phiếu cân</h3></div>'+filterHTML(c,"sale");
    if(!shown.length)h+=emptyHTML();
    else{
      if(mine.length)
        h+='<h4 class="vt-weigh-group">Phiếu của tôi ('
          +mine.length+')</h4>'
          +gridHTML(mine,function(t){
            var card=weighTicketCardHTML(t,true),extra=progressHTML(t);
            return extra?card.replace(/<div class="weigh-ticket-lines">/,
              extra+'<div class="weigh-ticket-lines">'):card;});
      if(team.length)
        h+='<h4 class="vt-weigh-group">Phiếu Sale khác ('
          +team.length+') · chỉ xem</h4>'
          +gridHTML(team,function(t){
            var card=weighTicketCardHTML(t,false),extra=progressHTML(t);
            return extra?card.replace(/<div class="weigh-ticket-lines">/,
              extra+'<div class="weigh-ticket-lines">'):card;});
    }
    return h+'</div>';
  };

  /* ---------- Sự kiện lọc: giữ cuộn, giữ con trỏ ô tìm ---------- */
  function rerender(){
    if(typeof renderPreservingScroll==="function")
      renderPreservingScroll();
    else if(typeof renderScreen==="function")renderScreen();
  }
  if(!window.__vtWeighFilterBound){
    window.__vtWeighFilterBound=true;
    document.addEventListener("click",function(e){
      var tab=e.target.closest&&e.target.closest("[data-vt-weigh-tab]");
      if(tab){
        var value=tab.getAttribute("data-vt-weigh-tab");
        var kind=tab.getAttribute("data-vt-weigh-kind");
        if(kind==="sale")F.tabSale=value;
        else if(kind==="admin")F.tabAdmin=value;
        F.tab=value;rerender();return;
      }
    });
    document.addEventListener("change",function(e){
      var sel=e.target.closest&&e.target.closest("[data-vt-weigh-kho-tab]");
      if(!sel)return;
      F.tabKho=sel.value;F.tab=sel.value;rerender();
    });
  }
  window.vitotWeighTicketTab=ticketTab;
  window.vitotWeighInTab=inTab;
})();
