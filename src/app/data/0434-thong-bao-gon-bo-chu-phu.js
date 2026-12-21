"use strict";
/* v2.201226.16 June:
   - Nhãn thông báo nằm song song một hàng.
   - Nhân viên chỉ nhận thông báo việc/trạng thái, không link
     Drive/URL hay chi tiết kỹ thuật; ảnh chỉ báo Đã lưu.
   - Bỏ chữ nhỏ giải thích thừa toàn app; giữ nhãn trường,
     trạng thái, cảnh báo và hậu quả thao tác cần biết. */
(function(){
  function txt(el){return ((el&&el.textContent)||"")
    .replace(/\s+/g," ").trim();}
  function cleanNotice(value){
    var t=String(value||"");
    t=t.replace(/\s*Ảnh:\s*https?:\/\/\S+/gi,"");
    t=t.replace(/\s*https?:\/\/\S+/gi,"");
    t=t.replace(/,?\s*mở app xem ảnh nhé/gi,"");
    t=t.replace(/\s*—\s*mở app xem số kg, ảnh đang lưu nền và xác nhận lấy nhé/gi,
      " — ảnh đang lưu");
    t=t.replace(/\s*—\s*mở app xem ảnh và xác nhận lấy nhé/gi,
      " — ảnh đã lưu");
    t=t.replace(/đã lưu xong/gi,"đã lưu");
    t=t.replace(/\s+([.,;:])/g,"$1").replace(/[ \t]{2,}/g," ").trim();
    if(t&&!/[.!?…]$/.test(t))t+=".";
    return t;
  }
  function isAdmin(){
    try{return typeof isAdminLike==="function"&&isAdminLike();}
    catch(e){return false;}
  }
  function cleanStaffToast(value){
    var t=cleanNotice(value);
    if(isAdmin())return t;
    t=t.replace(/chưa có mã dòng Neon/gi,"chưa sẵn sàng");
    t=t.replace(/chưa có mã Neon/gi,"chưa sẵn sàng");
    t=t.replace(/chưa gắn được Drive\/Neon/gi,"chưa lưu được");
    t=t.replace(/chưa lưu được Drive/gi,"chưa lưu được");
    t=t.replace(/ảnh đang lưu Drive nền/gi,"ảnh đang lưu");
    t=t.replace(/ảnh lưu Drive nền/gi,"ảnh đang lưu");
    t=t.replace(/kèm ảnh Drive/gi,"kèm ảnh");
    t=t.replace(/\s+(vào|trên|từ)\s+Neon(?:\s+(?:Sale|Kho|Ship|Nhân viên))?/gi,"");
    t=t.replace(/\s+(vào|trên|từ)\s+(?:Google\s+)?Drive/gi,"");
    t=t.replace(/\s+Drive\/Neon/gi,"");
    t=t.replace(/\s+Drive\b/gi,"");
    t=t.replace(/\s+Neon\b/gi,"");
    return t.replace(/\s+([.,;:])/g,"$1").replace(/[ \t]{2,}/g," ").trim();
  }
  if(typeof toast==="function"&&!toast.__vtCleanNotice){
    var origToast=toast;
    toast=function(kind,msg){
      return origToast(kind,cleanStaffToast(msg));
    };
    toast.__vtCleanNotice=true;
    window.toast=toast;
  }
  var KEEP=/lỗi|chưa|cần|bắt buộc|không được|khóa|hết hạn|quá hạn|cảnh báo|thiếu|vượt|PIN|mật khẩu|bảo mật|xóa|không khôi phục|giữ nguyên|không bị xóa/i;
  function clean(root){
    root=root||document;
    if(!root.querySelectorAll)return;
    /* Thông báo cũ đã lưu: bỏ link/chi tiết ngay khi hiển thị. */
    root.querySelectorAll(
      ".notif-card h4,.vt-nc-open b,.toast b").forEach(function(el){
        var before=txt(el),after=cleanNotice(before);
        /* h4 có thể còn pill ở bản cũ; chỉ sửa nút chữ đầu tiên. */
        if(before!==after&&!el.querySelector(".pill"))
          el.textContent=after;
        else if(before!==after){
          Array.prototype.forEach.call(el.childNodes,function(node){
            if(node.nodeType===3)
              node.nodeValue=cleanNotice(node.nodeValue);
          });
        }
      });
    /* Chưa đọc + loại tin + người gửi/giờ song song một hàng. */
    root.querySelectorAll(".notif-card,.vt-nc-item").forEach(function(card){
      var meta=card.querySelector(".notif-meta,.vt-nc-meta");
      if(!meta)return;
      var pill=card.querySelector("h4 .pill");
      if(pill)meta.insertBefore(pill,meta.firstChild);
      var sub=card.querySelector(".c-sub,.vt-nc-sub");
      if(sub&&(!txt(sub)||txt(sub)==="Hệ thống"
          ||meta.textContent.indexOf(txt(sub))>=0))
        sub.remove();
    });
    /* Trạng thái ảnh: chỉ Đang lưu / Đã lưu / Chưa lưu được. */
    root.querySelectorAll("[data-vt-photo-status]").forEach(function(el){
      var t=txt(el),next=t
        .replace(/Đang lưu Drive(?: nền)?(?:\s*·\s*\d+KB)?/gi,"Đang lưu…")
        .replace(/Đã lưu Drive/gi,"Đã lưu")
        .replace(/Lỗi lưu Drive\s*·\s*bấm Thử lại/gi,
          "Chưa lưu được · Thử lại");
      if(next!==t)el.textContent=next;
    });
    /* Chữ giải thích thuần túy trong ghi chú/cài đặt/hộp thoại. */
    root.querySelectorAll(".set-note,.report-note").forEach(function(el){
      var t=txt(el);
      if(!KEEP.test(t))el.remove();
    });
    root.querySelectorAll("#modalSub,.m-sub").forEach(function(el){
      var t=txt(el);
      if(t.length>90&&!KEEP.test(t))el.textContent="";
    });
  }
  var queued=false,pendingRoots=[];
  var RELEVANT=".notif-card,.vt-nc-item,.toast,[data-vt-photo-status],"
    +".set-note,.report-note,#modalSub,.m-sub";
  function schedule(roots){
    if(roots)pendingRoots=pendingRoots.concat(roots);
    if(queued)return;queued=true;
    requestAnimationFrame(function(){
      queued=false;var list=pendingRoots;pendingRoots=[];
      if(!list.length){clean(document);return;}
      list.forEach(function(r){if(r&&r.isConnected!==false)clean(r);});
    });
  }
  if(document.readyState==="loading")
    document.addEventListener("DOMContentLoaded",function(){schedule();});
  else schedule();
  new MutationObserver(function(records){
    var roots=[];
    records.forEach(function(rec){
      Array.prototype.forEach.call(rec.addedNodes||[],function(n){
        if(n.nodeType!==1)return;
        if(n.matches&&n.matches(RELEVANT))roots.push(n);
        else if(n.querySelector&&n.querySelector(RELEVANT))roots.push(n);
      });
    });
    if(roots.length)schedule(roots);
  }).observe(document.documentElement,{childList:true,subtree:true});
  window.__vtCleanNotice=cleanNotice;
  window.__vtCleanStaffToast=cleanStaffToast;
})();
