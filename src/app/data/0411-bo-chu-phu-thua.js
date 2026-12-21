"use strict";
/* v70 June 20/12/2026: rà soát chữ phụ toàn app.
   Bỏ mô tả dưới tiêu đề, nhãn nguồn demo/thật, câu chúc,
   ghi chú lặp lại số đã hiện trên biểu đồ và khối Dữ liệu demo.
   Giữ nhãn trường, trạng thái, cảnh báo và việc cần thao tác. */
(function(){
  var WARN=/lỗi|chưa kết nối|mất kết nối|khóa|hết hạn|quá hạn|cảnh báo|thiếu|chưa đủ|chưa cài|chưa đặt|cần xử lí|cần xử lý|chờ duyệt|chờ cân|đang chờ|không được|bắt buộc|vượt/i;
  function txt(el){return ((el&&el.textContent)||"").replace(/\s+/g," ").trim();}
  function clean(root){
    root=root||document;
    if(!root.querySelectorAll)return;
    /* Nhãn nguồn: demo/thật bỏ; lỗi/chưa kết nối là cảnh báo, giữ. */
    root.querySelectorAll(".src-tag").forEach(function(el){
      var t=txt(el);
      if(/^(Dữ liệu demo|Dữ liệu thật)\b/i.test(t))el.remove();
    });
    /* Phụ đề biểu đồ + công thức lặp dưới tiêu đề. */
    root.querySelectorAll(
      ".vt-rchart-head-txt p,.vt-order-chart-head p")
      .forEach(function(el){el.remove();});
    /* Ghi chú biểu đồ: chỉ giữ giới hạn phạm vi hiển thị,
       bỏ câu lặp Cao nhất/Tổng đã thấy trên cột. */
    root.querySelectorAll(".vt-rchart-note").forEach(function(el){
      var keep=txt(el).split(/(?<=\.)\s+/).filter(function(s){
        return /^(Hiện \d+|Chỉ hiện nhóm)/i.test(s);
      });
      if(keep.length)el.textContent=keep.join(" ");
      else el.remove();
    });
    /* Trống biểu đồ: giữ trạng thái, bỏ câu giải thích. */
    root.querySelectorAll(".vt-rchart-empty span")
      .forEach(function(el){el.remove();});
    /* Câu chúc dưới tiêu đề: giữ vai trò/quyền, bỏ lời chúc. */
    root.querySelectorAll(".panel-head p,.page-head p,.cfg-text")
      .forEach(function(el){
        var t=txt(el);
        if(/Chúc bạn/i.test(t)){
          el.textContent=t.split(/\s*·\s*Chúc bạn/i)[0];
          return;
        }
        /* v2.201226.37: .cfg-text là dấu chữ tùy chỉnh gắn cả
           h3/pill/nút; chỉ bỏ đoạn phụ <p>, không xóa tiêu đề,
           pill hay nút trong panel-head (lịch mất tiêu đề/tháng). */
        if(el.tagName==="P"
            &&el.closest(".panel-head,.page-head")&&!WARN.test(t))
          el.remove();
      });
    /* Khẩu hiệu đăng nhập không phải ngôn ngữ công việc. */
    root.querySelectorAll(".ov-sub,.login-slogan").forEach(function(el){
      if(/Món ngon nổi tiếng/i.test(txt(el)))el.remove();
    });
    /* Chữ demo/snapshot còn sót trong đoạn phụ: bỏ cả đoạn,
       trừ cảnh báo thao tác thật. */
    root.querySelectorAll(
      "p,.admin-note,.report-note")
      .forEach(function(el){
        var t=txt(el);
        if(/Dữ liệu demo|snapshot 15\/12|chỉ để xem bố cục/i.test(t)
          &&!/lỗi|chưa kết nối|khóa|bắt buộc/i.test(t))
          el.remove();
      });
    root.querySelectorAll(
      "li,tr,.row,.item-card")
      .forEach(function(el){
        if(/Nhãn nguồn dữ liệu bị tắt|Dữ liệu thật chỉ có snapshot|Dữ liệu thật kèm thời điểm/i
          .test(txt(el)))el.remove();
      });
  }
  var queued=false,pendingRoots=[];
  var RELEVANT=".src-tag,.vt-rchart-head-txt,.vt-order-chart-head,"
    +".vt-rchart-note,.vt-rchart-empty,.panel-head,.page-head,"
    +".cfg-text,.ov-sub,.login-slogan,.admin-note,.report-note";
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
  /* v72: chỉ quét node mới liên quan, không quét toàn trang
     sau mỗi toast/render nền gây giật/nháy. */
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
  window.__vtCleanSubtext=clean;
})();
