"use strict";
DEPTS.giamdoc.groups=DEPTS.admin.groups;
DEPTS.giamdoc.tabs=DEPTS.admin.tabs;
/* Nhóm chứa màn CHUNG mới cho Admin/Giám đốc */
TREE_SCREEN_GROUP["cham-cong-ca-nhan"]=6;
TREE_SCREEN_GROUP["cai-dat-ca-nhan"]=6;

/* Cây vận hành: Admin ngang Giám đốc, quyền hệ thống
   cao nhất, không còn ghi Admin ngoài cây */
var deptOrigTreeHome=CUSTOM.treeHome;
CUSTOM.treeHome=function(sc){
  return deptOrigTreeHome(sc)
    .split("Ngoài cây vận hành — Admin")
    .join("Admin · Ngang Giám đốc · Quyền hệ thống cao nhất")
    .split("Admin là quyền quản trị app (tài khoản, phân quyền), đứng ngoài chuỗi vận hành: không nằm trong cây này và không nối vào chuỗi. Chuỗi vận hành khép ở Giám đốc vận hành.")
    .join("Admin ngang Giám đốc và cao hơn Giám đốc về quyền hệ thống: toàn quyền cấu hình, phân quyền, dữ liệu, kết nối, quy trình và nhật ký; giữ luồng kín, xử lí lỗi, chuẩn bị trình phê duyệt. Giám đốc vận hành xem, chốt và phân xử; ở Quản trị hệ thống chỉ xem trạng thái.");
};
var deptOrigLkHome=CUSTOM.lkHome;
if(deptOrigLkHome) CUSTOM.lkHome=function(sc){
  return deptOrigLkHome(sc)
    .split("Admin ngoài chuỗi")
    .join("Admin ngang Giám đốc, quyền hệ thống cao nhất");
};

/* ============================================================
   CHI TIẾT INLINE + MỘT CHỨC NĂNG MỘT CHỖ
   (June chốt 10:45–10:47 18/12/2026)
   1) Mọi bảng/danh sách: bấm hàng/thẻ nào, chi tiết mở rộng
      ngay dưới hàng/thẻ đó; bấm lại đóng tại chỗ, giữ vị trí
      cuộn. Không panel xa bên dưới bảng, không hộp thoại cho
      phần xem chi tiết (biểu mẫu sửa/tạo, xác nhận phá hủy,
      quét mã, PIN/key vẫn là hộp thoại thao tác riêng).
   2) Lịch làm việc và Chấm công chỉ ở CHUNG. HCNS giữ Nhân
      sự, Lương · Thưởng · Phạt và Giám sát tính lương.
      Rà toàn demo: một chức năng một chỗ trong menu.
   PC tùy chỉnh, Mobile tự theo cùng một cấu hình.
   ============================================================ */
/* ----- Gỡ trùng menu: một chức năng một chỗ ----- */
