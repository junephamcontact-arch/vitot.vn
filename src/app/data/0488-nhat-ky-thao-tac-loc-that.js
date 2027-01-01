"use strict";
/* Nhật ký thao tác (June 01/01/2027): bỏ hẳn thanh tìm kiếm và
   lọc bộ phận, chỉ giữ bảng + phân trang. Controller riêng chạy
   ở capture phase để một lần bấm chuyển trang chỉ xử lí một lần,
   không bị các handler danh sách chung trùng lặp làm nhảy trang. */
(function(){
  function pageSlice(total,page,per,pc){
    per=per===50?50:30;
    var pages=Math.max(1,Math.ceil(total/per));
    page=Math.min(Math.max(1,Number(page)||1),pages);
    var start=pc?(page-1)*per:0;
    var end=pc?Math.min(total,start+per):total;
    return {page:page,pages:pages,per:per,start:start,end:end};
  }
  window.VitotAuditPager={pageSlice:pageSlice};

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
  function apply(panel){
    if(!panel||applying) return;
    var box=panel.querySelector("[data-audit-box]")
      ||panel.querySelector(".vt-audit-wrap[data-paged]");
    if(!box) return;
    applying=true;
    try{
      /* Không còn tìm kiếm/lọc: xóa trạng thái cũ nếu còn sót
         để bảng luôn hiện đủ thao tác, không bị ẩn dòng. */
      box.setAttribute("data-filter","all");
      box.removeAttribute("data-q");
      var rows=rowsOf(box);
      var pc=isPc();
      var pg=pageSlice(rows.length,
        box.getAttribute("data-page"),
        Number(box.getAttribute("data-per-page"))||30,pc);
      box.setAttribute("data-page",String(pg.page));
      box.setAttribute("data-per-page",String(pg.per));
      rows.forEach(function(r){ r.style.display="none"; });
      rows.slice(pg.start,pg.end).forEach(function(r){
        r.style.display="";
      });
      rows.forEach(function(r,i){
        var cell=r.querySelector(":scope > td.vt-stt");
        if(cell) cell.textContent=String(i+1);
      });
      var empty=box.querySelector("[data-empty]");
      if(empty) empty.hidden=rows.length>0;
      var pager=ensurePager(panel,box);
      pager.hidden=!pc||pg.pages<=1;
      var info=pager.querySelector(".pg-info");
      if(info) info.textContent=rows.length
        ?"Hiển thị "+(pg.start+1)+"–"+pg.end+" / "
          +rows.length+" thao tác":"0 thao tác";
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
        rows.length,pg.page,pg.per,pc?"pc":"mobile",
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
    var pageBtn=e.target.closest(
      ".vt-audit-panel [data-page-go],"
      +".vt-audit-panel [data-page-prev],"
      +".vt-audit-panel [data-page-next]");
    if(!pageBtn||pageBtn.disabled) return;
    var panel=panelOf(pageBtn), box=boxOf(panel);
    if(!panel||!box) return;
    e.preventDefault(); e.stopPropagation();
    var page=Number(box.getAttribute("data-page"))||1;
    if(pageBtn.hasAttribute("data-page-prev")) page--;
    else if(pageBtn.hasAttribute("data-page-next")) page++;
    else page=Number(pageBtn.getAttribute("data-page-go"))||1;
    box.setAttribute("data-page",String(page));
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
      var sig=[rows.length,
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
  window.vitotAuditPagerRefresh=scan;
})();
