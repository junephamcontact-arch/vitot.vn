"use strict";
CUSTOM.khoRecon=function(){
  var r=state.recon;
  var h='<div class="panel"><div class="panel-head"><span class="chip green">'+ic("scan")+'</span><h3>Phiên đối soát trừ kho · '+esc(r.by)+' phụ trách</h3></div><div class="rows">'
    +rowHTML({t:"Dòng hàng đã quét khớp",s:r.by+" quét đối soát hàng hóa trong phiên · trong lúc quét không trừ gì",
      amt:r.matchedCount+" dòng",badge:["Khớp","green"],
      acts:r.closed?[]:[["Quét thêm","form:recon-scan","","tinted","scan"]]})
    +r.matched.map(function(m){
      return rowHTML({t:m.prod+" · "+fmtQty(m.qty)+" "+m.unit,s:"Đơn "+m.order+" · "+r.by+" quét khớp"+(r.closed?" · đã trừ kho khi chốt phiên":" · chờ chốt phiên mới trừ kho"),
        badge:[r.closed?"Đã trừ kho":"Chờ chốt",r.closed?"green":"amber"],acts:[]});
    }).join("")
    +rowHTML({t:"Dòng không khớp sản phẩm",s:"Chuyển hàng chờ June (Admin) xử lí, chưa trừ kho",
      amt:r.mismatch.length+" dòng",badge:["Chờ Admin","red"],acts:[]})
    +r.mismatch.map(function(m){
      return rowHTML({t:m.prod+" · "+fmtQty(m.qty)+" "+m.unit,s:"Đơn "+m.order+" · "+m.why+" · chưa trừ kho, chờ June (Admin)",
        badge:["Không khớp","red"],acts:[]});
    }).join("")
    +rowHTML({t:"Trừ kho",s:r.closed?r.closedBy+" đã chốt phiên · phiếu xuất trừ kho "+r.slipId+" đã tạo, tồn đã trừ theo dòng khớp"
        :"Chỉ trừ khi "+r.by+" chốt phiên, trong lúc quét không trừ gì",
      badge:[r.closed?"Đã chốt phiên":"Chưa chốt",r.closed?"green":"amber"],acts:[]})
    +'</div><div class="row-actions" style="margin-top:14px">'
    +(r.closed?actBtn(["Mở phiên mới","recon-new","","primary","scan"])
              :actBtn(["Chốt phiên đối soát","recon-close","","primary","check"]))
    +'</div></div>';
  return h;
};

/* Màn Kho phía Admin: số liệu nhập/xuất/kiểm/chế biến/đối soát +
   mọi phiếu, chỉ Admin xóa kèm lý do */
