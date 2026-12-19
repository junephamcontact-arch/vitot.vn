"use strict";
(function(){
  DEPTS.ketoan.name="Kế toán nội bộ";
  DEPTS.ketoan.role="Kế toán nội bộ";
  if(typeof WS_DEPT_LBL!=="undefined"){
    WS_DEPT_LBL.ketoan="Kế toán nội bộ";
    WS_DEPT_LBL["ketoan-th"]="Kế toán tổng hợp";
  }
  if(typeof KT_DEPT_LBL!=="undefined"){
    KT_DEPT_LBL.ketoan="Kế toán nội bộ";
    KT_DEPT_LBL["ketoan-th"]="Kế toán tổng hợp";
  }
  /* Nhân bản màn hình và tiêu đề của Kế toán nội bộ sang
     Kế toán tổng hợp để phần Chung và các màn đối soát dùng
     chung một logic, không sao chép chức năng thành bản rời */
  Object.keys(S).forEach(function(k){
    if(k.indexOf("ketoan:")===0)
      S["ketoan-th:"+k.slice(7)]=S[k];
  });
  Object.keys(TITLES).forEach(function(k){
    if(k.indexOf("ketoan:")===0)
      TITLES["ketoan-th:"+k.slice(7)]=TITLES[k];
  });
  if(typeof DYNAMIC!=="undefined") Object.keys(DYNAMIC).forEach(function(k){
    if(k.indexOf("ketoan:")===0)
      DYNAMIC["ketoan-th:"+k.slice(7)]=DYNAMIC[k];
  });
  var chung=(DEPTS.ketoan.groups||[]).filter(function(g){
    return g[0]==="Chung"; })[0];
  DEPTS["ketoan-th"]={
    name:"Kế toán tổng hợp",user:DEPTS.ketoan.user,
    role:"Kế toán tổng hợp",initial:DEPTS.ketoan.initial,
    home:"tong-quan-tong-hop",bell:"thong-bao",acct:"tai-khoan",
    tabs:[["tong-quan-tong-hop","Tổng quan","chart"],
      ["doi-soat-thu-ngan","Thu ngân","receipt"],
      ["tra-phi-ship-nha","Phí ship","truck"],
      ["thong-bao","Thông báo","bell"],
      ["chuc-nang","Chức năng","list"]],
    groups:[
      ["Kế toán tổng hợp",[
        ["tong-quan-tong-hop","Tổng quan","chart"],
        ["tong-quan-kiem-soat","Tổng quan kiểm soát","shield"],
        ["doi-soat-thu-ngan","Đối soát thu ngân","receipt"],
        ["tra-phi-ship-nha","Phí ship nhà","truck"],
        ["doi-soat-tien-hang-ngay","Đối soát tiền ngày","money"],
        ["kiem-soat-nhap-xuat-kho","Kiểm soát kho","box"]],"chart"],
      chung?JSON.parse(JSON.stringify(chung))
        :["Chung",[["thong-bao","Thông báo","bell"],
          ["quy-trinh-quy-dinh","Quy trình & Quy định","file"],
          ["tai-khoan","Tài khoản","user"]],"file"]
    ]};
  def("ketoan-th:tong-quan-tong-hop",
    {sub:"",src:"demo",custom:"deptHomeStd"});
  TITLES["ketoan-th:tong-quan-tong-hop"]="Tổng quan";
  TITLES["ketoan-th:chuc-nang"]="Tất cả chức năng";
  if(state.deptNotifs&&state.deptNotifs.ketoan)
    state.deptNotifs["ketoan-th"]=JSON.parse(
      JSON.stringify(state.deptNotifs.ketoan));
  if(typeof RULES!=="undefined"&&RULES.ketoan)
    RULES["ketoan-th"]=RULES.ketoan;
  if(typeof DEPT_HOME!=="undefined"){
    DEPT_HOME["ketoan-th"]={
      metrics:function(){
        var profit=(state.salePeople||[]).reduce(function(t,p){
          return t+((p.month&&p.month.profit)||0); },0);
        return [
          ["money","Doanh thu bán hàng",fmtMoney(44080000)],
          ["chart","Lợi nhuận Sale",fmtMoney(profit)],
          ["receipt","COD còn thiếu",fmtMoney(2960000),"warn"],
          ["truck","Phí ship nhà cần trả",fmtMoney(2160000)],
          ["money","Tiền hằng ngày","Chưa chốt","warn"],
          ["box","Chênh lệch kho","1 <small>mặt hàng</small>","warn"]
        ];},
      viec:[["Đối soát thu ngân","COD thiếu "+fmtMoney(2960000),
          "doi-soat-thu-ngan"],
        ["Trả phí ship nhà",fmtMoney(2160000),
          "tra-phi-ship-nha"],
        ["Đối soát tiền hằng ngày","Chốt cuối ngày",
          "doi-soat-tien-hang-ngay"],
        ["Kiểm soát nhập xuất kho","Lệch tồn cần giải trình",
          "kiem-soat-nhap-xuat-kho"]],
      nhan:[["COD · Tiền mặt · Chuyển khoản","Từ Thu ngân",
          "doi-soat-thu-ngan"],
        ["Phiếu nhập xuất kho","Từ Kho",
          "kiem-soat-nhap-xuat-kho"]],
      gui:[["Báo cáo Giám đốc","Doanh thu · Lợi nhuận · Tiền",
          "doi-soat-tien-hang-ngay"],
        ["Phí ship nhà","Trả ngày hôm sau, không trừ COD",
          "tra-phi-ship-nha"],
        ["Số tổng hợp cuối tháng","Lợi nhuận Sale",
          "doi-soat-tien-hang-ngay"]],
      ngoai:[["COD thiếu","Hạn nộp đủ trước 22:00",
          "doi-soat-thu-ngan"],
        ["Kho lệch sổ","Cua thịt Y8 −0,5 kg",
          "kiem-soat-nhap-xuat-kho"]],
      bao:[["Tổng quan kiểm soát","tong-quan-kiem-soat"],
        ["Đối soát thu ngân","doi-soat-thu-ngan"],
        ["Phí ship nhà","tra-phi-ship-nha"],
        ["Đối soát tiền hằng ngày","doi-soat-tien-hang-ngay"],
        ["Kiểm soát nhập xuất kho","kiem-soat-nhap-xuat-kho"]]
    };
  }
  if(typeof workQueue==="function"){
    var uiOrigWorkQueue=workQueue;
    workQueue=function(dept){
      if(dept!=="ketoan-th") return uiOrigWorkQueue(dept);
      return [
        [1,"Đối soát thu ngân: COD còn thiếu",fmtMoney(2960000),
          "Đối soát","doi-soat-thu-ngan"],
        [2,"Trả phí ship nhà, ngày hôm sau",fmtMoney(2160000),
          "Trả phí","tra-phi-ship-nha"],
        [2,"Đối soát tiền hằng ngày chưa chốt","Chưa chốt",
          "Chốt tiền","doi-soat-tien-hang-ngay"],
        [2,"Kiểm soát nhập xuất kho: lệch tồn","1 mặt hàng",
          "Kiểm soát kho","kiem-soat-nhap-xuat-kho"],
        [3,"Tổng hợp lợi nhuận Sale cuối tháng","",
          "Xem tổng hợp","doi-soat-tien-hang-ngay"]
      ];
    };
  }
})();


/* ============================================================
   MOBILE UX & SCROLL BEHAVIOR — lớp hành vi cuối (chỉ demo)
   Visual viewport/bàn phím, khóa cuộn nền cho Modal/Drawer/
   Bottom Sheet, trả focus đúng nút mở, nút quay lại đóng
   overlay trước rồi mới về màn trước. Không đổi nghiệp vụ.
   ============================================================ */
