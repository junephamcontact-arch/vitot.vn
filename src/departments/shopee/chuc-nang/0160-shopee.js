"use strict";
["quantri","mkt","shopee"].forEach(function(dk){
  def(dk+":thong-bao",{sub:"Thông báo dành cho "+DEPTS[dk].name,src:"demo",custom:"notifications"});
  def(dk+":quy-trinh-quy-dinh",{sub:"Quy trình làm việc và quy định làm việc của "+DEPTS[dk].name,src:"demo",custom:"rules"});
  def(dk+":tai-khoan",{sub:"Thông tin tài khoản và đổi PIN",src:"demo",custom:"account"});
});

/* ----- Thao tác của 3 bộ phận mới ----- */
function nbAct(kind,arg){
  if(kind==="qt-issue-done"){
    var x=state.qtIssues.filter(function(v){return v.id===arg;})[0];
    if(!x||x.cat==="xong") return;
    x.cat="xong"; x.st="Đã xử lí";
    pushActivity("June","Xử lí xong vấn đề "+x.code,x.title+" · "+x.dept);
    toast("ok","Đã đánh dấu xử lí xong "+x.code+" · "+x.title);
    renderPreservingScroll(); return;
  }
  if(kind==="qt-improve"){
    var c=state.qtImprovements.filter(function(v){return v.id===arg;})[0];
    if(!c||c.prog>=100) return;
    c.prog=Math.min(100,c.prog+10);
    if(c.prog>=100){ c.stage="Đã xong"; c.tone="green"; c.cat="dang-lam"; }
    pushActivity("June","Cập nhật tiến độ cải tiến",c.title+" · "+c.prog+"%");
    toast("ok","Đã cập nhật tiến độ “"+c.title+"” lên "+c.prog+"%");
    renderPreservingScroll(); return;
  }
  if(kind==="mkt-remind"){
    var l=state.mktLeads.filter(function(v){return v.id===arg;})[0];
    if(!l) return;
    if(state.deptNotifs.sale) pushNotif("sale","he-thong",
      "MKT Ads nhắc "+l.sale+" liên hệ lead còn lại",
      "Còn "+(l.lead-l.contacted)+" lead chưa liên hệ trong ca hôm nay");
    pushActivity("MKT Ads trực ca","Nhắc Sale liên hệ lead",
      l.sale+" còn "+(l.lead-l.contacted)+" lead chưa liên hệ");
    toast("ok","Đã nhắc "+l.sale+" liên hệ "+(l.lead-l.contacted)+" lead còn lại");
    renderPreservingScroll(); return;
  }
  if(kind==="sp-return-done"){
    var r=state.spReturns.filter(function(v){return v.id===arg;})[0];
    if(!r||r.cat==="xong") return;
    r.cat="xong"; r.st="Đã xử lí"; r.tone="green";
    pushActivity("Shopee trực ca","Xử lí xong hoàn / hủy "+r.code,
      r.prod+" · "+fmtMoney(r.value));
    toast("ok","Đã đánh dấu xử lí xong đơn hoàn / hủy "+r.code);
    renderPreservingScroll(); return;
  }
}

/* ================= LUỒNG KÍN VẬN HÀNH =================
   Vòng kín MKT Ads → Sale, Shopee → Kho → Vận đơn → Ship →
   Thu ngân → Kế toán → HCNS → Giám đốc khép vòng về ngày mới.
   Admin không nằm trong
   chuỗi, chỉ là quyền quản trị app ngoài chuỗi vận hành.
   Mọi bộ phận mở được trong nhóm Chung và thấy dấu phần liên
   quan bộ phận mình.
   Bấm từng luồng mở chi tiết ngay bên dưới, không mở box hẹp. */
