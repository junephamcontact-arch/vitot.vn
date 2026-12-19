"use strict";
DYNAMIC["kho:trang-chu"]=function(){
  var alerts=invAlerts(), wait=state.weighTickets.filter(function(t){return pendingWeighLines(t).length;}).length;
  var diff=state.khoChecks.filter(function(c){return c.status==="Chờ giải trình"||c.status==="Đã giải trình";}).length;
  var suggWait=state.khoSuggests.filter(function(g){return g.status==="Chờ duyệt";}).length;
  return {
    hero:["Cảnh báo tồn",alerts.length+" <small>mặt hàng</small>",
      alerts.length?alerts.map(function(a){return a.x.prod+" "+a.kind.toLowerCase();}).join(" · "):"Tồn kho ổn định"],
    kpis:[["scale","Phiếu chờ cân",wait+" <small>phiếu</small>","Chờ Kho cân, lâu nhất ở đầu","","",""],
          ["alert","Hết / sắp hết",alerts.filter(function(a){return a.kind!=="Lệch tồn";}).length+" <small>mặt hàng</small>","Cần đề xuất nhập","warn","",""],
          ["list","Lệch tồn",diff+" <small>phiếu kiểm</small>","Giải trình và duyệt lệch tồn","warn","",""],
          ["in","Phiếu nhập hôm nay",todaySlips(state.stockIn).length+" <small>phiếu</small>","Đều kèm ảnh chụp","","",""]],
    attention:alerts.slice(0,3).map(function(a){
        return [a.x.prod+" "+a.kind.toLowerCase(),a.txt+" · "+a.x.checkedBy+" kiểm gần nhất",
          a.kind==="Lệch tồn"?"kiem-kho":"de-xuat-nhap",a.kind==="Lệch tồn"?"Giải trình":"Đề xuất nhập"];
      }).concat(wait?[[wait+" phiếu cân đang chờ Kho cân","Phiếu chờ lâu nhất ở đầu · cân xong Sale nghe báo và xác nhận lấy theo dòng","phieu-can","Cân ngay"]]:[])
      .concat(suggWait?[[suggWait+" đề xuất nhập chờ Admin duyệt","June (Admin) duyệt xong Kho tạo phiếu nhập khi hàng về","de-xuat-nhap","Xem đề xuất"]]:[]),
    panels:[["box","Tồn kho hôm nay","tra-cuu-ton",state.inventory.slice(0,3).map(function(x){
              return [x.prod,fmtQty(x.real)+" "+x.unit+(Math.abs(x.book-x.real)>0.001?" · lệch "+fmtQty(x.real-x.book)+" "+x.unit:x.real<=0?" · hết hàng":" · khớp tồn")];})],
            ["list","Phiếu Kho","lich-su",[["Nhập hàng",todaySlips(state.stockIn).length+" phiếu · đều có ảnh chụp"],
              ["Xuất hàng",todaySlips(state.stockOut).length+" phiếu · đều có ảnh chụp"],
              ["Kiểm kho",state.khoChecks.length+" phiếu · "+diff+" chờ xử lí lệch"],
              ["Chế biến",state.khoProcess.filter(function(b){return b.status==="Đang chế biến";}).length+" mẻ đang chế biến"],
              ["Đối soát trừ kho",state.recon.closed?"Đã chốt phiên":"Chưa chốt phiên · "+state.recon.mismatch.length+" dòng không khớp"]]]]
  };
};
