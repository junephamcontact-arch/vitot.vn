"use strict";
DYNAMIC["admin:nhan-su"]=function(){
  return {sub:isDirector()
      ?"Họ tên, SĐT, ngày sinh, địa chỉ, Gmail, bộ phận, "
        +"vai trò, ngày vào làm, hình thức + thời gian làm việc,"
        +" lương cơ bản · bấm dòng mở chi tiết"
      :"Họ tên, SĐT, ngày sinh, địa chỉ, Gmail, bộ phận, "
        +"vai trò, ngày vào làm, hình thức + thời gian làm việc,"
        +" lương cơ bản · PIN và Key POS chỉ Admin hệ thống",
    headActs:isDirector()?[]:
    [["Thêm nhân sự","kt-add-staff","","primary","plus"],
     ["Thêm bộ phận","form:department","","gray","plus"]]};
};
