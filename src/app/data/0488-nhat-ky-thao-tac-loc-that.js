"use strict";
/* Nhật ký thao tác (June 01/01/2027): lọc bộ phận + tìm kiếm +
   phân trang phải chạy thật và khớp số lượng. Controller riêng
   chạy ở capture phase để một lần bấm chỉ xử lí một lần, không bị
   các handler danh sách chung trùng lặp làm nhảy trang/lệch số. */
(function(){
  function norm(v){
    if(typeof normText==="function") return normText(v||"");
    return String(v||"").normalize("NFD")
      .replace(/[\u0300-\u036f]/g,"").replace(/đ/g,"d")
      .replace(/Đ/g,"D").toLowerCase().trim();
  }
  function deptKey(v){
    var t=norm(v);
    if(!t||t==="all") return "all";
    if(/ke toan/.test(t)) return "ketoan";
    if(/thu ngan/.test(t)) return "thungan";
    if(/van don/.test(t)) return "vandon";
    if(/quan tri/.test(t)) return "quantri";
    if(/giam doc/.test(t)) return "giamdoc";
    if(/hcns|nhan su/.test(t)) return "hcns";
    if(/mkt|ads|marketing/.test(t)) return "mkt";
    if(/shopee/.test(t)) return "shopee";
    if(/ship|giao hang/.test(t)) return "ship";
    if(/kho/.test(t)) return "kho";
    if(/sale|ban hang|cskh/.test(t)) return "sale";
    if(/admin/.test(t)) return "admin";
    return t.replace(/\s+/g,"-");
  }
  function matches(row,filter,q){
    var f=deptKey(filter||"all");
    if(f!=="all"&&deptKey(row.cat)!==f) return false;
    var needle=norm(q||"");
    return !needle||norm(row.search||"").indexOf(needle)>=0;
  }
  function pageSlice(total,page,per,pc){
    per=per===50?50:30;
    var pages=Math.max(1,Math.ceil(total/per));
    page=Math.min(Math.max(1,Number(page)||1),pages);
    var start=pc?(page-1)*per:0;
    var end=pc?Math.min(total,start+per):total;
    return {page:page,pages:pages,per:per,start:start,end:end};
  }
  window.VitotAuditFilter={deptKey:deptKey,matches:matches,
    pageSlice:pageSlice};

  var applying=false, scheduled=false;
  function isPc(){
    var shell=document.querySelector(".shell");
    return !(shell&&shell.classList.contains("mobile"))
      &&window.innerWidth>767;
  }
  function rowsOf(box){
    var tbody=box.querySelector("table tbody");
    return tbody?Array.prototype.slice.call(tbody.children):[];
  }
  function pagerOf(panel,box){
    var next=box.nextElementSibling;
    if(next&&next.classList.contains("pager")) return next;
    return panel.querySelector(".pager");
  }
  function ensurePager(panel,box){
    var pager=pagerOf(panel,box);
    if(pager) return pager;
    pager=document.createElement("nav");
    pager.className="pager";
    pager.setAttribute("aria-label","Phân trang: danh sách thao tác");
    pager.innerHTML='<span class="pg-info"></span>'
      +'<label class="pg-size">Thẻ/trang '
      +'<select data-page-size aria-label="Số thao tác mỗi trang">'
      +'<option value="30">30</option>'
      +'<option value="50">50</option></select></label>'
      +'<button type="button" class="pg-btn" data-page-prev>'
      +'‹ Trước</button><span class="pg-pages"></span>'
      +'<button type="button" class="pg-btn" data-page-next>'
      +'Sau ›</button>';
    box.parentNode.insertBefore(pager,box.nextSibling);
    return pager;
  }
  function pageNumbers(page,pages){
    if(pages<=7){
      var all=[]; for(var i=1;i<=pages;i++) all.push(i); return all;
    }
    var keep=[1,page-1,page,page+1,pages].filter(function(p,i,a){
      return p>=1&&p<=pages&&a.indexOf(p)===i;
    }).sort(function(a,b){return a-b;});
    var out=[];
    keep.forEach(function(p,i){
      if(i>0&&p-keep[i-1]>1) out.push("…");
      out.push(p);
    });
    return out;
  }
  function syncChips(panel,rows,filter){
    var counts={all:rows.length};
    rows.forEach(function(r){
      var k=deptKey(r.getAttribute("data-cat")
        ||r.getAttribute("data-dept-label")||"");
      counts[k]=(counts[k]||0)+1;
    });
    panel.querySelectorAll("[data-audit-filter]").forEach(function(b){
      var k=deptKey(b.getAttribute("data-audit-filter"));
      b.setAttribute("aria-pressed",k===filter?"true":"false");
      var c=b.querySelector(".vt-audit-count");
      if(!c){
        c=document.createElement("span");
        c.className="vt-audit-count";
        b.appendChild(document.createTextNode(" "));
        b.appendChild(c);
      }
      c.textContent=String(counts[k]||0);
    });
  }
  function apply(panel){
    if(!panel||applying) return;
    var box=panel.querySelector("[data-audit-box]")
      ||panel.querySelector(".vt-audit-wrap[data-paged]");
    if(!box) return;
    applying=true;
    try{
      var rows=rowsOf(box);
      var filter=deptKey(box.getAttribute("data-filter")||"all");
      var q=box.getAttribute("data-q")||"";
      var matching=rows.filter(function(r){
        return matches({
          cat:r.getAttribute("data-cat")
            ||r.getAttribute("data-dept-label")||"",
          search:r.getAttribute("data-search")||r.textContent||""
        },filter,q);
      });
      var pc=isPc();
      var pg=pageSlice(matching.length,
        box.getAttribute("data-page"),
        Number(box.getAttribute("data-per-page"))||30,pc);
      box.setAttribute("data-filter",filter);
      box.setAttribute("data-page",String(pg.page));
      box.setAttribute("data-per-page",String(pg.per));
      rows.forEach(function(r){ r.style.display="none"; });
      matching.slice(pg.start,pg.end).forEach(function(r){
        r.style.display="";
      });
      matching.forEach(function(r,i){
        var cell=r.querySelector(":scope > td.vt-stt");
        if(cell) cell.textContent=String(i+1);
      });
      var empty=box.querySelector("[data-empty]");
      if(empty) empty.hidden=matching.length>0;
      syncChips(panel,rows,filter);
      var total=panel.querySelector("[data-audit-total]")
        ||panel.querySelector(".vt-audit-toolbar .pill");
      if(total){
        total.textContent=(filter!=="all"||q)
          ?matching.length+"/"+rows.length+" thao tác"
          :rows.length+" thao tác";
      }
      var pager=ensurePager(panel,box);
      pager.hidden=!pc||pg.pages<=1;
      var info=pager.querySelector(".pg-info");
      if(info) info.textContent=matching.length
        ?"Hiển thị "+(pg.start+1)+"–"+pg.end+" / "
          +matching.length+" thao tác":"0 thao tác";
      var size=pager.querySelector(".pg-size");
      if(size&&size.childNodes[0])
        size.childNodes[0].textContent="Thẻ/trang ";
      var sel=pager.querySelector("[data-page-size]");
      if(sel){
        sel.value=String(pg.per);
        sel.setAttribute("aria-label","Số thao tác mỗi trang");
      }
      var pagesEl=pager.querySelector(".pg-pages");
      if(pagesEl){
        pagesEl.innerHTML="";
        pageNumbers(pg.page,pg.pages).forEach(function(p){
          if(p==="…"){
            var sp=document.createElement("span");
            sp.className="pg-ellipsis"; sp.textContent="…";
            sp.setAttribute("aria-hidden","true");
            pagesEl.appendChild(sp); return;
          }
          var b=document.createElement("button");
          b.type="button"; b.className="pg-btn";
          b.textContent=String(p);
          b.setAttribute("data-page-go",String(p));
          b.setAttribute("aria-label","Trang "+p+" / "+pg.pages);
          if(p===pg.page) b.setAttribute("aria-current","page");
          pagesEl.appendChild(b);
        });
      }
      var prev=pager.querySelector("[data-page-prev]");
      var next=pager.querySelector("[data-page-next]");
      if(prev) prev.disabled=pg.page<=1;
      if(next) next.disabled=pg.page>=pg.pages;
      panel.dataset.auditSignature=[
        rows.length,filter,q,pg.page,pg.per,pc?"pc":"mobile",
        rows.length?rows[0].textContent.slice(0,80):"",
        rows.length?rows[rows.length-1].textContent.slice(0,80):""
      ].join("|");
    }finally{ applying=false; }
  }
  function panelOf(el){
    return el&&el.closest?el.closest(".vt-audit-panel"):null;
  }
  function boxOf(panel){
    return panel&&(panel.querySelector("[data-audit-box]")
      ||panel.querySelector(".vt-audit-wrap[data-paged]"));
  }
  document.addEventListener("click",function(e){
    if(!e.target.closest) return;
    var chip=e.target.closest(".vt-audit-panel [data-audit-filter]");
    var pageBtn=e.target.closest(
      ".vt-audit-panel [data-page-go],"
      +".vt-audit-panel [data-page-prev],"
      +".vt-audit-panel [data-page-next]");
    var el=chip||pageBtn;
    if(!el) return;
    var panel=panelOf(el), box=boxOf(panel);
    if(!panel||!box) return;
    e.preventDefault(); e.stopPropagation();
    if(chip){
      box.setAttribute("data-filter",
        deptKey(chip.getAttribute("data-audit-filter")));
      box.setAttribute("data-page","1");
    }else{
      if(pageBtn.disabled) return;
      var page=Number(box.getAttribute("data-page"))||1;
      if(pageBtn.hasAttribute("data-page-prev")) page--;
      else if(pageBtn.hasAttribute("data-page-next")) page++;
      else page=Number(pageBtn.getAttribute("data-page-go"))||1;
      box.setAttribute("data-page",String(page));
    }
    apply(panel);
  },true);
  document.addEventListener("input",function(e){
    if(!e.target.closest) return;
    var input=e.target.closest(".vt-audit-panel [data-audit-search]");
    if(!input) return;
    var panel=panelOf(input), box=boxOf(panel);
    if(!panel||!box) return;
    e.stopPropagation();
    box.setAttribute("data-q",norm(input.value.trim()));
    box.setAttribute("data-page","1");
    apply(panel);
  },true);
  document.addEventListener("change",function(e){
    if(!e.target.closest) return;
    var sel=e.target.closest(".vt-audit-panel [data-page-size]");
    if(!sel) return;
    var panel=panelOf(sel), box=boxOf(panel);
    if(!panel||!box) return;
    e.preventDefault(); e.stopPropagation();
    box.setAttribute("data-per-page",sel.value==="50"?"50":"30");
    box.setAttribute("data-page","1");
    apply(panel);
  },true);
  function scan(){
    scheduled=false;
    document.querySelectorAll(".vt-audit-panel").forEach(function(panel){
      var box=boxOf(panel);
      if(!box) return;
      var rows=rowsOf(box);
      var sig=[rows.length,box.getAttribute("data-filter")||"all",
        box.getAttribute("data-q")||"",
        box.getAttribute("data-page")||"1",
        box.getAttribute("data-per-page")||"30",
        isPc()?"pc":"mobile",
        rows.length?rows[0].textContent.slice(0,80):"",
        rows.length?rows[rows.length-1].textContent.slice(0,80):""
      ].join("|");
      if(panel.dataset.auditSignature!==sig) apply(panel);
    });
  }
  function schedule(){
    if(scheduled||applying) return;
    scheduled=true;
    setTimeout(scan,0);
  }
  function boot(){
    scan();
    var content=document.getElementById("content");
    if(content&&window.MutationObserver){
      new MutationObserver(schedule).observe(content,{
        childList:true,subtree:true
      });
    }
    window.addEventListener("resize",schedule);
  }
  if(document.readyState==="loading")
    document.addEventListener("DOMContentLoaded",boot);
  else boot();
  window.vitotAuditFilterRefresh=scan;
})();
