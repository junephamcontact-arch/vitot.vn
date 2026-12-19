"use strict";
TITLES["kho:nhac-viec"]="Nhắc việc của tôi";

/* ================= Biểu mẫu Sale / Kho ================= */
FORMS["kpiplan"]={t:"Sửa kế hoạch KPI tháng",sub:"Mục tiêu đội chia theo tỉ lệ mục tiêu từng Sale",
  fields:[["rev","Mục tiêu đội (đ)","number","700000000","",1],["orders","Mục tiêu số đơn chốt đội","number","2800","",1],
          ["tier","Bậc tăng so tháng trước (%)","number","10","",1]],
  done:function(v){return "Đã cập nhật kế hoạch KPI: "+fmtMoney(Number(v.rev))+", "+v.orders+" đơn";}};
