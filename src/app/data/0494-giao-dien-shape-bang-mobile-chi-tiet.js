"use strict";
/* v6.010127.59 (June 20:02 01/01/2027): giao diện PC/Mobile
   mượt, shape phân tách nội dung, bảng dữ liệu rõ.
   PC giữ đầy đủ cột; Mobile tự giữ cột quan trọng, cột phụ
   ẩn và mở toàn bộ chi tiết dòng bằng center modal.
   Thanh cố định là khung giao diện hiện ngay (0491/0493),
   dữ liệu chỉ thay vào nội dung bên dưới.
   Không đổi backend/dữ liệu/quyền/vận hành; không chạm
   luồng khóa Ship/Vận đơn/Thu ngân. */
(function(){
  if(window.__vtShapeTable494)return;
  window.__vtShapeTable494=true;
  var LOCKED={ship:1,vandon:1,thungan:1};
  function locked(){
    return typeof state!=="undefined"&&LOCKED[state.dept];
  }
  function esc(s){
    return String(s==null?"":s).replace(/[&<>"']/g,function(c){
      return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];
    });
  }
  function norm(s){
    return String(s||"").toLowerCase()
      .normalize("NFD").replace(/[\u0300-\u036f]/g,"")
      .replace(/đ/g,"d").replace(/\s+/g," ").trim();
  }
  function headersOf(table){
    var row=table.querySelector("thead tr");
    if(!row)return [];
    return Array.prototype.map.call(row.children,function(th){
      return th.textContent.replace(/\s+/g," ").trim();
    });
  }
  function importantIndexes(headers){
    var keep={},count=0;
    function add(i){
      if(i>=0&&i<headers.length&&!keep[i]){keep[i]=1;count++;}
    }
    /* Hai cột đầu thường là STT/mã + tên đối tượng. */
    add(0);add(1);
    var priority=[
      /trang thai|tinh trang/,
      /tong|doanh thu|so tien|gia tri|cod|phi/,
      /ton|co the ban|so luong|don|lead|diem|ty le|ti le/,
      /ngay|thoi gian|han/,
      /bo phan|kho|nguoi|sale|ship|khach/
    ];
    priority.forEach(function(re){
      if(count>=4)return;
      for(var i=2;i<headers.length;i++){
        if(re.test(norm(headers[i]))){add(i);break;}
      }
    });
    for(var i=2;i<headers.length&&count<4;i++)add(i);
    /* Thao tác luôn hiện để Mobile không mất chức năng. */
    headers.forEach(function(h,i){
      if(/thao tac|hanh dong|chuc nang/.test(norm(h)))keep[i]=1;
    });
    return keep;
  }
  function cellText(cell){
    if(!cell)return "—";
    var clone=cell.cloneNode(true);
    clone.querySelectorAll(".vt494-detail-btn").forEach(function(el){
      el.remove();
    });
    var text=clone.textContent.replace(/\s+/g," ").trim();
    if(!text){
      var img=clone.querySelector("img[alt]");
      if(img)text=img.getAttribute("alt")||"";
    }
    return text||"—";
  }
  function openDetail(table,row){
    if(typeof openModal!=="function")return;
    var headers=headersOf(table);
    var panel=table.closest(".panel,.sm-card,.card");
    var head=panel&&panel.querySelector(
      ".panel-head h3,.panel-head .panel-title,h3");
    var first=row.children[1]||row.children[0];
    var title=(head&&head.textContent.trim())
      ||table.getAttribute("aria-label")||"Chi tiết dữ liệu";
    var sub=cellText(first);
    var body='<div class="vt494-detail-wrap"><table class="vt494-detail-table"><tbody>'
      +headers.map(function(h,i){
        return "<tr><th>"+esc(h||("Thông tin "+(i+1)))+"</th><td>"
          +esc(cellText(row.children[i]))+"</td></tr>";
      }).join("")
      +"</tbody></table></div>";
    openModal(title,sub,body,"",null);
    var modal=document.querySelector(".modal");
    if(modal)modal.classList.add("vt494-center-modal");
    var scrim=document.getElementById("scrim");
    if(scrim)scrim.classList.add("vt494-center-scrim");
  }
  function eligible(table){
    if(table.closest(".modal,form"))return false;
    if(table.classList.contains("week-table")
      ||table.classList.contains("vt-perm-table")
      ||table.classList.contains("mkt483-form")
      ||table.classList.contains("vt494-detail-table"))return false;
    var headers=headersOf(table);
    if(headers.length<5)return false;
    if(table.querySelector("tbody input,tbody select,tbody textarea"))
      return false;
    var bad=false;
    table.querySelectorAll("th,td").forEach(function(cell){
      if((cell.colSpan||1)>1||(cell.rowSpan||1)>1)bad=true;
    });
    return !bad;
  }
  function processTable(table){
    if(!eligible(table))return;
    var headers=headersOf(table);
    var keep=importantIndexes(headers);
    table.classList.add("vt494-table");
    var wrap=table.parentElement;
    if(wrap&&wrap.id!=="content")wrap.classList.add("vt494-table-wrap");
    var headRow=table.querySelector("thead tr");
    if(headRow){
      Array.prototype.forEach.call(headRow.children,function(th,i){
        th.classList.toggle("vt494-secondary",!keep[i]);
        th.dataset.vt494Col=String(i);
      });
    }
    table.querySelectorAll("tbody > tr").forEach(function(row){
      if(row.children.length!==headers.length)return;
      Array.prototype.forEach.call(row.children,function(td,i){
        td.classList.toggle("vt494-secondary",!keep[i]);
        td.dataset.vt494Col=String(i);
        if(!td.dataset.vt494Label)
          td.dataset.vt494Label=headers[i]||"";
      });
      if(row.dataset.vt494Ready)return;
      row.dataset.vt494Ready="1";
      row.classList.add("vt494-row");
      var actionIndex=-1;
      headers.forEach(function(h,i){
        if(/thao tac|hanh dong|chuc nang/.test(norm(h)))
          actionIndex=i;
      });
      var host=actionIndex>=0?row.children[actionIndex]
        :(row.children[1]||row.children[0]);
      if(!host||host.querySelector(".vt494-detail-btn"))return;
      var btn=document.createElement("button");
      btn.type="button";
      btn.className="btn gray sm vt494-detail-btn";
      btn.textContent="Chi tiết";
      btn.setAttribute("aria-label","Xem chi tiết đầy đủ");
      btn.addEventListener("click",function(e){
        e.preventDefault();e.stopPropagation();
        openDetail(table,row);
      });
      host.appendChild(btn);
    });
  }
  function trimToasts(){
    var box=document.getElementById("toasts");
    if(!box)return;
    var items=box.querySelectorAll(".toast");
    /* Tối đa 2 toast: thông báo mới không xếp chồng che thao tác. */
    for(var i=0;i<items.length-2;i++)items[i].remove();
  }
  function normalize(){
    document.body.classList.toggle("vt494-on",!locked());
    trimToasts();
    if(locked()||!document.body.classList.contains("authed"))return;
    var content=document.getElementById("content");
    if(!content)return;
    content.querySelectorAll(
      ".panel,.sm-card,.card,.kpi,.sm-stat,.vt479-kpi,.vt478-kpi,.vt-conn-kpi"
    ).forEach(function(el){el.classList.add("vt494-shape");});
    content.querySelectorAll("table").forEach(processTable);
  }
  var queued=false;
  function queue(){
    if(queued)return;
    queued=true;
    (window.queueMicrotask||function(fn){Promise.resolve().then(fn);})
      (function(){queued=false;try{normalize();}catch(err){}});
  }
  var content=document.getElementById("content");
  if(content&&window.MutationObserver){
    new MutationObserver(queue).observe(content,
      {childList:true,subtree:true});
  }
  var toasts=document.getElementById("toasts");
  if(toasts&&window.MutationObserver){
    new MutationObserver(trimToasts).observe(toasts,
      {childList:true});
  }
  window.addEventListener("resize",queue,{passive:true});
  try{normalize();}catch(err){}
  window.__vtShapeTable494Diag={normalize:normalize};
})();