state.lkOpen=state.lkOpen||"don-hang";
var LK_NODES=[
  ["MKT Ads","megaphone","orange","Tạo lead · chi phí quảng cáo"],
  ["Sale","chart","green","Chốt đơn · phiếu cân"],
  ["Shopee","store","orange","Kênh sàn · đơn sàn"],
  ["Kho","box","teal","Đóng hàng · cân · nhập xuất"],
  ["Vận đơn","route","blue","Điều phối ship"],
  ["Ship","truck","orange","Giao hàng · thu COD"],
  ["Thu ngân","wallet","purple","Nhận COD · chốt ca"],
  ["Kế toán","shield","green","Đối soát · trả phí ship"],
  ["HCNS","users","blue","Lịch · chấm công · lương"],
  ["Giám đốc","eye","grey","Giám sát · chốt vòng"]
];
var LK_FLOWS=[
 {id:"mkt-sale",icon:"megaphone",tone:"orange",title:"MKT Ads",
  route:"MKT Ads → Sale → MKT Ads",
  st:["24 lead chưa liên hệ","amber"],depts:["mkt","sale","quantri"],
  steps:["MKT Ads chạy chiến dịch","Lead bàn giao Sale","Sale liên hệ, chốt đơn","Kết quả quay về MKT Ads","Tối ưu ngân sách"],
  hot:2,
  handover:"MKT Ads tạo lead theo chiến dịch và bàn giao ngay cho Sale theo phân công, ghi rõ nguồn lead. Sale liên hệ, chốt đơn và báo lại kết quả từng lead để MKT Ads tính tỉ lệ chốt và chi phí/đơn.",
  docs:"Chiến dịch, kênh quảng cáo, chi phí đã chi, lead bàn giao từng Sale, lead đã liên hệ, đơn chốt và doanh thu từ lead.",
  owner:"MKT Ads chịu trách nhiệm lead và chi phí quảng cáo · Sale chịu trách nhiệm liên hệ và chốt đơn. MKT Ads ngang Sale, không nằm dưới Sale.",
  state:"Lead mới → Sale đã liên hệ → Đơn chốt / chưa chốt. Lead chưa liên hệ trong ca hiện rõ từng Sale.",
  control:"Tỉ lệ chốt, chi phí/đơn và doanh thu trên chi phí quảng cáo tính theo chiến dịch; chiến dịch kém giảm ngân sách hoặc tắt.",
  exception:"Lead kém chất lượng quay về MKT Ads đổi nguồn. Lead Sale chưa liên hệ quay về đúng Sale xử lí trong ca."},
 {id:"shopee",icon:"store",tone:"orange",title:"Shopee",
  route:"Shopee → Kho → Đối tác sàn → Thu ngân/Kế toán",
  st:["6 đơn chờ Kho đóng","amber"],depts:["shopee","kho","thungan","ketoan","vandon"],
  steps:["Đơn sàn về","Kho đóng hàng","Đối tác sàn lấy giao","Đã giao / hoàn hủy","Đối soát tiền sàn"],
  hot:1,
  handover:"Đơn Shopee xuống Kho đóng như đơn thường. Kho đóng xong bàn giao đối tác của sàn lấy giao, không qua ship nhà. Tiền sàn, phí sàn, phí vận chuyển và hoàn hủy đối soát theo đợt với Thu ngân và Kế toán.",
  docs:"Mã đơn sàn, sản phẩm, giá trị đơn, hạn đóng, đợt bàn giao đối tác sàn, đơn hoàn hủy, phí sàn và tiền thực về từng đợt.",
  owner:"Shopee chịu trách nhiệm kênh sàn · Kho đóng hàng · Đối tác sàn giao hàng · Thu ngân/Kế toán đối soát tiền. Vận đơn chỉ theo dõi ngoại lệ.",
  state:"Chờ Kho đóng → Đang đóng → Đối tác đang giao → Đã giao / Hoàn hủy → Đã đối soát tiền sàn.",
  control:"Đơn sàn quá hạn đóng, hoàn hủy chờ kiểm hàng và đợt tiền sàn còn lệch đều hiện để xử lí trước khi chốt.",
  exception:"Hàng hoàn về Kho kiểm lại trước khi nhập tồn. Đơn kẹt hoặc đối tác không lấy hàng báo Vận đơn theo dõi ngoại lệ, không gán ship nhà."},
 {id:"don-hang",icon:"receipt",tone:"green",title:"Đơn hàng",
  route:"Sale → Kho → Vận đơn → Ship → Thu ngân",
  st:["Đang chạy trong ngày","green"],depts:["sale","kho","vandon","ship","thungan"],
  steps:["MỚI","ĐÃ XÁC NHẬN","ĐANG ĐÓNG HÀNG","CHỜ CHUYỂN HÀNG","ĐÃ GỬI HÀNG","ĐÃ NHẬN","ĐÃ THU TIỀN"],
  hot:3,
  handover:"Sale xác nhận đơn là đơn xuống thẳng Kho đóng hàng, không qua Vận đơn. Kho đóng xong chuyển CHỜ CHUYỂN HÀNG, đó là điểm Vận đơn bắt đầu điều phối ship. Ship nhận đơn, giao xong xác nhận kết quả trên app; tiền về đủ mới sang ĐÃ THU TIỀN.",
  docs:"Đơn POS theo 7 trạng thái và đúng 1 bill duy nhất do Kho in, người đóng gói để bill vào gói cho khách. Các bộ phận còn lại thao tác trên POS/app qua trạng thái, không qua bill giấy. Vận đơn không in đơn nữa.",
  owner:"Sale chốt đến ĐÃ XÁC NHẬN · Kho đóng hàng · Vận đơn chỉ điều phối ship ở CHỜ CHUYỂN HÀNG · Ship giao và xác nhận trên app, không xác nhận trên POS web.",
  state:"Trạng thái đơn là nguồn sự thật duy nhất: ai đang giữ việc nhìn trạng thái là biết, không hỏi qua lại ngoài hệ thống.",
  control:"Đơn tồn ở một trạng thái quá lâu, đơn ĐÃ NHẬN chưa ĐÃ THU TIỀN và đơn chưa gán ship ở CHỜ CHUYỂN HÀNG đều hiện để Vận đơn xử lí trong ngày, Giám đốc giám sát phần tồn cuối ngày.",
  exception:"Sai hàng, thiếu hàng quay về Kho đóng lại và Sale báo khách. Ship giao không được quay về Vận đơn điều phối lại. Khách hủy, hoàn tiền ghi rõ lý do, tiền hoàn đối soát ở Thu ngân/Kế toán."},
 {id:"can-hang",icon:"scale",tone:"teal",title:"Cân hàng Sale – Kho",
  route:"Sale → Kho → Sale xác nhận lấy",
  st:["Phiếu chờ cân hiện đầu danh sách","amber"],depts:["sale","kho"],
  steps:["Sale tạo phiếu nhiều sản phẩm","Kho nhận cân","Kho cân + chụp ảnh","Sale xác nhận từng dòng + mã POS","Trừ kho đúng một lần"],
  hot:2,
  handover:"Sale tạo phiếu cân nhiều sản phẩm kèm ghi chú từng dòng. Kho nhận việc, cân thực tế và chụp ảnh cân. Sale chủ phiếu xác nhận lấy từng dòng kèm mã đơn POS của dòng đó.",
  docs:"Phiếu cân từng dòng: sản phẩm, mã mẫu, ghi chú cho Kho, số kg cân thực tế, ảnh cân và mã đơn POS khi Sale xác nhận lấy.",
  owner:"Sale chịu trách nhiệm phiếu và mã POS từng dòng · Kho chịu trách nhiệm số kg và ảnh cân.",
  state:"Chờ cân → Kho đang cân → Đã cân xong → Sale đã lấy. Loa Kho nhắc phiếu chờ, Sale nghe báo khi Kho nhận cân và cân xong.",
  control:"Xác nhận dòng nào trừ kho dòng đó ngay, gắn mã đơn và mã phiếu để đối soát không trừ hai lần. Số kg đọc từ ảnh cân chỉ điền sẵn, Kho kiểm tra lại, không chốt mù.",
  exception:"Hết hàng quay về Sale báo khách, đổi sản phẩm hoặc hủy dòng. Cân lệch, ảnh mờ quay về Kho cân lại trước khi Sale xác nhận lấy."},
 {id:"nhap-xuat-kho",icon:"box",tone:"blue",title:"Nhập xuất kho",
  route:"Kho → Kế toán kiểm soát → Kho giải trình",
  st:["1 mặt hàng lệch chờ giải trình","amber"],depts:["kho","ketoan"],
  steps:["Phiếu nhập nhiều dòng","Phiếu xuất / sang chế biến","Kiểm kho","Đối soát chốt phiên mới trừ kho","Kế toán kiểm soát chênh lệch"],
  hot:4,
  handover:"Kho nhập hàng theo phiếu nhiều dòng, xuất theo nhu cầu và sang chế biến. Cuối phiên Kho đối soát, chính Kho chốt phiên thì hệ thống mới tạo phiếu xuất trừ kho. Kế toán kiểm soát nhập xuất và chênh lệch tồn từng mặt hàng.",
  docs:"Phiếu nhập ghi ĐVT tùy chỉnh (Khối lượng, Hộp, Con, Gói, Khay, Set 10 con, Chai, Bao hoặc gõ thêm mới), hàng tươi sống cân kg thực tế nhiều lần cân trừ bì, ảnh nhập hàng chụp trực tiếp hoặc tải lên. Phiếu xuất, phiếu chế biến, phiếu kiểm kho và ảnh khi bất thường hoặc hàng hủy.",
  owner:"Kho ghi phiếu và chốt phiên đối soát · Kế toán kiểm soát nhập xuất, tồn sổ so tồn thực tế và xác nhận chốt chênh lệch.",
  state:"Trong lúc quét/kiểm không trừ kho; chỉ khi Kho chốt phiên mới trừ. Sản phẩm cần có trên POS trước, Kho không tự tạo sản phẩm.",
  control:"Tồn thực tế lệch tồn sổ hiện rõ từng mặt hàng, ví dụ Cua thịt Y8 sổ 42 kg thực tế 41,5 kg. Dòng không khớp sản phẩm kho vào hàng chờ Admin xử lí ngoài chuỗi (quyền quản trị app), không trừ kho.",
  exception:"Lệch tồn quay về Kho giải trình kèm phiếu kiểm. Hàng hủy chế biến kèm ảnh và lý do, phần dư còn dùng được ghi riêng, không gộp vào hao hụt."},
 {id:"cod",icon:"wallet",tone:"purple",title:"COD Ship – Thu ngân – Kế toán",
  route:"Ship → Thu ngân → Kế toán",
  st:["Còn thiếu 2.960.000đ · hạn 22:00","amber"],depts:["ship","thungan","ketoan"],
  steps:["Ship giao, thu COD","Ship nộp 100% trước 22:00","Thu ngân đối soát cuối ngày","Kế toán đối soát thu ngân","Kế toán đối soát tiền hằng ngày"],
  hot:1,
  handover:"Ship thu COD theo bill khách khi giao, nộp đủ 100% vào tài khoản công ty trước 22:00 cùng ngày. Thu ngân đối soát COD, tiền mặt, chuyển khoản và phí trả tại quầy khi chốt ca. Kế toán đối soát lại thu ngân và tiền hằng ngày.",
  docs:"COD theo từng đơn/bill, ảnh bill trên app, sao kê tài khoản công ty, phiếu thu tiền mặt và bảng đối soát cuối ngày của Thu ngân.",
  owner:"Ship nộp đủ COD của mình · Thu ngân đối soát đủ và chốt ca · Kế toán đối soát độc lập, ghi rõ phần còn lệch.",
  state:"Đơn ĐÃ NHẬN chưa nộp COD vẫn treo ở ship đó; nộp đủ mới khép sang ĐÃ THU TIỀN. Phí ship trả riêng, không trừ vào COD.",
  control:"Còn thiếu hiện đích danh ship và số tiền, hôm nay Nguyễn Bá Dần thiếu 1.460.000đ và Nguyễn Xuân Hoàng thiếu 1.500.000đ, hạn bổ sung trước 22:00.",
  exception:"Thiếu COD quay về đúng ship bổ sung, Thu ngân theo dõi đến khi đủ. Lệch tiền mặt/chuyển khoản quay về Thu ngân kiểm đếm và đối chiếu sao kê lại, không tự sửa số."},
 {id:"phi-ship",icon:"truck",tone:"orange",title:"Phí ship nhà",
  route:"Sale báo phí khách → Vận đơn book → Kế toán trả ship nhà",
  st:["Cần trả 2.160.000đ ngày 16/12","amber"],depts:["sale","vandon","ship","ketoan","thungan"],
  steps:["Phí khách trả (shipping_fee)","Phí book thực tế (partner_fee)","Chênh lệch hiện rõ từng đơn vị","Kế toán trả ship nhà ngày hôm sau"],
  hot:3,
  handover:"Sale báo phí ship cho khách khi chốt đơn. Vận đơn book ship/đối tác và ghi chi phí thật. Kế toán trả phí cho từng ship nhà vào ngày hôm sau theo đơn đã giao, xác nhận từng ship.",
  docs:"Hai khoản tách riêng trên từng đơn: shipping_fee là phí Sale báo khách, partner_fee là chi phí book thực tế. Thu ngân chỉ sửa partner_fee, không sửa shipping_fee.",
  owner:"Sale chịu trách nhiệm phí báo khách · Vận đơn chịu trách nhiệm chi phí book · Kế toán trả phí ship nhà và theo dõi chênh lệch.",
  state:"Phí ship nhà hôm nay 54 đơn, 2.160.000đ, chờ trả ngày 16/12. Phí book đối tác trả tại quầy ngay sau giao, không lẫn với phí ship nhà.",
  control:"Chênh lệch khách cần trả trừ chi phí book thực tế hiện theo từng đơn vị và từng đơn, chênh lớn cần có lý do như xa hơn dự kiến hay phụ phí giờ cao điểm.",
  exception:"Chênh lệch phí quay về Vận đơn giải trình đơn book lại giá cao. Ship nhà chưa được trả quay về Kế toán xác nhận trả, không trừ vào COD của ship."},
 {id:"cham-cong",icon:"clock",tone:"blue",title:"Chấm công và lịch HCNS",
  route:"Nhân viên đăng kí lịch → Chấm Vào/Ra → HCNS giám sát",
  st:["Mọi bộ phận cùng một lịch","green"],depts:["mkt","sale","shopee","kho","vandon","ship","ketoan","hcns","thungan","quantri"],
  steps:["Đăng kí lịch từng ngày","Chấm Vào ca","Làm việc theo ca","Chấm Ra ca","HCNS giám sát, chốt giờ"],
  hot:4,
  handover:"Mọi bộ phận MKT Ads, Sale, Shopee, Kho, Vận đơn, Ship, Kế toán, Thu ngân, Quản trị & Tối ưu đăng kí lịch từng ngày Offline, Online, Parttime hoặc Nghỉ. Đến ca chấm Vào, hết ca chấm Ra ngay trên app.",
  docs:"Lịch tuần từng người, giờ Vào/Ra, hình thức làm việc và cờ chấm công. Offline chấm công bằng wifi công ty, GPS ghi tọa độ và khoảng cách; Online ghi GPS khi chấm và đối chiếu hoạt động.",
  owner:"Nhân viên tự đăng kí và chấm đúng giờ · HCNS giám sát, sửa hình thức hoặc xóa lượt chấm sai có xác nhận và nhật ký.",
  state:"Giờ làm = Ra ca − Vào ca, nghỉ trưa tính trọn, một cặp Vào/Ra mỗi ngày. Thiếu một lần nhấn là 0 giờ, không tính công.",
  control:"Chưa vào ca, đang làm, đã hoàn thành, nghỉ và cờ vị trí/wifi hiện trên một màn giám sát duy nhất theo ngày xem.",
  exception:"Thiếu chấm, chấm sai hoặc có cờ quay về nhân viên giải trình và HCNS xử lí. Không sửa, xóa dữ liệu chấm công của ngày đã chốt theo quy định."},
 {id:"loi-phat",icon:"alert",tone:"red",title:"Lỗi và phạt",
  route:"Bộ phận ghi lỗi → Duyệt → Phạt → HCNS/Kế toán trừ lương thưởng",
  st:["Thông báo chỉ nhắn tin bộ phận + phạt","amber"],depts:["mkt","sale","shopee","kho","vandon","ship","ketoan","hcns","thungan","quantri"],
  steps:["Ghi nhận mã lỗi theo bộ phận","Duyệt lỗi","Ra mức phạt","Thông báo bộ phận + phạt","Trừ lương thưởng"],
  hot:2,
  handover:"Lỗi phát sinh ở bộ phận nào ghi theo mã lỗi của bộ phận đó: Sale L01–L19, Kho K01–K10, Vận đơn VD01–VD08, Ship SH01–SH10. Duyệt xong ra mức phạt và thông báo tới đúng người.",
  docs:"Mã lỗi, tên tài khoản người mắc lỗi, việc cụ thể, người ghi, người duyệt, mức phạt và trạng thái đã nộp hay còn phạt chưa nộp.",
  owner:"Bộ phận ghi lỗi chịu trách nhiệm nội dung · HCNS duyệt · HCNS và Kế toán trừ vào lương thưởng theo kỳ.",
  state:"Thông báo trong app chỉ nhắn tin bộ phận và phạt; đăng nhập và thao tác thường nằm ở Theo dõi thao tác, không làm nhiễu thông báo.",
  control:"Còn phạt chưa nộp hiện rõ từng người trên bảng lương và màn lỗi của chính nhân viên, không trừ âm thầm.",
  exception:"Khiếu nại quay về đúng bộ phận đã ghi lỗi để xem lại, duyệt sửa hoặc giữ nguyên kèm lý do. Gian lận, thất thoát xử lí theo quy chế, bồi thường theo quy định."}
];
var LK_HANDOVER=[
 ["MKT Ads → Sale","Lead theo chiến dịch · nguồn lead rõ từng Sale","MKT Ads bàn giao lead, Sale liên hệ và chốt","Lead chưa liên hệ hiện rõ từng Sale"],
 ["Sale → MKT Ads","Kết quả từng lead: đã liên hệ, đơn chốt, doanh thu","Sale báo lại, MKT Ads tính tỉ lệ chốt và chi phí/đơn","Chiến dịch kém giảm ngân sách hoặc tắt"],
 ["Shopee → Kho","Đơn sàn · hạn đóng từng đơn","Shopee xuống đơn, Kho đóng hàng","Đơn quá hạn đóng hiện ở Cần chú ý"],
 ["Kho → Đối tác sàn","Đợt đóng hàng đơn sàn đã xong","Kho bàn giao, đối tác sàn lấy giao","Vận đơn chỉ theo dõi ngoại lệ"],
 ["Shopee → Thu ngân/Kế toán","Doanh thu sàn, phí sàn, phí vận chuyển, hoàn hủy","Thu ngân/Kế toán đối soát tiền từng đợt","Còn lệch ghi rõ khoản, chưa chốt"],
 ["Sale → Kho","Đơn ĐÃ XÁC NHẬN · phiếu cân nhiều sản phẩm","Sale chốt đơn, Kho đóng hàng và cân","Trạng thái đơn, số kg và ảnh cân từng dòng"],
 ["Kho → Vận đơn","Đơn CHỜ CHUYỂN HÀNG · 1 bill duy nhất trong gói","Kho đóng xong, Vận đơn điều phối ship","Bill khớp đơn, Vận đơn không in lại đơn"],
 ["Vận đơn → Ship","Đơn được gán/giữ · địa chỉ, COD, phí khách cần trả","Vận đơn điều phối, Ship nhận và giao","Ship xác nhận trên app, không xác nhận POS web"],
 ["Ship → Thu ngân","COD theo bill · ảnh bill · kết quả giao","Ship nộp 100% COD trước 22:00","Thiếu COD ghi đích danh ship và số tiền"],
 ["Thu ngân → Kế toán","Đối soát cuối ngày: COD, tiền mặt, chuyển khoản, phí trả quầy","Thu ngân chốt ca, Kế toán đối soát lại","Chênh lệch rõ từng hạng mục, không tự sửa số"],
 ["Kế toán → Ship nhà","Bảng trả phí ship từng ship, trả ngày hôm sau","Kế toán xác nhận đã trả từng ship","Phí ship tách COD, shipping_fee tách partner_fee"],
 ["Kho → Kế toán","Phiếu nhập, xuất, chế biến, kiểm kho và tồn","Kho ghi phiếu, Kế toán kiểm soát nhập xuất","Lệch tồn quay về Kho giải trình trước khi chốt"],
 ["Nhân viên → HCNS","Đăng kí lịch · chấm Vào/Ra · hình thức làm việc","Nhân viên chấm đúng, HCNS giám sát","Giờ làm = Ra − Vào, thiếu một lần nhấn là 0 giờ"],
 ["Bộ phận → HCNS/Kế toán","Mã lỗi theo bộ phận · mức phạt đã duyệt","Bộ phận ghi lỗi, HCNS/Kế toán trừ lương thưởng","Còn phạt chưa nộp hiện rõ, khiếu nại quay về bộ phận ghi"],
 ["Quản trị & Tối ưu → Giám đốc","Điểm nghẽn, vấn đề hệ thống, cải tiến đang làm","Quản trị & Tối ưu báo cáo, Giám đốc duyệt việc lớn","Vấn đề mức cao rõ hạn chốt"],
 ["HCNS → Giám đốc","Lịch, chấm công, KPI, lỗi và việc chưa khép trong ngày","HCNS tổng hợp, Giám đốc giám sát và chốt vòng","Việc chưa khép rõ bộ phận chịu trách nhiệm"],
 ["Giám đốc → Các bộ phận","Lịch ngày mới, KPI, lỗi, chương trình Sale","Giám đốc chốt vòng, việc quay về đúng bộ phận cho ngày mới","Việc chưa khép hiện ở Cần chú ý của đúng bộ phận"]
];
var LK_EXCEPTIONS=[
 ["Lead kém, Sale chưa liên hệ lead","MKT Ads và Sale","Lead kém quay về MKT Ads đổi nguồn, lead chưa liên hệ Sale xử lí trong ca"],
 ["Đơn sàn hoàn / hủy, tiền sàn lệch","Shopee, Kho và Kế toán","Kho kiểm hàng hoàn, Thu ngân/Kế toán đối soát phí và tiền hoàn từng đợt"],
 ["Hết hàng, cân lệch, ảnh cân mờ","Sale và Kho","Sale báo khách hoặc đổi dòng, Kho cân lại trước khi xác nhận lấy"],
 ["Sai hàng, thiếu hàng trong gói","Kho và Sale","Kho đóng lại, Sale báo khách, bill trong gói cập nhật theo đơn"],
 ["Ship giao không được, khách hẹn lại","Vận đơn","Điều phối lại ship hoặc lịch giao, đơn giữ đúng trạng thái"],
 ["Thiếu COD cuối ngày","Ship và Thu ngân","Ship bổ sung đủ trước 22:00, Thu ngân theo dõi, Kế toán ghi phần còn lệch"],
 ["Phí ship chênh lệch lớn","Vận đơn và Kế toán","Giải trình từng đơn book lại giá cao, không sửa phí đã báo khách"],
 ["Tồn kho lệch sổ","Kho","Kho giải trình kèm phiếu kiểm, Kế toán xác nhận chốt chênh lệch"],
 ["Thiếu chấm công, có cờ vị trí/wifi","Nhân viên và HCNS","Nhân viên giải trình, HCNS xử lí và ghi nhật ký sửa"],
 ["Khiếu nại lỗi, phạt","Bộ phận đã ghi lỗi","Xem lại, duyệt sửa hoặc giữ nguyên kèm lý do, HCNS cập nhật lương thưởng"]
];
CUSTOM.lkHome=function(){
  var dept=state.dept;
  var h='<div class="panel"><div class="panel-head"><span class="chip green">'+ic("route")
    +'</span><h3>Vòng kín vận hành</h3>'+pill("10 mắt xích khép vòng","green")+'</div>'
    +'<div class="lk-loop">'
    +LK_NODES.map(function(n,i){
      return (i?'<span class="lk-arrow">'+ic("chev")+'</span>':"")
        +'<div class="lk-node"><span class="chip '+n[2]+'">'+ic(n[1])+'</span><b>'+esc(n[0])
        +'</b><span>'+esc(n[3])+'</span></div>';
    }).join("")
    +'</div><div class="lk-return">'+ic("refresh")
    +'<span>HCNS/Giám đốc chốt ngày: lịch, KPI, lỗi và việc chưa khép quay về MKT Ads, Sale, Shopee cùng các bộ phận cho ngày mới. '
    +'Việc nào chưa xong vẫn nằm ở đúng bộ phận chịu trách nhiệm, không rơi ra ngoài vòng. '
    +'Admin không nằm trong chuỗi này, chỉ giữ quyền quản trị app.</span></div>'
    +'<div class="tree-cross"><button type="button" class="btn tinted sm" data-go="cay-van-hanh">'
    +ic("tree","sm")+'<span class="btn-label">Xem sơ đồ cây vận hành</span>'+ic("chev","sm")+'</button></div></div>';
  h+='<div class="panel-head" style="margin:4px 2px 10px"><span class="chip blue">'+ic("list")
    +'</span><h3>Luồng kín</h3>'+pill("Bấm một luồng mở chi tiết ngay dưới luồng đó","grey")+'</div>';
  h+=LK_FLOWS.map(function(f,i){
    var open=state.lkOpen===f.id;
    var mine=!isAdminLike()&&f.depts.indexOf(dept)>=0;
    var body="";
    if(open){
      body='<div class="lk-body"><div class="lk-steps">'
        +f.steps.map(function(stp,si){
          return (si?'<span class="lk-arrow">'+ic("chev")+'</span>':"")
            +'<span class="lk-step'+(si===f.hot?" hot":"")+'">'+esc(stp)+'</span>';
        }).join("")+'</div><div class="lk-info">'
        +[["route","Điểm bàn giao",f.handover,""],
           ["file","Chứng từ",f.docs,""],
           ["users","Chịu trách nhiệm",f.owner,""],
           ["flag","Trạng thái",f.state,""],
           ["shield","Điểm kiểm soát",f.control,""],
           ["refresh","Ngoại lệ quay về đâu",f.exception,"exc"]].map(function(c){
          return '<div class="lk-cell '+c[3]+'"><h4>'+ic(c[0])+esc(c[1])+'</h4><p>'
            +esc(c[2])+'</p></div>';
        }).join("")+'</div></div>';
    }
    return '<div class="panel lk-flow'+(open?" open":"")+'">'
      +'<button type="button" class="lk-flow-head" data-act="lk-toggle" data-arg="'+f.id
      +'" aria-expanded="'+open+'"><span class="lk-no">'+(i+1)+'</span>'
      +'<span class="chip '+f.tone+'">'+ic(f.icon)+'</span>'
      +'<span class="lk-t"><b>'+esc(f.title)
      +(mine?' '+pill("Liên quan bộ phận bạn","green"):"")
      +'</b><span>'+esc(f.route)+'</span></span>'
      +pill(f.st[0],f.st[1])
      +'<span class="lk-chev">'+ic("chev")+'</span></button>'+body+'</div>';
  }).join("");
  var rows=LK_HANDOVER.map(function(r){
    return '<tr data-search="'+esc(r.join(" "))+'">'
      +dtNameCell("Từ → Đến",r[0],"")
      +dtCell("Chứng từ",esc(r[1]),"dt-left dt-wrap")
      +dtCell("Trách nhiệm",esc(r[2]),"dt-left dt-wrap")
      +dtCell("Kiểm soát",esc(r[3]),"dt-left dt-wrap")+'</tr>';
  }).join("");
  h+=dtPanel("route","green","Điểm bàn giao",
    pill(LK_HANDOVER.length+" điểm bàn giao","grey"),
    listSearchHTML("Tìm bộ phận, chứng từ, trách nhiệm…")
    +dtPagedWrap(dtTable("Bảng điểm bàn giao giữa các bộ phận",
      [["Từ → Đến","dt-left"],["Chứng từ","dt-left"],
       ["Trách nhiệm","dt-left"],["Kiểm soát","dt-left"]],rows),
      "Chưa có điểm bàn giao nào"));
  h+='<div class="attention"><h3>'+ic("refresh")+'Ngoại lệ quay về đâu</h3>'
    +'<p class="hint">Ngoại lệ không xử lí ngoài vòng: quay về đúng bộ phận chịu trách nhiệm, xử lí xong mới đi tiếp.</p>'
    +'<div class="rows">'
    +LK_EXCEPTIONS.map(function(e){
      return '<div class="row"><div class="r-main"><b>'+esc(e[0])+'</b><span>'+esc(e[2])
        +'</span></div>'+pill("Về "+e[1],"amber")+'</div>';
    }).join("")+'</div></div>';
  return h;
};


