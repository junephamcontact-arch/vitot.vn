"use strict";
/* v69 June 20/12/2026:
   - Đã đặt hàng: không nút thao tác.
   - Hủy lấy: ghi Neon Kho, trạng thái Hủy, hiện lý do hủy,
     không nút thao tác nữa.
   - Tạo phiếu cân: form trống mặc định, thêm dòng cũng trống.
   - Loa Sale báo Đã cân khi Kho xác nhận gửi ảnh: lớp 0404. */
(function(){
  var cancelBusy={};
  function ticketOf(id){
    return (state.weighTickets||[]).filter(function(t){
      return t.id===id;})[0];
  }
  function resetWeighForm(){
    var box=document.getElementById("weighLines");
    if(box)box.innerHTML=weighLineHTML("","");
  }
  document.addEventListener("click",function(e){
    var el=e.target.closest&&e.target.closest("[data-act]");
    if(!el)return;
    var kind=el.getAttribute("data-act");
    var arg=el.getAttribute("data-arg")||"";
    if(kind==="add-weigh-line"){
      var box=document.getElementById("weighLines");
      if(!box)return;
      e.preventDefault();e.stopPropagation();
      e.stopImmediatePropagation();
      box.insertAdjacentHTML("beforeend",weighLineHTML("",""));
      var lines=box.querySelectorAll(".weigh-line");
      var input=lines[lines.length-1]
        &&lines[lines.length-1].querySelector(".weigh-prod,input");
      if(input)input.focus();
      return;
    }
    if(kind==="weigh-recall"||kind==="weigh-cancel-take"){
      var p=String(arg).split("|"),t=ticketOf(p[0]);
      var l=t?t.lines[Number(p[1])]:null;
      if(l&&(l.st==="da-dat"||l.st==="huy-lay")){
        e.preventDefault();e.stopPropagation();
        e.stopImmediatePropagation();
        toast("warn",l.st==="da-dat"
          ?"Dòng đã đặt hàng, không thao tác nữa"
          :"Dòng đã hủy, không thao tác nữa");
        return;
      }
    }
    if(kind!=="weigh-cancel-take")return;
    var parts=String(arg).split("|"),ticket=ticketOf(parts[0]);
    var line=ticket?ticket.lines[Number(parts[1])]:null;
    if(!ticket||!line)return;
    e.preventDefault();e.stopPropagation();
    e.stopImmediatePropagation();
    if(ticket.sale!==MY_SALE){
      toast("err","Chỉ Sale tạo phiếu mới hủy lấy được phiếu "
        +ticket.id);return;
    }
    if(line.st==="da-lay"){
      toast("err","Dòng "+line.prod
        +" đã xác nhận lấy và trừ kho, không hủy lấy được");return;
    }
    var body=fieldHTML(["reason","Lý do hủy (cần nhập)","textarea","",
      "Ví dụ: khách đổi món, không lấy dòng này nữa",1]);
    openModal("Hủy lấy · "+line.prod+" · phiếu "+ticket.id,
      (line.kg?"Đã cân "+line.kg+" kg · ":"")
      +"Hủy xong trạng thái chuyển Hủy, lý do hiện trên phiếu, "
      +"Kho nhận thông báo ngay.",
      body,"Hủy lấy",function(){
        var v=readForm([["reason","Lý do","textarea","","",1]]);
        if(!v){toast("err","Chưa nhập lý do hủy");return;}
        var key=ticket.id+"|"+line.lineId;
        if(cancelBusy[key])return;
        cancelBusy[key]=1;
        var done=function(){
          line.st="huy-lay";line.rawStatus="cancelled";
          line.cancelReason=v.reason;line.cancelledBy=MY_SALE;
          if(typeof updateWeighStatus==="function")
            updateWeighStatus(ticket);
          if(window.__vtWeighFilter)window.__vtWeighFilter.tab="huy";
          closeModal();
          toast("ok","Đã hủy "+line.prod+" phiếu "+ticket.id
            +" · Lý do: "+v.reason);
          if(typeof renderPreservingScroll==="function")
            renderPreservingScroll();
          if(window.vitotLoadWeighNeon)window.vitotLoadWeighNeon();
          delete cancelBusy[key];
        };
        if(line.lineId&&window.vitotApiFetch){
          window.vitotApiFetch("/api/legacy/weigh/line/cancel",
            {lineId:line.lineId,reason:v.reason,code:ticket.id})
            .then(done)
            .catch(function(err){
              delete cancelBusy[key];
              toast("err",(err&&err.message)
                ||"Chưa hủy được, báo Admin");
            });
        }else{
          delete cancelBusy[key];
          toast("err","Phiếu chưa có mã dòng Neon — tải lại phiếu cân rồi hủy lại");
          if(window.vitotLoadWeighNeon)window.vitotLoadWeighNeon();
        }
      });
  },true);
  window.vitotResetWeighForm=resetWeighForm;
})();
