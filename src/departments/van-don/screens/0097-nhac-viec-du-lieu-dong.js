"use strict";
DYNAMIC["vandon:nhac-viec"]=function(){
  var st=orderStats();
  return {items:[
    {t:"Gán ship cho "+st.unassigned+" đơn chưa có ship",s:MY_VANDON+" điều phối · Đang đóng hàng và Chờ chuyển hàng",badge:["Chưa xong","amber"],acts:[["Mở điều phối","go","vandon:dieu-phoi","tinted","truck"]]},
    {t:"Xử lí "+st.notDone+" đơn Hủy / Hoàn / Hoàn 1 phần",s:MY_VANDON+" phối hợp Sale và ship · hạn trong hôm nay",badge:["Chưa xong","amber"],acts:[["Mở giám sát","go","vandon:giam-sat-ship","gray","route"]]},
    {t:"Nhắc ship nộp COD trước 22:00",s:"COD đang trên đường "+fmtMoney(st.sentCod)+" · "+MY_VANDON+" đối soát",badge:["Chưa xong","amber"],acts:[["Nhắc tất cả ship","ok",MY_VANDON+" đã nhắc "+SHIP5.join(", ")+" nộp COD trước 22:00","tinted","bell"]]}
  ]};
};
/* Phiếu kiểm / chế biến / đề xuất phía Kho vẽ từ dữ liệu dùng chung
   với Admin; phía Kho không có nút xóa, Admin xóa là mất theo */
