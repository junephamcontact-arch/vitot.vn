"use strict";
/* v2.201226.7 (June 20/12/2026): tài khoản Admin không báo
   danh nên bỏ hẳn giao diện chấm công cá nhân cho gọn: không
   thẻ Vào/Ra ca hôm nay, không lịch sử chấm công của tôi,
   không Lịch sử OT của tôi / nút Đăng ký OT. Màn Chấm công
   của Admin chỉ giữ quản trị nhân sự: OT chờ duyệt + bảng
   nhân viên đang làm (kèm bút sửa/xóa lượt chấm của Admin).
   Nhân viên và Giám đốc giữ nguyên giao diện cá nhân. */
(function(){
  function isAdminAccount(){
    var u=window.VITOT_AUTH_USER||{};
    var dept=String(u.dept||state.dept||"");
    return dept==="admin"||state.dept==="admin"
      ||(dept==="quantri"
        &&/\badmin\b/i.test(String(u.role||"")));
  }
  function managementPanels(){
    var h="";
    if(typeof otApprovePanel==="function")h+=otApprovePanel();
    if(typeof attTeamPanel==="function")h+=attTeamPanel();
    return h;
  }

  var origCommonAtt=CUSTOM.commonAtt;
  CUSTOM.commonAtt=function(){
    if(isAdminAccount())return managementPanels();
    return origCommonAtt?origCommonAtt():"";
  };

  /* Admin mở thẳng màn chấm công bộ phận khác vẫn ở giao diện
     Admin và chỉ thấy phần quản trị, không lọt khối cá nhân. */
  var origMyAttendance=CUSTOM.myAttendance;
  CUSTOM.myAttendance=function(){
    if(isAdminAccount())return managementPanels();
    return origMyAttendance?origMyAttendance():"";
  };

  /* Chặn cả đường bấm còn sót ở màn khác: Admin không gọi
     báo danh/đăng ký OT cá nhân nữa nên không còn toast lỗi
     "Tài khoản Admin không báo danh". Duyệt/từ chối OT và
     sửa/xóa chấm công nhân sự vẫn đi qua bình thường. */
  var origHandleAct=handleAct;
  handleAct=function(kind,arg,label,el){
    if(isAdminAccount()
        &&["check-in","check-out","common-att-in",
          "common-att-out","loc-confirm","form:ot",
          "ot-cancel"].indexOf(kind)>=0)
      return;
    return origHandleAct(kind,arg,label,el);
  };
  if(typeof formSaveHook==="function"){
    var origFormSaveHook=formSaveHook;
    formSaveHook=function(name,arg,v,photoState){
      if(isAdminAccount()&&name==="ot")return "stop";
      return origFormSaveHook(name,arg,v,photoState);
    };
  }
})();
