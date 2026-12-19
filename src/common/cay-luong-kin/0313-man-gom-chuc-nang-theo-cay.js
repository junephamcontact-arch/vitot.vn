"use strict";

CUSTOM.phanQuyen=function(){
  var rows=[
    ["Admin","Toàn quyền hệ thống · cao nhất","green"],
    ["Giám đốc","Xem · Chốt · Phân xử vận hành","blue"],
    ["Quản lí bộ phận","Quản lí bộ phận của mình","amber"],
    ["Nhân viên","Đúng quyền bộ phận","grey"]
  ].map(function(r){
    return '<tr>'+dtNameCell("Vai trò",r[0],"")
      +dtCell("Quyền",pill(r[1],r[2]),"dt-left")+'</tr>';
  }).join("");
  var h='<div class="panel"><div class="panel-head">'
    +'<span class="chip purple">'+ic("key")+'</span>'
    +'<h3>Phân quyền</h3>'+treeRolePill()+'</div></div>'
    +dtPanel("key","purple","Mức quyền","",
      dtTable("Bảng mức quyền",
        [["Vai trò","dt-left"],["Quyền","dt-left"]],rows));
  if(!isDirector()){
    h+='<div class="row-actions tree-actions">'
      +actBtn(["Mở phân quyền","settings-jump","phan-quyen",
        "primary","key"],true)
      +actBtn(["Bảo mật","settings-jump","bao-mat",
        "tinted","shield"],true)
      +'<button type="button" class="btn gray sm" '
      +'data-go="nhan-su"><span class="btn-label">'
      +'Nhân sự</span></button></div>';
  }
  return h;
};
