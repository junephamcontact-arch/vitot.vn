"use strict";
DYNAMIC["vandon:tong-quan-dvvc"]=function(){
  var st=orderStats();
  return {
    hero:["COD chưa thu",fmtMoney(SNAP.codUnpaidToday).replace("đ"," <small>đ</small>"),SNAP.codUnpaidTodayN+" đơn tạo hôm nay · đã giao chưa thu "+SNAP.codDeliveredUnpaidN+" đơn · chốt trước 22:00"],
    kpis:[["wallet","COD chưa thu",fmtMoney(SNAP.codUnpaidToday).replace("đ","<small>đ</small>"),SNAP.codUnpaidTodayN+" đơn tạo hôm nay","warn","",""],
          ["truck","Đã gửi hàng",SNAP.daGui+" <small>đơn</small>",fmtMoney(SNAP.daGuiSum)+" · pipeline FOOD từ 13/12","","",""],
          ["box","Đã xác nhận chờ Kho",SNAP.xacNhan+" <small>đơn</small>",fmtMoney(SNAP.xacNhanSum)+" · cũ nhất 14:00 hôm nay","warn","",""],
          ["receipt","Đã thu tiền",SNAP.collectedOrders+" <small>đơn</small>",fmtMoney(SNAP.collected)+" đã thu hôm nay","","",""]],
    attention:[[SNAP.xacNhan+" đơn Đã xác nhận chờ Kho đóng hàng","Cũ nhất 14:00 hôm nay · Đang đóng hàng và Chờ chuyển hàng hiện không còn đơn trong pipeline","dieu-phoi","Điều phối"],
               ["Chưa thu COD "+fmtMoney(SNAP.codDeliveredUnpaid),SNAP.codDeliveredUnpaidN+" đơn · lớn nhất #251098 COD 3.454.500đ","doi-soat-cod","Đối soát COD"]]
  };
};
