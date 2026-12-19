"use strict";
(function(){
  for(var d=15;d<=21;d++){
    var modes=state.scheduleWeek[MY_SALE]||[];
    if(modes[d-15]) state.calModes[calKey(2026,11,d)]=modes[d-15];
  }
  state.weighTickets.forEach(updateWeighStatus);
  var a=attOf(MY_SALE);
  state.attendanceIn=!!a.in; state.checkedOut=!!a.out;
  var origMySchedule=CUSTOM.mySchedule;
  CUSTOM.mySchedule=function(){ return origMySchedule()+CUSTOM.myScheduleTeam(); };
})();

/* ===== Xóa phiếu Kho: chỉ Admin =====
   Kho không tự xóa bất kỳ phiếu/thẻ nào (phiếu cân, nhập, xuất,
   kiểm, chế biến, đề xuất) nên giao diện Kho không có icon thùng rác
   hay nút xóa. Chỉ Admin xóa được ở màn Kho / Đề xuất nhập của Admin,
   xóa kèm lý do và ghi nhật ký tên tài khoản Admin. */
