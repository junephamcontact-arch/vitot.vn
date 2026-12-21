"use strict";
(function(){
  /* ----- 1. Nhãn nguồn dữ liệu 5 trạng thái ----- */
  var VT_SRC={
    real:["src-real","Dữ liệu thật · snapshot 15/12 20:34"],
    demo:["src-demo","Dữ liệu demo"],
    sync:["src-sync","Chờ đồng bộ"],
    pending:["src-sync","Chờ đồng bộ"],
    error:["src-error","Lỗi đồng bộ"],
    empty:["src-empty","Chưa có dữ liệu"]
  };
  srcTag=function(src){
    var m=VT_SRC[src]||VT_SRC.demo;
    return '<span class="src-tag '+m[0]+'" title="Nguồn dữ liệu của màn này">'
      +esc(m[1])+'</span>';
  };

  /* ----- 8. Nhãn phân biệt theo phòng ban (chỉ đổi nhãn) ----- */
  function renameItem(dept,screen,label){
    var d=DEPTS[dept]; if(!d) return;
    (d.groups||[]).forEach(function(g){
      g[1].forEach(function(it){ if(it[0]===screen) it[1]=label; });
    });
    (d.tabs||[]).forEach(function(t){
      if(t[0]===screen) t[1]=label;
    });
    TITLES[dept+":"+screen]=label;
  }
  renameItem("admin","tong-quan-he-thong","Tổng quan hệ thống");
  TITLES["giamdoc:tong-quan-he-thong"]="Tổng quan hệ thống";
  renameItem("quantri","tong-quan-he-thong","Tổng quan hệ thống");
  renameItem("sale","phieu-can","Tạo phiếu cân");
  renameItem("shopee","ban-giao-kho-san","Đóng hàng & bàn giao");
  renameItem("hcns","cham-cong","Giám sát chấm công");
  /* Tiêu đề trang chủ không lặp tên bộ phận (đã có breadcrumb) */
  TITLES["sale:trang-chu"]="Tổng quan";
  TITLES["kho:trang-chu"]="Tổng quan";
  /* Nhóm Tổng quan và mục con không trùng nhãn liên tiếp:
     mục trang chủ ghi Trang chủ, tiêu đề màn giữ Tổng quan */
  function renameMenuOnly(dept,screen,label){
    var d=DEPTS[dept]; if(!d) return;
    (d.groups||[]).forEach(function(g){
      g[1].forEach(function(it){ if(it[0]===screen) it[1]=label; });
    });
    (d.tabs||[]).forEach(function(t){
      if(t[0]===screen) t[1]=label;
    });
  }
  renameMenuOnly("admin","tong-quan","Trang chủ");
  renameMenuOnly("sale","trang-chu","Trang chủ");
  renameMenuOnly("kho","trang-chu","Trang chủ");
  renameMenuOnly("vandon","tong-quan-dvvc","Trang chủ");
  if(S["sale:trang-chu"]&&S["sale:trang-chu"].quick)
    S["sale:trang-chu"].quick.forEach(function(q){
      if(q[0]==="phieu-can") q[1]="Tạo phiếu cân";
    });

  /* ----- 9. Phân vai Kế toán nội bộ / tổng hợp ----- */
  var VT_KT_SHARED=["tong-quan-kiem-soat","doi-soat-thu-ngan",
    "tra-phi-ship-nha","doi-soat-tien-hang-ngay",
    "kiem-soat-nhap-xuat-kho"];
  function vtRoleNote(){
    if(VT_KT_SHARED.indexOf(state.screen)<0) return "";
    if(state.dept==="ketoan-th")
      return '<div class="vt-role-note">'+ic("info")
        +'<span><b>Kế toán tổng hợp:</b> nắm toàn bộ chức năng '
        +'Kế toán nội bộ — đối soát, trả phí ship nhà, chốt tiền '
        +'ngày và kiểm soát kho xử lí ngay tại đây, đồng thời '
        +'tổng hợp và xác nhận kết quả báo cáo.</span></div>';
    if(state.dept==="ketoan")
      return '<div class="vt-role-note">'+ic("info")
        +'<span><b>Kế toán nội bộ:</b> kiểm soát và đối soát số gốc, '
        +'yêu cầu giải trình khi lệch. Kế toán tổng hợp nắm toàn bộ '
        +'chức năng này và tổng hợp kết quả báo cáo.</span></div>';
    return "";
  }

  /* ----- Trang trí sau render: chip nguồn, phân vai, bỏ lặp KPI ----- */
  function vtDecorate(){
    var c=document.getElementById("content");
    if(!c) return;
    if(!c.querySelector(".src-tag")){
      var lookup=(isDirector()?"admin":state.dept)+":"+state.screen;
      var sc=S[lookup];
      var chip=srcTag(sc?sc.src:"demo");
      var actions=c.querySelector(".page-head .row-actions");
      if(actions) actions.insertAdjacentHTML("afterbegin",chip);
      else{
        var scr=c.querySelector(".screen")||c;
        scr.insertAdjacentHTML("afterbegin",
          '<div class="vt-src-row">'+chip+'</div>');
      }
    }
    var note=vtRoleNote();
    if(note&&!c.querySelector(".vt-role-note")){
      var head=c.querySelector(".page-head");
      if(head) head.insertAdjacentHTML("afterend",note);
    }
    /* Dashboard Admin: tổng doanh thu đã có ở thẻ KPI đầu,
       đầu panel Doanh thu 4 luồng không lặp lại con số đó */
    if(isAdminLike()&&state.screen==="tong-quan"){
      var total=c.querySelector(".rev3-home-total");
      if(total) total.remove();
    }
  }
  var vtOrigRender=renderScreen;
  renderScreen=function(opts){
    vtOrigRender(opts);
    if(!window.__vtLastRenderSkipped)vtDecorate();
  };

  /* ----- Báo cáo nghiệm thu (bước 9 của đặc tả) ----- */
  var VT_DEPT_TASK={
    admin:"Dashboard tổng thể, giám sát, phân hệ, cài đặt",
    giamdoc:"Xem tổng thể và phê duyệt, phân quyền riêng với Admin",
    hcns:"Chấm công cá nhân (Chung) · Giám sát chấm công · Lương",
    quantri:"Giám sát vận hành, tách khỏi cấu hình hệ thống",
    ketoan:"4 kiểm soát nội bộ: thu ngân, phí ship nhà, tiền ngày, kho",
    "ketoan-th":"Toàn bộ chức năng Kế toán nội bộ + tổng hợp, báo cáo",
    mkt:"Chiến dịch, nguồn lead, chi phí, bàn giao Sale",
    sale:"Tạo phiếu cân, báo cáo ngày, KPI của tôi",
    shopee:"Đơn sàn, đóng hàng & bàn giao, đối tác sàn, đối soát tiền",
    kho:"Nhập, xuất, kiểm kho, chế biến, tồn, phiếu chờ cân",
    vandon:"Điều phối đơn và giám sát Ship",
    ship:"Đơn của tôi, Ảnh bill, Ví tiền",
    thungan:"Tiền thực thu, COD ship nộp, phí tại quầy, chốt ca"
  };
  var VT_DEPT_ORDER=["admin","giamdoc","hcns","quantri","ketoan",
    "ketoan-th","mkt","sale","shopee","kho","vandon","ship","thungan"];
  function vtDeptRows(){
    return VT_DEPT_ORDER.map(function(dk){
      var d=DEPTS[dk]; if(!d) return "";
      var menu={};
      d.groups.forEach(function(g){
        g[1].forEach(function(it){ menu[it[0]]=1; });
      });
      var defined=Object.keys(S).filter(function(k){
        return k.indexOf((dk==="giamdoc"?"admin":dk)+":")===0;
      }).length;
      return '<tr><td><b>'+esc(d.name)+'</b></td>'
        +'<td>'+esc(VT_DEPT_TASK[dk]||"")+'</td>'
        +'<td class="vt-c">'+d.groups.length+'</td>'
        +'<td class="vt-c">'+Object.keys(menu).length+'</td>'
        +'<td class="vt-c">'+defined+'</td></tr>';
    }).join("");
  }
  function vtList(items){
    return '<ul class="vt-audit-list">'+items.map(function(x){
      return '<li>'+pill(x[0],x[1])+'<span>'+x[2]+'</span></li>';
    }).join("")+'</ul>';
  }
  CUSTOM.vtAuditReport=function(){
    var fixed=[
      ["P1","red","<b>Nhãn nguồn dữ liệu bị tắt:</b> hàm nhãn trả rỗng nên các màn demo và 6 màn snapshot thật đều không có nhãn, số demo trông như số thật. Đã hiện nhãn đầu mỗi màn: Dữ liệu thật · snapshot 15/12 20:34 / Dữ liệu demo / Chờ đồng bộ / Lỗi đồng bộ / Chưa có dữ liệu."],
      ["P1","red","<b>Màu thương hiệu bị ghi đè:</b> mặc định chế độ tùy chỉnh dùng #1F6B2E và sidebar #123D1D, đè token #176B3A ở mọi lần mở. Đã đưa mặc định về #176B3A; June tự đổi màu trong tùy chỉnh vẫn được."],
      ["P2","amber","<b>Trùng nhãn menu:</b> Admin và Giám đốc có hai mục cùng tên Tổng quan ở hai nhóm. Mục trong Giám sát vận hành đổi thành Tổng quan hệ thống (Quản trị &amp; Tối ưu đồng bộ theo)."],
      ["P2","amber","<b>Chức năng chưa phân loại tự rơi vào nhóm cuối:</b> cơ chế gom menu tự đẩy mục chưa ánh xạ vào Tiện ích chung. Đã bỏ tự đẩy; mục chưa ánh xạ bị giữ ngoài menu và báo cảnh báo để ánh xạ rõ ràng. Kiểm kê hiện tại: 0 mục chưa ánh xạ."],
      ["P2","amber","<b>Tiêu đề bảng IN HOA, chữ 700/800:</b> rule cũ thắng lớp Sentence Case do độ ưu tiên selector. Lớp cuối kẹp tiêu đề bảng về Sentence Case 500 và toàn bộ chữ đậm tối đa 600."],
      ["P2","amber","<b>Thẻ đơn Ship trên PC:</b> huy hiệu thứ tự đè lên mã đơn. Đã chừa khoảng rail trái cho thẻ."],
      ["P3","blue","<b>Dashboard Admin lặp KPI:</b> tổng doanh thu hiện ở thẻ KPI và lặp ở đầu panel Doanh thu 4 luồng. Đã bỏ con số lặp ở đầu panel, giữ 4 luồng và ngày số liệu."],
      ["P3","blue","<b>Nhãn phân biệt theo phòng ban:</b> Sale Phiếu cân thành Tạo phiếu cân (Kho giữ Phiếu chờ cân), Shopee Bàn giao đối tác thành Đóng hàng &amp; bàn giao, HCNS Giám sát tính lương thành Giám sát chấm công, tiêu đề trang chủ Sale/Kho rút thành Tổng quan."],
      ["P1","red","<b>Dashboard Admin lặp KPI và công việc:</b> COD chưa thu lặp ở thẻ KPI, khối Vận đơn · Ship và Cần chú ý; Chưa thu COD lặp hai lần trong cùng khối. Đã giữ mỗi chỉ số một vị trí chính, khối bộ phận chuyển sang số pipeline chưa hiện ở KPI, Cần chú ý chỉ giữ việc kèm đường xử lí."],
      ["P2","amber","<b>Sidebar trùng nhãn liên tiếp:</b> nhóm Tổng quan chứa mục con cũng tên Tổng quan ở Admin, Sale, Kho, Vận đơn. Mục trang chủ đổi nhãn Trang chủ, tiêu đề màn và đường dẫn giữ nguyên."],
      ["P3","blue","<b>Kế toán tổng hợp nắm toàn bộ Kế toán nội bộ (June chốt 19/12/2026):</b> đủ Tổng quan kiểm soát, Đối soát thu ngân, Phí ship nhà, Đối soát tiền ngày và Kiểm soát kho trong menu, tab, việc cần làm và biểu đồ, xử lí ngay trên cùng các màn; dòng phân vai đầu màn ghi rõ phạm vi này."]
    ];
    var checked=[
      ["Đạt","green","<b>13 phân hệ, 200 lượt màn menu</b> mở tự động ở PC 1280px và Mobile 430px: không tràn ngang, không lỗi console, mỗi màn có tiêu đề (trừ Giám sát ship ẩn đầu trang theo thiết kế, nay có nhãn nguồn)."],
      ["Đạt","green","<b>3 không gian điều hướng:</b> Admin Workspace 8 nhóm, Shared Workspace là Tiện ích chung cùng vị trí cuối ở mọi bộ phận (Lịch làm việc, Chấm công, Thông báo, Quy trình &amp; Quy định, Đề xuất, Đơn từ), Department Workspace theo quyền từng bộ phận. Một chức năng một vị trí chính, không trùng mục menu trong cùng bộ phận."],
      ["Đạt","green","<b>Design System:</b> Be Vietnam Pro 400/500/600, nền #F3F6F4, card #FFFFFF, chữ #17231B, viền #E3E9E5, xanh #176B3A, icon line một bộ, nút compact 28/24px PC và 32/28px Mobile."],
      ["Đạt","green","<b>Cài đặt 8 nhóm</b> mở trực tiếp tối đa 2 lần nhấn, có tìm kiếm; giám sát tách khỏi cài đặt; PIN nhân viên, PIN cá nhân và Key POS ở đúng vị trí chính, trạng thái Key POS xem tại hồ sơ nhân viên."],
      ["Đạt","green","<b>Thao tác:</b> chi tiết mở ngay dưới dòng, giữ vị trí cuộn và dữ liệu form, một modal duy nhất không chồng modal, toast xếp hàng tối đa 3, không dùng hộp thoại mặc định của trình duyệt."],
      ["Đạt","green","<b>Mobile:</b> drawer điều hướng, tab dưới gọn (Ship ưu tiên Đơn của tôi, Ảnh bill, Ví tiền), form một cột, modal trong màn hình, không tự nhảy đầu trang, không khóa phóng to thủ công."]
    ];
    var code=[
      ["Giữ nguyên","grey","<b>3 khối CSS trong head</b> (nay thêm khối rà soát này là 4) và <b>1 khối script</b> bồi nhiều lớp qua từng đợt sửa. Chưa xóa, chưa hợp nhất trong đợt giao diện này."],
      ["Giữ nguyên","grey","<b>Hàm định nghĩa trùng:</b> khoảng 1.111 định nghĩa hàm, 955 tên duy nhất. Trùng nhiều nhất: cell ×6, m ×6, num ×5, pick ×4; các màn Kho weighLineHTML, stockCardHTML, khoStockScreen, openStockDetail ×3 — bản định nghĩa sau thắng, bản trước còn trong file."],
      ["Giữ nguyên","grey","<b>Hàm bọc lại nhiều lần:</b> renderScreen bọc 4 lớp, handleAct bọc nhiều lớp theo từng đợt (đơn từ, HCNS…), CUSTOM.settings và CUSTOM.workSchedule ghi đè bản trước. Hành vi hiện tại đã kiểm chứng qua 200 lượt màn."],
      ["Giữ nguyên","grey","<b>Định nghĩa bộ phận trùng:</b> Kế toán nội bộ, HCNS, Thu ngân, Quản trị &amp; Tối ưu, Marketing, Shopee được định nghĩa 2 lần; bản sau thắng. Chống đăng kí sự kiện trùng ở đầu script giữ handler không chạy hai lần."],
      ["Đề xuất","amber","<b>Hợp nhất code</b> chỉ làm ở đợt riêng sau khi June duyệt báo cáo này: gỡ bản định nghĩa thua, gộp CSS ghi đè, rồi lái thử lại toàn bộ 200 màn trước và sau để bảo đảm không đổi hành vi."]
    ];
    var unverified=[
      ["Đã chốt","green","<b>Quyền Kế toán tổng hợp:</b> June chốt 19/12/2026 nắm toàn bộ chức năng Kế toán nội bộ; demo đã mở đủ menu, tab và thao tác. Khi dựng app thật, phân quyền theo đúng phạm vi này."],
      ["Chờ June","amber","<b>Tên phân hệ Marketing</b> trên thanh đóng vai vẫn là MKT Ads theo tên đang dùng; menu Admin đã ghi Marketing. Đổi tên hiển thị toàn hệ thống chờ June chốt."],
      ["Chưa kiểm chứng","grey","<b>Thiết bị thật:</b> Safari iPhone và Chrome Android chưa lái thử trong đợt này; mới kiểm tra khung Mobile của demo ở 360–430px và PC 1280px."],
      ["Chưa kiểm chứng","grey","<b>Dữ liệu thật</b> chỉ có snapshot 15/12 20:34 ở 6 màn Admin/Vận đơn; các màn còn lại là dữ liệu demo và nay đã gắn nhãn rõ. Chờ đồng bộ / Lỗi đồng bộ hiện ở màn Kết nối &amp; đồng bộ theo trạng thái cổng."],
      ["Chưa kiểm chứng","grey","<b>Giao diện tối</b> vẫn còn công tắc trên thanh xem trước của demo dù hệ thống đã chốt sáng; giữ để June so sánh, bỏ khi dựng thật nếu June chốt."]
    ];
    function panel(icon,title,body){
      return '<div class="panel"><div class="panel-head">'
        +'<span class="chip green">'+ic(icon)+'</span><h3>'
        +esc(title)+'</h3></div>'+body+'</div>';
    }
    return '<div class="vt-audit">'
      +panel("list","Kiểm kê màn hình theo phân hệ",
        '<div class="vt-audit-scroll" tabindex="0" role="region" '
        +'aria-label="Bảng kiểm kê màn hình theo phân hệ">'
        +'<table class="vt-audit-table"><thead><tr>'
        +'<th>Phân hệ</th>'
        +'<th>Nhiệm vụ chính</th>'
        +'<th class="vt-c">Nhóm menu</th>'
        +'<th class="vt-c">Mục menu</th>'
        +'<th class="vt-c">Màn đã định nghĩa</th>'
        +'</tr></thead><tbody>'+vtDeptRows()+'</tbody></table></div>')
      +panel("alert","Lỗi đã sửa trong đợt rà soát",vtList(fixed))
      +panel("check","Đã kiểm tra và đạt",vtList(checked))
      +panel("settings","Cấu trúc code trùng — chưa hợp nhất",vtList(code))
      +panel("info","Chưa xác minh, chờ June chốt",vtList(unverified))
      +'</div>';
  };
  def("admin:bao-cao-nghiem-thu",{
    sub:"Rà soát toàn ứng dụng 19/12/2026 · chỉ bản demo, không tác động Production",
    src:"demo",custom:"vtAuditReport"});
  TITLES["admin:bao-cao-nghiem-thu"]="Báo cáo nghiệm thu giao diện";
  TITLES["giamdoc:bao-cao-nghiem-thu"]="Báo cáo nghiệm thu giao diện";
  (function(){
    var g=DEPTS.admin.groups.filter(function(x){
      return x[0]==="Giám sát vận hành";
    })[0];
    if(g&&!g[1].some(function(it){
      return it[0]==="bao-cao-nghiem-thu";
    })) g[1].push(["bao-cao-nghiem-thu",
      "Báo cáo nghiệm thu giao diện","check"]);
    if(typeof TREE_SCREEN_GROUP!=="undefined"){
      var gi=DEPTS.admin.groups.indexOf(g);
      if(gi>=0) TREE_SCREEN_GROUP["bao-cao-nghiem-thu"]=gi;
    }
  })();

  if(typeof RULES!=="undefined"&&RULES.admin
      &&!RULES.admin.rules.some(function(r){
        return r.indexOf("nhãn nguồn dữ liệu")>=0; }))
    RULES.admin.rules.push("Mỗi màn hiện nhãn nguồn dữ liệu ở đầu "
      +"trang: Dữ liệu thật kèm thời điểm snapshot, Dữ liệu demo, "
      +"Chờ đồng bộ, Lỗi đồng bộ hoặc Chưa có dữ liệu. Số demo "
      +"không được hiển thị như số thật. Báo cáo nghiệm thu rà "
      +"soát giao diện nằm ở Giám sát vận hành.");

  if(typeof renderNav==="function") renderNav();
  if(typeof renderScreen==="function") renderScreen();
})();


