"use strict";
function khoSlipList(kind){
  return kind==="can"?state.weighTickets
    :kind==="nhap"?state.stockIn
    :kind==="xuat"?state.stockOut
    :kind==="kiem"?state.khoChecks
    :kind==="che-bien"?state.khoProcess
    :state.khoSuggests;
}
function khoSlipLabel(kind,x){
  if(kind==="can") return "phiếu cân "+x.id+" · "+x.prod;
  if(kind==="nhap") return "phiếu nhập "+x.id+" · "+x.prod;
  if(kind==="xuat") return "phiếu xuất "+x.id+" · "+x.prod;
  if(kind==="kiem") return "phiếu kiểm "+x.id+" · "+x.prod;
  if(kind==="che-bien") return "phiếu chế biến "+x.id+" · "+x.title;
  return "đề xuất nhập "+x.id+" · "+x.prodLabel;
}
function khoSlipCreator(kind,x){
  if(kind==="can") return "Sale "+x.sale+" tạo phiếu"+(x.khoBy?" · Kho cân: "+x.khoBy:"");
  return x.by+" tạo";
}
function openKhoDelete(kind,id){
  if(!isAdminLike()){
    toast("err","Kho không tự xóa phiếu, chỉ Admin và Giám đốc mới xóa được");
    return;
  }
  var actor=DEPTS[state.dept].user, actorRole=DEPTS[state.dept].role;
  var list=khoSlipList(kind);
  var x=list.filter(function(i){return i.id===id;})[0];
  if(!x){ toast("err","Phiếu này không còn nữa, đã báo Admin"); return; }
  var label=khoSlipLabel(kind,x), creator=khoSlipCreator(kind,x);
  var body='<div class="d-row"><span>Phiếu sẽ xóa</span><b>'+esc(label)+'</b></div>'
    +'<div class="d-row"><span>Người tạo phiếu</span><b>'+esc(creator)+'</b></div>'
    +'<div class="d-row"><span>Người xóa</span><b>'+esc(actor)+' ('+esc(actorRole)+')</b></div>'
    +fieldHTML(["reason","Lý do xóa (cần nhập)","textarea","","Ví dụ: phiếu tạo nhầm, trùng phiếu, sai số lượng…",1]);
  openModal("Xóa "+label,
    "Kho không tự xóa phiếu, chỉ Admin/Giám đốc xóa được · xóa kèm lý do, ghi nhật ký tên tài khoản "+actor+" ("+actorRole+") · dữ liệu đã xóa vẫn giữ vết để đối soát",
    body,"Xóa phiếu",function(){
      var v=readForm([["reason","Lý do","textarea","","",1]]);
      if(!v){ toast("err","Chưa nhập lý do xóa"); return; }
      var idx=list.indexOf(x);
      if(idx>=0) list.splice(idx,1);
      if(kind==="can")
        state.saleTickets=state.saleTickets.filter(function(t){return t.id!==id;});
      closeModal();
      pushActivity(actor,"Xóa "+label,"Lý do: "+v.reason+" · "+creator);
      pushNotif("kho","he-thong",actor+" ("+actorRole+") đã xóa "+label,"Lý do: "+v.reason);
      toast("ok",actor+" ("+actorRole+") đã xóa "+label+" — đã ghi nhật ký kèm lý do");
      renderScreen();
    });
}
