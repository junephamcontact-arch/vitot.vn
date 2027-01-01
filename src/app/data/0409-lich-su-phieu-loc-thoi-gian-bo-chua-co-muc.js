"use strict";
/* v68 June 20/12/2026:
   - Bỏ khối "Chưa có mục nào" trên mọi giao diện (kể cả khối cũ
     còn sót sau cập nhật tại chỗ).
   - Lịch sử phiếu (Kho lich-su, Admin/Giám đốc kho-so ở nguyên
     giao diện Admin): lọc thời gian Hôm nay / Hôm qua / 7 ngày /
     Tháng này / Tùy chọn từ–đến theo ngày tạo phiếu
     (Asia/Bangkok), kết hợp chip loại phiếu + tìm mã phiếu,
     người tạo, sản phẩm (không dấu) + phân trang sẵn có.
   Việc đang chờ xử lí ở màn Kho Admin không bị lọc thời gian giấu. */
(function(){
  var F=window.__vtHistoryFilter||(window.__vtHistoryFilter={
    range:"7d",from:"",to:""});
  var RANGES=[["today","Hôm nay"],["yesterday","Hôm qua"],
    ["7d","7 ngày"],["month","Tháng này"],["custom","Tùy chọn"]];
  var SLIP_CATS={nhap:1,xuat:1,kiem:1,"che-bien":1,can:1,
    "de-xuat":1,"doi-soat":1};

  function stripExactEmpty(root){
    (root||document).querySelectorAll(".empty,[data-empty]")
      .forEach(function(el){
        if((el.textContent||"").indexOf("Chưa có mục nào")>=0)
          el.remove();
      });
  }
  function bkkKey(ms){
    try{return new Intl.DateTimeFormat("en-CA",{
      timeZone:"Asia/Bangkok",year:"numeric",month:"2-digit",
      day:"2-digit"}).format(new Date(ms));}
    catch(e){var d=new Date(ms);return d.getFullYear()+"-"
      +String(d.getMonth()+1).padStart(2,"0")+"-"
      +String(d.getDate()).padStart(2,"0");}
  }
  function shiftKey(key,days){
    var p=key.split("-"),d=new Date(Date.UTC(+p[0],+p[1]-1,+p[2]));
    d.setUTCDate(d.getUTCDate()+days);
    return d.toISOString().slice(0,10);
  }
  function validKey(y,m,d){
    y=+y;m=+m;d=+d;
    if(y<2000||y>2100||m<1||m>12||d<1||d>31)return "";
    var dt=new Date(Date.UTC(y,m-1,d));
    if(dt.getUTCFullYear()!==y||dt.getUTCMonth()!==m-1
      ||dt.getUTCDate()!==d)return "";
    return y+"-"+String(m).padStart(2,"0")+"-"
      +String(d).padStart(2,"0");
  }
  function bounds(){
    var today=bkkKey(Date.now());
    if(F.range==="today")return [today,today];
    if(F.range==="yesterday"){
      var y=shiftKey(today,-1);return [y,y];}
    if(F.range==="month")return [today.slice(0,8)+"01",today];
    if(F.range==="custom"){
      var a=F.from||"",b=F.to||"";
      if(a&&b&&a>b){var t=a;a=b;b=t;}
      return [a,b];
    }
    return [shiftKey(today,-6),today];
  }
  /* Ngày tạo từ trường thời gian thật, chữ hôm nay/hôm qua,
     hoặc mã phiếu NH-181226-... / PN-1512-... / CAN-201226-... */
  function dateKeyOf(text){
    var s=String(text||""),today=bkkKey(Date.now());
    if(/hôm nay/i.test(s))return today;
    if(/hôm qua/i.test(s))return shiftKey(today,-1);
    var m=s.match(/(\d{4})-(\d{2})-(\d{2})/);
    if(m)return validKey(m[1],m[2],m[3]);
    m=s.match(/(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})/);
    if(m)return validKey(m[3],m[2],m[1]);
    m=s.match(/[-_](\d{2})(\d{2})(\d{2})(?:[-_]|$)/);
    if(m)return validKey(2000+ +m[3],m[2],m[1]);
    m=s.match(/[-_](\d{2})(\d{2})(?:[-_]|$)/);
    if(m){
      var y=+today.slice(0,4),k=validKey(y,m[2],m[1]);
      /* Mã tháng 12 xem đầu tháng 1 là phiếu năm trước. */
      if(k&&k>today&&+m[2]===12&&+today.slice(5,7)===1)
        k=validKey(y-1,m[2],m[1]);
      return k;
    }
    return "";
  }
  function isHistoryScreen(){
    return typeof state!=="undefined"
      &&(state.screen==="lich-su"||state.screen==="kho-so");
  }
  /* Mã phiếu -> ngày tạo + chữ tìm kiếm đầy đủ (người tạo,
     mọi sản phẩm trong dòng phiếu) lấy từ state thật. */
  function slipIndex(){
    var idx={};
    if(typeof state==="undefined")return idx;
    function put(id,dateText,search){
      if(!id)return;
      idx[String(id)]={key:dateKeyOf(dateText||id),
        search:search||""};
    }
    (state.stockIn||[]).concat(state.stockOut||[]).forEach(function(x){
      put(x.id,(x.time||"")+" "+x.id,[x.id,x.by,x.prod,x.why,
        x.warehouse,x.status].concat((x.lines||[]).map(function(l){
          return l.prod+" "+(l.code||"");})).join(" "));
    });
    (state.khoChecks||[]).forEach(function(c){
      put(c.id,(c.time||"")+" "+c.id,
        [c.id,c.by,c.prod,c.status].join(" "));
    });
    (state.khoProcess||[]).forEach(function(b){
      put(b.id,(b.time||"")+" "+b.id,
        [b.id,b.by,b.prod,b.title,b.status].join(" "));
    });
    (state.khoSuggests||[]).forEach(function(g){
      put(g.id,(g.time||"")+" "+g.id,
        [g.id,g.by,g.prod,g.prodLabel,g.status].join(" "));
    });
    (state.weighTickets||[]).forEach(function(t){
      var dt=t.createdMs?bkkKey(Number(t.createdMs))
        :dateKeyOf((t.createdAt||"")+" "+t.id);
      idx[String(t.id)]={key:dt,search:[t.id,t.sale,t.prod,t.khoBy,
        t.status].concat((t.lines||[]).map(function(l){
          return l.prod+" "+(l.code||"")+" "+(l.order||"");
        })).join(" ")};
    });
    return idx;
  }
  function cardCode(el){
    var t=(el.getAttribute("data-search")||el.textContent||"").trim();
    var m=t.match(/^([A-Za-z]{1,6}[-_][A-Za-z0-9]+(?:[-_][A-Za-z0-9]+)*)/);
    return m?m[1]:"";
  }
  function annotate(box){
    var idx=slipIndex(),fresh=0;
    Array.prototype.forEach.call(box.children,function(el){
      if(el.hasAttribute&&el.hasAttribute("data-empty"))return;
      if(!el.classList||!(el.classList.contains("item-card")
        ||el.classList.contains("row")))return;
      var code=cardCode(el),hit=idx[code];
      if(hit&&hit.search){
        var cur=el.getAttribute("data-search")||"";
        if(cur.indexOf(hit.search)<0)
          el.setAttribute("data-search",cur+" "+hit.search);
      }
      if(!el.hasAttribute("data-vt-hist-date")){
        el.setAttribute("data-vt-hist-date",
          (hit&&hit.key)||dateKeyOf(
            code+" "+(el.textContent||"")));
        fresh++;
      }
    });
    return fresh;
  }
  function dateOk(el){
    var text=el.textContent||"";
    /* Màn Kho Admin là bàn việc: việc đang chờ không bị giấu
       bởi lọc lịch sử. Lịch sử phiếu Kho chỉ có phiếu đã xong. */
    if(typeof state!=="undefined"&&state.screen==="kho-so"
      &&/Chờ cân|Đang cân|Chờ duyệt|Chờ hàng|Hàng chờ/.test(text))
      return true;
    var k=el.getAttribute("data-vt-hist-date")||"";
    if(!k)return F.range==="custom"&&!F.from&&!F.to;
    var b=bounds();
    if(b[0]&&k<b[0])return false;
    if(b[1]&&k>b[1])return false;
    return true;
  }
  function isHistoryBox(box){
    if(!isHistoryScreen()||!box||!box.querySelectorAll)return false;
    var cards=box.querySelectorAll(".item-card[data-cat],.row[data-cat]");
    for(var i=0;i<cards.length;i++)
      if(SLIP_CATS[cards[i].getAttribute("data-cat")])return true;
    return state.screen==="lich-su";
  }
  /* Phân trang/lọc loại/tìm kiếm giữ nguyên cơ chế cũ; chỉ tạm
     đổi cat của phiếu ngoài khoảng ngày trong lúc applyPaged
     đếm và chia trang, xong trả lại cat gốc. */
  if(typeof applyPaged==="function"&&!window.__vtHistPagedWrapped){
    window.__vtHistPagedWrapped=true;
    var origApplyPaged=applyPaged;
    applyPaged=function(box){
      stripExactEmpty(document);
      if(!isHistoryBox(box))return origApplyPaged(box);
      annotate(box);
      /* data-filter="all" bỏ qua cat nên phải mã hóa đồng thời
         loại phiếu + khoảng ngày vào cat tạm trong lúc đếm/trang. */
      var type=box.getAttribute("data-filter")||"all";
      var effective=type==="all"?"__vt-trong-khoang-ngay":type;
      var changed=[];
      Array.prototype.forEach.call(box.children,function(el){
        if(el.classList&&(el.classList.contains("item-card")
          ||el.classList.contains("row"))){
          var cat=el.getAttribute("data-cat");
          var show=dateOk(el)&&(type==="all"||cat===type);
          changed.push([el,cat]);
          el.setAttribute("data-cat",
            show?effective:"__vt-ngoai-khoang-ngay");
        }
      });
      box.setAttribute("data-filter",effective);
      try{return origApplyPaged(box);}
      finally{
        box.setAttribute("data-filter",type);
        changed.forEach(function(x){
          if(x[1]==null)x[0].removeAttribute("data-cat");
          else x[0].setAttribute("data-cat",x[1]);
        });
        stripExactEmpty(document);
      }
    };
  }
  function barHTML(){
    var h='<div class="vt-history-filter" '
      +'aria-label="Lọc lịch sử phiếu theo thời gian">'
      +'<div class="vt-history-ranges" role="group" '
      +'aria-label="Khoảng thời gian">'
      +RANGES.map(function(x){
        return '<button type="button" class="vt-history-range'
          +(F.range===x[0]?" on":"")+'" data-vt-history-range="'
          +x[0]+'" aria-pressed="'+(F.range===x[0])+'">'
          +x[1]+'</button>';
      }).join("")+'</div>';
    h+='<div class="vt-history-custom"'
      +(F.range==="custom"?"":" hidden")+'>'
      +'<label>Từ <input type="date" data-vt-history-from value="'
      +F.from+'"></label>'
      +'<label>Đến <input type="date" data-vt-history-to value="'
      +F.to+'"></label></div>';
    return h+'</div>';
  }
  function historyBox(content){
    var boxes=content.querySelectorAll("[data-paged]");
    for(var i=0;i<boxes.length;i++)
      if(isHistoryBox(boxes[i]))return boxes[i];
    return null;
  }
  function paintBar(bar){
    bar.querySelectorAll("[data-vt-history-range]").forEach(function(b){
      var on=b.getAttribute("data-vt-history-range")===F.range;
      b.classList.toggle("on",on);
      b.setAttribute("aria-pressed",String(on));
    });
    var custom=bar.querySelector(".vt-history-custom");
    if(custom)custom.hidden=F.range!=="custom";
    var from=bar.querySelector("[data-vt-history-from]");
    var to=bar.querySelector("[data-vt-history-to]");
    if(from&&from.value!==F.from)from.value=F.from;
    if(to&&to.value!==F.to)to.value=F.to;
  }
  function decorate(){
    stripExactEmpty(document);
    if(!isHistoryScreen())return;
    var content=document.getElementById("content");
    if(!content)return;
    /* Màn lịch sử 0451 có thanh lọc riêng (một trạng thái):
       không chèn thanh 0409 thứ hai gây hai kỳ cùng sáng. */
    if(content.querySelector("[data-vt451-hist-range]")){
      content.querySelectorAll("[data-vt-history-range]")
        .forEach(function(b){
          var bar=b.closest(".vt-history-filter");
          if(bar)bar.remove();
        });
      return;
    }
    var box=historyBox(content);
    if(!box)return;
    var search=content.querySelector("[data-list-search]");
    if(search){
      search.placeholder="Tìm mã phiếu, người tạo, sản phẩm…";
      search.setAttribute("aria-label",
        "Tìm mã phiếu, người tạo, sản phẩm");
    }
    var bar=content.querySelector(".vt-history-filter");
    var fresh=annotate(box);
    if(!bar){
      var wrap=document.createElement("div");
      wrap.innerHTML=barHTML();
      bar=wrap.firstChild;
      var anchor=search&&search.closest(".list-search");
      if(anchor&&anchor.parentNode)
        anchor.parentNode.insertBefore(bar,anchor.nextSibling);
      else box.parentNode.insertBefore(bar,box);
      box.setAttribute("data-page","1");
      if(typeof applyPaged==="function")applyPaged(box);
    }else{
      paintBar(bar);
      if(fresh&&typeof applyPaged==="function")applyPaged(box);
    }
  }
  function refilter(){
    var content=document.getElementById("content");
    if(!content)return;
    var bar=content.querySelector(".vt-history-filter");
    if(bar)paintBar(bar);
    var box=historyBox(content);
    if(box){
      box.setAttribute("data-page","1");
      if(typeof applyPaged==="function")applyPaged(box);
    }
  }
  document.addEventListener("click",function(e){
    var b=e.target.closest
      &&e.target.closest("[data-vt-history-range]");
    if(!b)return;
    F.range=b.getAttribute("data-vt-history-range");
    refilter();
  });
  document.addEventListener("change",function(e){
    var el=e.target;
    if(!el||!el.hasAttribute)return;
    if(el.hasAttribute("data-vt-history-from")){
      F.from=el.value;F.range="custom";refilter();
    }else if(el.hasAttribute("data-vt-history-to")){
      F.to=el.value;F.range="custom";refilter();
    }
  });
  var timer=0;
  new MutationObserver(function(){
    clearTimeout(timer);timer=setTimeout(decorate,30);
  }).observe(document.documentElement,{childList:true,subtree:true});
  setTimeout(decorate,0) /* v58 nút hiện ngay */;
})();