/* ----- Cây vận hành Vitot: Giám đốc vận hành trên cùng, 3 nhánh
   kiểm soát ngang nhau, 7 bộ phận vận hành hằng ngày bên dưới.
   Admin ngoài cây. Chỉ sơ đồ demo chờ kiểm tra, không đổi logic
   bộ phận nào. ----- */
var TREE_CONTROL=[
 {dept:"hcns",icon:"users",tone:"blue",title:"HCNS",role:"Con người",
  duties:["Tuyển dụng","Lịch làm việc","Chấm công","Lương thưởng/phạt","Hợp đồng/hồ sơ","Kỷ luật"],
  ctl:"Kiểm soát người · lịch · chấm công"},
 {dept:"quantri",icon:"settings",tone:"teal",title:"Quản trị & Tối ưu",role:"Quy trình & hệ thống",
  duties:["Quy trình","App","Dữ liệu","Kiểm soát luồng kín","Điểm nghẽn","Cải tiến liên tục"],
  ctl:"Kiểm soát quy trình · dữ liệu · luồng kín"},
 {dept:"ketoan",icon:"shield",tone:"purple",title:"Kế toán",role:"Tiền & kho · độc lập, báo cáo thẳng Giám đốc vận hành, không nằm dưới HCNS",
  duties:["Đối soát thu ngân","Trả phí ship cho ship nhà","Đối soát tiền ngày","Kiểm soát kho"],
  ctl:"Kiểm soát tiền · kho"}
];
var TREE_DAILY=[
 {dept:"mkt",icon:"megaphone",tone:"orange",title:"MKT Ads",duties:["Tạo lead","Chi phí quảng cáo","Tỉ lệ chốt với Sale"]},
 {dept:"sale",icon:"chart",tone:"green",title:"Sale",duties:["Chốt đơn","Phiếu cân","Báo cáo ngày"]},
 {dept:"shopee",icon:"store",tone:"orange",title:"Shopee",duties:["Đơn sàn","Hoàn / hủy","Đối soát tiền sàn"]},
 {dept:"kho",icon:"box",tone:"orange",title:"Kho",duties:["Đóng hàng","Cân","Nhập xuất","Tồn kho"]},
 {dept:"vandon",icon:"route",tone:"blue",title:"Vận đơn",duties:["Điều phối ship ở CHỜ CHUYỂN HÀNG"]},
 {dept:"ship",icon:"truck",tone:"teal",title:"Ship",duties:["Giao hàng","Thu COD","Xác nhận kết quả"]},
 {dept:"thungan",icon:"wallet",tone:"purple",title:"Thu ngân",duties:["Nhận COD","Chốt ca","Đối soát cuối ngày"]}
];
function treeConn(ups,downs){
  var all=ups.concat(downs), lo=Math.min.apply(null,all), hi=Math.max.apply(null,all);
  return '<div class="tree-conn" aria-hidden="true">'
    +'<span class="tc-bar" style="left:'+lo+'%;right:'+(100-hi)+'%"></span>'
    +ups.map(function(x){return '<span class="tc-up" style="left:'+x+'%"></span>';}).join("")
    +downs.map(function(x){return '<span class="tc-down" style="left:'+x+'%"></span>';}).join("")
    +'</div>';
}
function treeNode(n,cls){
  var mine=n.dept&&state.dept===n.dept;
  return '<div class="tree-cell"><div class="tree-node '+(cls||"")+(mine?" mine":"")+'">'
    +'<span class="chip '+n.tone+'">'+ic(n.icon)+'</span><b>'+esc(n.title)+'</b>'
    +(n.role?'<span class="tree-role">'+esc(n.role)+'</span>':"")
    +(mine?'<span class="pill green tree-mine">Bộ phận bạn</span>':"")
    +'<ul class="tree-list">'+n.duties.map(function(d){return '<li>'+esc(d)+'</li>';}).join("")+'</ul>'
    +(n.ctl?'<div class="tree-ctl"><span>'+esc(n.ctl)+'</span></div>':"")
    +'</div></div>';
}
CUSTOM.treeHome=function(){
  var bossMine=state.dept==="giamdoc";
  var h='<div class="panel tree-panel"><div class="panel-head"><span class="chip green">'+ic("tree")
    +'</span><h3>Cây vận hành</h3>'+pill("3 nhánh kiểm soát · 7 bộ phận hằng ngày","green")
    +'<button type="button" class="btn tinted sm" data-go="luong-kin-van-hanh">'+ic("route","sm")
    +'<span class="btn-label">Luồng kín vận hành</span>'+ic("chev","sm")+'</button></div>'
    +'<div class="tree-node tree-boss'+(bossMine?" mine":"")+'"><span class="chip">'+ic("target")+'</span>'
    +'<b>Giám đốc vận hành</b><span class="tree-role">Chốt vòng · giám sát toàn bộ</span>'
    +(bossMine?'<span class="pill green tree-mine">Bộ phận bạn</span>':"")+'</div>'
    +'<p class="tree-tier-lbl" style="margin-top:14px">3 nhánh kiểm soát — ngang nhau, cùng báo cáo Giám đốc vận hành</p>'
    +treeConn([50],[16.666,50,83.333])
    +'<div class="tree-row tree-row-3">'+TREE_CONTROL.map(function(n){return treeNode(n,"");}).join("")+'</div>'
    +'<p class="tree-tier-lbl" style="margin-top:14px">Vận hành hằng ngày</p>'
    +treeConn([16.666,50,83.333],[7.143,21.429,35.714,50,64.286,78.571,92.857])
    +'<div class="tree-row tree-row-7">'+TREE_DAILY.map(function(n){return treeNode(n,"tree-daily");}).join("")+'</div>'
    +'<div class="lk-return tree-flow-note">'+ic("route")
    +'<span>MKT Ads tạo lead cho Sale chốt; Shopee là kênh sàn riêng: đơn sàn → Kho đóng → đối tác sàn giao → Thu ngân/Kế toán đối soát. '
    +'Việc hằng ngày đi MKT Ads → Sale → Kho → Vận đơn → Ship → Thu ngân; '
    +'3 nhánh kiểm soát ở trên theo dõi người, quy trình/dữ liệu và tiền/kho của cả 7 bộ phận.</span></div></div>';
  h+='<div class="panel tree-notes-panel"><div class="panel-head"><span class="chip blue">'+ic("shield")
    +'</span><h3>Báo cáo &amp; kiểm soát</h3>'+pill("Việc chưa khép quay về đúng bộ phận","amber")+'</div>'
    +'<div class="tree-notes">'
    +[["users","HCNS → Giám đốc","Báo cáo con người: lịch làm việc, chấm công, lương thưởng/phạt, hợp đồng/hồ sơ và kỷ luật của mọi bộ phận."],
      ["settings","Quản trị & Tối ưu → Giám đốc vận hành","Báo cáo quy trình và dữ liệu: luồng kín có khép không, điểm nghẽn ở đâu, cải tiến gì tiếp theo."],
      ["shield","Kế toán → Giám đốc","Báo cáo thẳng Giám đốc vận hành, độc lập với HCNS: đối soát thu ngân, trả phí ship nhà, tiền hằng ngày và nhập xuất kho."]]
      .map(function(c){return '<div class="tree-note"><h4>'+ic(c[0])+esc(c[1])+'</h4><p>'+esc(c[2])+'</p></div>';}).join("")
    +'</div><div class="lk-return">'+ic("refresh")
    +'<span>Việc chưa khép không rơi ra ngoài cây: quay về đúng bộ phận chịu trách nhiệm xử lí, '
    +'xong mới đi tiếp; Giám đốc vận hành chốt vòng và giám sát toàn bộ.</span></div></div>';
  h+='<div class="panel tree-admin-note"><span class="chip grey">'+ic("settings")+'</span><div>'
    +'<b>Ngoài cây vận hành — Admin</b>'
    +'<p>Admin là quyền quản trị app (tài khoản, phân quyền), đứng ngoài chuỗi vận hành: không nằm trong cây này và không nối vào chuỗi. '
    +'Chuỗi vận hành khép ở Giám đốc vận hành.</p></div></div>';
  return h;
};

/* ----- Đăng ký màn ----- */
["admin","sale","kho","vandon","ship","ketoan","hcns","thungan","quantri","mkt","shopee"].forEach(function(dk){
  def(dk+":cay-van-hanh",{sub:"Giám đốc vận hành → HCNS · Quản trị & Tối ưu · Kế toán → MKT Ads, Sale, Shopee, Kho, Vận đơn, Ship, Thu ngân · Admin ngoài cây",src:"demo",custom:"treeHome"});
  def(dk+":luong-kin-van-hanh",{sub:"MKT Ads → Sale, Shopee → Kho → Vận đơn → Ship → Thu ngân → Kế toán → HCNS → Giám đốc khép vòng · Admin ngoài chuỗi · bấm từng luồng xem chi tiết bên dưới",src:"demo",custom:"lkHome"});
});