/* ============================================================
   HÌNH THỨC ĐỐI TÁC — KHÔNG LỊCH LÀM VIỆC, KHÔNG CHẤM CÔNG
   (19/12/2026, chỉ demo) June chốt: nhân sự hình thức
   Đối tác thì không có Lịch làm việc và không Chấm công,
   ví dụ Ship. Áp dụng đồng bộ:
   - Ship (5 ship nhà) mặc định hình thức đối tác, hiện rõ
     ở tài khoản Sidebar, hồ sơ Nhân sự và form Thêm/Sửa
     nhân sự (Offline / Online / Parttime / Đối tác).
   - Menu Tiện ích chung của bộ phận Đối tác bỏ
     Lịch làm việc + Chấm công (PC, Drawer Mobile, tab
     dưới, màn Chức năng); các mục còn lại giữ nguyên.
   - Mở thẳng màn lịch/chấm công bằng đường dẫn cũ bị chặn,
     quay về trang chủ của bộ phận kèm thông báo rõ lý do.
   - Đối tác không xuất hiện trong bảng lịch tuần, bảng
     chấm công đội và chấm công HCNS; dòng lương Đối tác
     giữ nguyên theo chuyến/phí, giờ chấm công bằng 0;
     bộ lọc Ship cũng gỡ khỏi Lịch làm việc. Tổng nhân sự
     và hồ sơ Đối tác vẫn giữ ở Nhân sự/Hợp đồng.
   ============================================================ */
