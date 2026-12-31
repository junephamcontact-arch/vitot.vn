"use strict";
/* v5.311226.89 (June 31/12/2026): thêm STT dễ đếm cho mọi bảng /
   danh sách chính của Admin, Giám đốc, Ship, Kế toán nội bộ,
   Kế toán tổng hợp. Chỉ hiển thị: cột STT đầu bảng, badge STT
   trên thẻ danh sách; đánh số đúng thứ tự đang hiện sau lọc /
   tìm kiếm / phân trang (trang sau nối tiếp trang trước).
   Không đổi logic Ship/Vận đơn/Thu ngân, không đổi dữ liệu.
   Thẻ đơn Ship đã có ship-seq sẵn nên không gắn thêm. */
(function(){
  var DEPTS=["admin","giamdoc","ship","ketoan","ketoan-th",
    "ketoan-nb","ketoanth","ketoannb"];
  function allowed(){
    var u=window.VITOT_AUTH_USER||{};
    if(u.admin===true)return true;
    var d="";
    try{d=String((typeof state!=="undefined"&&state.dept)||"");}catch(e){}
    return DEPTS.indexOf(d)>=0||DEPTS.indexOf(String(u.dept||""))>=0;
  }
  function injectCss(){
    if(document.getElementById("vtSttCss"))return;
    var st=document.createElement("style");st.id="vtSttCss";
    st.textContent=
      "th.vt-stt-th,td.vt-stt{width:44px;min-width:36px;max-width:56px;"
      +"text-align:center!important;white-space:nowrap;"
      +"font-variant-numeric:tabular-nums}"
      +"td.vt-stt{font-weight:700;color:var(--muted,#5b6b5e)}"
      +".vt-stt-badge{display:inline-flex;align-items:center;"
      +"justify-content:center;min-width:26px;height:26px;padding:0 7px;"
      +"border-radius:999px;background:#e7f3e9;color:#1F6B2E;"
      +"font-size:12px;font-weight:800;line-height:1;"
      +"font-variant-numeric:tabular-nums;flex:0 0 auto}"
      +".card>.vt-stt-badge{margin-bottom:8px}"
      +".vt-slip-list-card{position:relative}"
      +".vt-slip-list-card>.vt-stt-badge{position:absolute;top:12px;"
      +"right:12px;z-index:1}"
      +"@media(max-width:760px){th.vt-stt-th,td.vt-stt{width:36px;"
      +"min-width:32px}}";
    document.head.appendChild(st);
  }
  function isDetailRow(tr){
    var first=tr.children&&tr.children[0];
    if(!first)return true;
    if(first.classList&&first.classList.contains("vt-stt"))return false;
    var span=Number(first.getAttribute&&first.getAttribute("colspan"))||1;
    return span>1||/(^|\s)(detail|empty|expand)/.test(tr.className||"");
  }
  function removeInjected(table){
    table.querySelectorAll("th.vt-stt-th,td.vt-stt").forEach(
      function(cell){cell.remove()});
  }
  function hasRankColumn(headRow){
    return Array.prototype.some.call(headRow.children,function(th){
      var txt=(th.textContent||"").trim().toLowerCase()
        .replace(/\s+/g," ");
      return txt==="hạng"||txt.indexOf("hạng /")===0
        ||txt.indexOf("hạng/")===0||txt==="xếp hạng"
        ||txt==="top"||txt.indexOf("top ")===0;
    });
  }
  function ensureTable(table){
    if(table&&table.hasAttribute("data-no-stt")){
      removeInjected(table);table.dataset.vtSttSkip="1";return false;}
    if(!table||table.dataset.vtSttSkip)return false;
    if(table.classList.contains("week-table")){
      table.dataset.vtSttSkip="1";return false;}
    var thead=table.querySelector("thead");
    var tbody=table.querySelector("tbody");
    if(!thead||!tbody)return false;
    var headRow=thead.querySelector("tr");
    if(!headRow||headRow.children.length<2)return false;
    var firstTh=headRow.children[0];
    if(firstTh.classList.contains("vt-stt-th"))return true;
    var firstTxt=(firstTh.textContent||"").trim().toLowerCase();
    if(firstTxt==="stt"||firstTxt==="#"||hasRankColumn(headRow)){
      removeInjected(table);
      table.dataset.vtSttSkip="1";return false;}
    var th=document.createElement("th");
    th.scope="col";th.className="vt-stt-th";th.textContent="STT";
    headRow.insertBefore(th,headRow.firstChild);
    Array.prototype.forEach.call(tbody.children,function(tr){
      ensureRow(tr);
    });
    var tfoot=table.querySelector("tfoot");
    if(tfoot)Array.prototype.forEach.call(tfoot.children,function(tr){
      ensureRow(tr,true);
    });
    return true;
  }
  function ensureRow(tr,isFoot){
    if(!tr||!tr.children||!tr.children.length)return;
    var first=tr.children[0];
    if(first.classList&&first.classList.contains("vt-stt"))return;
    if(isDetailRow(tr)){
      if(!tr.dataset.vtSttSpan){
        tr.dataset.vtSttSpan="1";
        var span=Number(first.getAttribute("colspan"))||1;
        first.setAttribute("colspan",String(span+1));
      }
      return;
    }
    var td=document.createElement("td");
    td.className="vt-stt";td.setAttribute("data-label","STT");
    td.textContent=isFoot?"":"";
    tr.insertBefore(td,tr.firstChild);
  }
  function visible(el){
    return el.style.display!=="none"&&!el.hidden;
  }
  function renumberTable(table){
    if(!ensureTable(table))return;
    var tbody=table.querySelector("tbody");
    if(!tbody)return;
    /* Bảng trong hộp phân trang: applyPaged đã đánh số theo
       danh sách khớp lọc; ở đây chỉ bổ sung ô còn thiếu. */
    var paged=table.closest&&table.closest("[data-paged]");
    var n=0;
    Array.prototype.forEach.call(tbody.children,function(tr){
      ensureRow(tr);
      var cell=tr.querySelector(":scope > td.vt-stt");
      if(!cell)return;
      if(paged&&cell.textContent)return;
      if(visible(tr)){n++;cell.textContent=String(n);}
    });
  }
  function badge(el){
    var b=el.querySelector(":scope > .vt-stt-badge");
    if(!b){
      b=document.createElement("span");
      b.className="vt-stt-badge";b.setAttribute("aria-hidden","true");
      el.insertBefore(b,el.firstChild);
    }
    return b;
  }
  function renumberCards(){
    /* Danh sách thẻ phân trang (không gồm thẻ đơn Ship đã có số) */
    document.querySelectorAll("#content [data-paged]").forEach(
      function(box){
        if(box.querySelector("table"))return;
        var n=0;
        Array.prototype.forEach.call(box.children,function(el){
          if(el.hasAttribute("data-empty"))return;
          if(!el.classList||!el.classList.contains("card"))return;
          if(el.classList.contains("ship-card"))return;
          var b=badge(el);
          if(b.textContent&&box.dataset.vtSttPaged)return;
          if(visible(el)){n++;b.textContent=String(n);}
        });
      });
    /* Thẻ phiếu Kho/Kế toán: số ở góc phải thẻ */
    var seen=[];
    document.querySelectorAll("#content .vt-slip-list-card")
      .forEach(function(card){
        var parent=card.parentElement;
        if(!parent)return;
        if(seen.indexOf(parent)<0)seen.push(parent);
      });
    seen.forEach(function(parent){
      var n=0;
      Array.prototype.forEach.call(parent.children,function(el){
        if(!el.classList||!el.classList.contains("vt-slip-list-card"))
          return;
        if(visible(el)){n++;badge(el).textContent=String(n);}
      });
    });
  }
  var busy=false;
  function process(){
    if(busy||!allowed())return;
    busy=true;
    try{
      injectCss();
      document.querySelectorAll(
        "#content table,#modalBody table,.modal table")
        .forEach(renumberTable);
      renumberCards();
    }catch(e){}
    busy=false;
  }
  /* Phân trang/lọc: đánh số theo đúng danh sách khớp, trang sau
     nối tiếp (31, 32...), không quay lại 1. */
  if(typeof applyPaged==="function"&&!window.__vtSttPagedWrapped){
    window.__vtSttPagedWrapped=true;
    var origApplyPaged=applyPaged;
    applyPaged=function(box){
      var r=origApplyPaged(box);
      try{
        if(!allowed()||!box)return r;
        injectCss();
        var filter=box.getAttribute("data-filter")||"all";
        var q=box.getAttribute("data-q")||"";
        var cards=(typeof pagedCards==="function")
          ?pagedCards(box):[];
        var matching=cards.filter(function(c){
          if(filter!=="all"&&c.getAttribute("data-cat")!==filter)
            return false;
          if(!q)return true;
          var txt=(typeof normText==="function")
            ?normText(c.getAttribute("data-search")||c.textContent)
            :String(c.textContent||"").toLowerCase();
          return txt.indexOf(q)>=0;
        });
        box.dataset.vtSttPaged="1";
        matching.forEach(function(c,i){
          if(c.tagName==="TR"){
            var rowTable=c.closest&&c.closest("table");
            if(rowTable&&(rowTable.hasAttribute("data-no-stt")
              ||rowTable.dataset.vtSttSkip))return;
            ensureRow(c);
            var cell=c.querySelector(":scope > td.vt-stt");
            if(cell)cell.textContent=String(i+1);
          }else if(c.classList&&c.classList.contains("card")
            &&!c.classList.contains("ship-card")){
            badge(c).textContent=String(i+1);
          }
        });
        var tbl=box.querySelector("table");
        if(tbl)ensureTable(tbl);
      }catch(e){}
      return r;
    };
    window.applyPaged=applyPaged;
  }
  var timer=null;
  function schedule(){
    if(timer)return;
    timer=setTimeout(function(){timer=null;process();},60);
  }
  function boot(){
    process();
    var content=document.getElementById("content");
    var modal=document.getElementById("modalBody");
    if(window.MutationObserver){
      var obs=new MutationObserver(function(muts){
        for(var i=0;i<muts.length;i++){
          var t=muts[i].target;
          if(t&&t.classList&&(t.classList.contains("vt-stt")
            ||t.classList.contains("vt-stt-badge")))continue;
          schedule();return;
        }
      });
      if(content)obs.observe(content,{childList:true,subtree:true});
      if(modal)obs.observe(modal,{childList:true,subtree:true});
    }
    document.addEventListener("click",schedule,true);
  }
  if(document.readyState==="loading")
    document.addEventListener("DOMContentLoaded",boot);
  else boot();
  window.vitotSttRefresh=process;
})();
