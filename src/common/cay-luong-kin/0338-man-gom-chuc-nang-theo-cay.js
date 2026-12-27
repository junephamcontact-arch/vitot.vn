"use strict";
DEPTS.admin.groups=[
  ["Dashboard",[
    ["doanh-thu-3-luong-tong","Doanh thu 4 luồng","money"],
    ["doanh-thu-3-luong","Báo cáo doanh thu","chart"],
    ["kiem-soat-ngoai-le","Kiểm soát ngoại lệ","alert"],
    ["phe-duyet","Phê duyệt","check"]],"grid"],
  ["Kinh doanh",[
    ["san-tmdt","Sàn TMĐT","store"],
    ["marketing","Marketing","megaphone"],
    ["kd-sale","Sale","chart"]],"chart"],
  ["Vận hành",[
    ["vh-kho","Kho","box"],
    ["vh-van-don","Vận đơn","route"]],"truck"],
  ["HCNS",[
    ["hcns-nhan-su","Nhân sự","users"],
    ["lich-lam-viec","Lịch làm việc","cal"],
    ["hcns-cham-cong","Chấm công","clock"],
    ["luong-thuong-phat","Lương · Thưởng · Phạt","wallet"]],
    "users"],
  ["Tài chính",[
    ["ke-toan","Kế toán","shield"],
    ["thu-ngan","Thu ngân","wallet"]],"wallet"],
  ["Quản trị hệ thống",[
    ["du-lieu-ket-noi","Dữ liệu hệ thống","globe"],
    ["app-ket-noi","App & kết nối","settings"],
    ["phan-quyen","Phân quyền","key"],
    ["quy-trinh-quy-dinh","Quy trình & Quy định","file"],
    ["theo-doi","Nhật ký thao tác","history"]],"settings"],
  ["Chung",[
    ["lich-lam-viec","Lịch làm việc","cal"],
    ["thong-bao","Thông báo","bell"],
    ["quy-trinh-quy-dinh","Quy trình & Quy định","file"],
    ["de-xuat","Đề xuất","flag"],
    ["cay-luong-kin","Cây vận hành · Luồng kín","tree"]],
    "file"]
];
DEPTS.admin.tabs=[
  ["tong-quan","Trang chủ","grid"],
  ["kiem-soat-ngoai-le","Ngoại lệ","alert"],
  ["phe-duyet","Phê duyệt","check"],
  ["thong-bao","Thông báo","bell"],
  ["chuc-nang","Chức năng","list"]];
DEPTS.giamdoc.groups=DEPTS.admin.groups;
DEPTS.giamdoc.tabs=DEPTS.admin.tabs;
DEPTS.giamdoc.home="tong-quan";
DEPTS.giamdoc.bell="thong-bao";
DEPTS.giamdoc.acct="cai-dat";

/* Màn con thuộc nhóm nào: mở đúng nhóm, sáng đúng mục */
var TREE_SCREEN_GROUP={};
var TREE_SCREEN_HUB={};
DEPTS.admin.groups.forEach(function(g,gi){
  g[1].forEach(function(it){
    if(TREE_SCREEN_GROUP[it[0]]==null)
      TREE_SCREEN_GROUP[it[0]]=gi;
  });
});
Object.keys(TREE_HUBS).forEach(function(hubId){
  var gi=TREE_SCREEN_GROUP[hubId];
  (TREE_HUBS[hubId].items||[]).forEach(function(it){
    if(gi!=null&&TREE_SCREEN_GROUP[it[0]]==null)
      TREE_SCREEN_GROUP[it[0]]=gi;
    if(!TREE_SCREEN_HUB[it[0]])
      TREE_SCREEN_HUB[it[0]]=hubId;
  });
});
[["nhac-viec",0],["cai-dat",5],["cay-van-hanh",6],
 ["luong-kin-van-hanh",6],["tong-quan-he-thong",5],
 ["luong-kin-diem-nghen",5],["van-de-he-thong",5],
 ["cai-tien",5]].forEach(function(x){
  if(TREE_SCREEN_GROUP[x[0]]==null)
    TREE_SCREEN_GROUP[x[0]]=x[1];
});
var treeOrigGo=go;
go=function(screen){
  var map={"bo-phan-sale":"kd-sale","bo-phan-kho":"vh-kho",
    "bo-phan-giao-hang":"vh-van-don",
    "bo-phan-nhan-su":"hcns-nhan-su"};
  if(map[screen]) screen=map[screen];
  if(isAdminLike()&&TREE_SCREEN_GROUP[screen]!=null)
    state.navOpen[state.dept+":"
      +TREE_SCREEN_GROUP[screen]]=true;
  treeOrigGo(screen);
};
var treeOrigRenderNav=renderNav;
renderNav=function(){
  treeOrigRenderNav();
  if(!isAdminLike()) return;
  var hub=TREE_SCREEN_HUB[state.screen];
  if(hub&&hub!==state.screen){
    var el=document.querySelector(
      '#sideNav .nav-item[data-go="'+hub+'"]');
    if(el) el.classList.add("active");
  }
};
/* Huy hiệu theo cây mới */
var treeOrigAdminBadge=adminBadge;
adminBadge=function(screen){
  if(screen==="phe-duyet") return approvalQueue().length;
  if(screen==="kiem-soat-ngoai-le")
    return exceptionOpen().length;
  if(screen==="de-xuat") return proposalWait().length;
  if(screen==="vh-kho")
    return treeOrigAdminBadge("de-xuat-nhap");
  if(screen==="hcns-nhan-su")
    return (state.ktLeave||[]).filter(function(x){
      return x.st==="Chờ duyệt"; }).length;
  return treeOrigAdminBadge(screen);
};
/* Khối bộ phận ở Tổng quan mở đúng mục cây mới */
if(typeof adminDeptBlocks==="function"){
  var treeOrigDeptBlocks=adminDeptBlocks;
  adminDeptBlocks=function(){
    var b=treeOrigDeptBlocks();
    if(b[0]){ b[0].screen="kd-sale"; b[0].title="Sale"; }
    if(b[1]){ b[1].screen="vh-kho"; b[1].title="Kho"; }
    if(b[2]){ b[2].screen="vh-van-don";
      b[2].title="Vận đơn · Ship"; }
    if(b[3]){ b[3].screen="hcns-nhan-su";
      b[3].title="HCNS"; }
    return b;
  };
}
/* Dải chào ở Tổng quan Admin/Giám đốc: phong cách ảnh mẫu
   (lời chào, slogan, cua Cà Mau và tôm hùm Alaska mờ) nhưng giữ nguyên vai trò,
   hai nút Ngoại lệ / Phê duyệt và toàn bộ số liệu phía dưới. */
var treeOrigAdminHome=CUSTOM.adminHome;
CUSTOM.adminHome=function(sc){
  var role=isDirector()
    ?"Giám đốc · Xem · Chốt · Phân xử"
    :"Admin · Toàn quyền hệ thống";
  var user=DEPTS[state.dept].user;
  var h='<div class="panel tree-role-strip vt-home-hero">'
    +'<div class="panel-head vt-hero-head">'
    +'<div class="vt-hero-copy">'
    +'<span class="chip green">'+ic("shield")+'</span>'
    +'<div class="vt-hero-txt"><h3>Xin chào, '+esc(user)+'!</h3>'
    +'<p>'+esc(role)+' · Chúc bạn một ngày làm việc hiệu quả '
    +'cùng Vitot Food</p></div></div>'
    +'<div class="vt-hero-slogan" aria-hidden="true">'
    +'Vì sức khỏe cộng đồng<br>và sự phát triển bền vững</div>'
    +'<span class="tree-head-act row-actions">'
    +'<button type="button" class="btn tinted sm" '
    +'data-go="kiem-soat-ngoai-le"><span class="btn-label">'
    +'Ngoại lệ '+exceptionOpen().length+'</span></button>'
    +'<button type="button" class="btn primary sm" '
    +'data-go="phe-duyet"><span class="btn-label">'
    +'Phê duyệt '+approvalQueue().length+'</span></button>'
    +'</span></div></div>';
  return h+treeOrigAdminHome(sc);
};
/* Giám đốc ở Quản trị hệ thống chỉ xem trạng thái:
   gỡ nút sửa quy trình/kết nối khỏi mặt Giám đốc */
var treeOrigRules=CUSTOM.rules;
CUSTOM.rules=function(sc){
  var h=treeOrigRules(sc);
  if(isDirector()){
    h=h.replace(/<button[^>]*data-act="rules-(add|edit|del)"[^>]*>[\s\S]*?<\/button>/g,"");
  }
  return h;
};
var treeOrigDataConn=CUSTOM.dataConn;
if(treeOrigDataConn) CUSTOM.dataConn=function(sc){
  var h=treeOrigDataConn(sc);
  if(isDirector()){
    h=h.replace(/<button[^>]*data-act="(conn-edit|conn-add|settings-conn)"[^>]*>[\s\S]*?<\/button>/g,"");
  }
  return h;
};

/* Thao tác cây mới + khóa sửa hệ thống với Giám đốc */
function treeApprovalDecide(key,ok){
  var p=String(key).split("|"), kind=p[0], id=p[1];
  var me=DEPTS[state.dept].user;
  if(kind==="proposal"){
    var pr=state.proposals.filter(function(x){
      return x.id===id; })[0];
    if(!pr) return;
    pr.status=ok?"Đã duyệt":"Từ chối";
    pr.decidedBy=me;
    pushNotif(pr.dept,"he-thong",
      (ok?"Đã duyệt":"Từ chối")+" đề xuất: "+pr.title,
      pr.by+" · "+(pr.money?fmtMoney(pr.money):"")
      +" · Giám đốc chốt");
    pushActivity(me,(ok?"Duyệt":"Từ chối")
      +" đề xuất "+pr.title,pr.by+" · "
      +treeDeptName(pr.dept));
    toast("ok","Đã "+(ok?"duyệt":"từ chối")
      +" đề xuất “"+pr.title+"”");
  }else if(kind==="kho"){
    var g=(state.khoSuggests||[]).filter(function(x){
      return x.id===id; })[0];
    if(!g) return;
    g.status=ok?"Đã duyệt":"Từ chối";
    g.approvedBy=me;
    pushNotif("kho","he-thong",
      (ok?"Đã duyệt":"Từ chối")+" đề xuất nhập "
      +g.prodLabel,g.by+" · "+g.qty+" · Giám đốc chốt");
    pushActivity(me,(ok?"Duyệt":"Từ chối")
      +" đề xuất nhập "+g.prodLabel,g.by+" · "+g.qty);
    toast("ok","Đã "+(ok?"duyệt":"từ chối")
      +" đề xuất nhập "+g.prodLabel);
  }else if(kind==="leave"){
    var x=(state.ktLeave||[]).filter(function(v){
      return v.id===id; })[0];
    if(!x) return;
    x.st=ok?"Đã duyệt":"Từ chối";
    x.by=me;
    pushNotif(x.dept,"he-thong",
      (ok?"Đã duyệt":"Từ chối")+" nghỉ phép "+x.name,
      x.from+" – "+x.to+" · Giám đốc chốt");
    pushActivity(me,(ok?"Duyệt":"Từ chối")
      +" nghỉ phép "+x.name,x.from+" – "+x.to);
    toast("ok","Đã "+(ok?"duyệt":"từ chối")
      +" nghỉ phép "+x.name);
  }else if(kind==="sched"){
    handleAct(ok?"ws-pend-ok":"ws-pend-no",id,"",null);
    return;
  }
  renderPreservingScroll();
}
var treeOrigHandleAct=handleAct;
handleAct=function(kind,arg,label,el){
  if(isDirector()&&["rules-add","rules-edit","rules-del",
      "conn-edit","conn-add","settings-conn",
      "settings-save","settings-revert"].indexOf(kind)>=0){
    toast("err","Giám đốc chỉ xem trạng thái Quản trị "
      +"hệ thống · Admin toàn quyền sửa");
    return;
  }
  if(kind==="go"&&arg&&arg.indexOf("admin:")===0
      &&isAdminLike()){
    go(arg.slice(6));
    return;
  }
  if(kind==="settings-jump"){
    if(isDirector()){
      toast("err","Giám đốc chỉ xem trạng thái Quản trị "
        +"hệ thống · Admin toàn quyền sửa");
      return;
    }
    go("cai-dat");
    setTimeout(function(){
      var target=$("set-"+arg);
      if(target){
        target.scrollIntoView({block:"start"});
      }
      document.querySelectorAll("[data-set-nav]")
        .forEach(function(item){
          item.classList.toggle("active",
            item.getAttribute("data-set-nav")===arg);
        });
    },80);
    return;
  }
  if(kind==="proposal-new"){
    var fields=[
      ["title","Tên đề xuất","text","",
        "Ví dụ: Mua thêm thùng xốp",1],
      ["money","Số tiền (đ)","number","","Ví dụ: 1.000.000",0],
      ["detail","Nội dung","textarea","",
        "Nội dung đề xuất",1]];
    openModal("Tạo đề xuất","",
      '<div class="vt-staff-form-grid vt-proposal-form-grid">'
      +fields.map(fieldHTML).join("")+'</div>',"Gửi đề xuất",
      function(){
        var v=readForm(fields);
        if(!v) return;
        var me=DEPTS[state.dept];
        var id="DXNV-"+String(state.proposals.length+1)
          .padStart(2,"0");
        var createdAt=proposalNowLabel();
        state.proposals.unshift({id:id,
          title:v.title.trim(),by:me.user,dept:state.dept,
          money:Number(v.money)||0,
          detail:v.detail.trim(),createdAt:createdAt,
          status:"Chờ chuẩn bị",
          preparedBy:"",decidedBy:""});
        closeModal();
        pushNotif("admin","he-thong",
          "Đề xuất mới: "+v.title.trim(),
          me.user+" · "+me.name+" · "+createdAt
          +" · chờ Admin chuẩn bị trình");
        pushActivity(me.user,"Tạo đề xuất "+v.title.trim(),
          me.name+" · "+createdAt);
        toast("ok","Đã gửi đề xuất “"+v.title.trim()
          +"” lúc "+createdAt+" · chờ phê duyệt");
        renderPreservingScroll();
      });
    return;
  }
  if(kind==="approval-prepare"){
    if(isDirector()){
      toast("err","Giám đốc chốt phê duyệt tại đây");
      return;
    }
    var p=String(arg).split("|");
    if(p[0]==="proposal"){
      var pr=state.proposals.filter(function(x){
        return x.id===p[1]; })[0];
      if(pr&&pr.status==="Chờ chuẩn bị"){
        pr.status="Chờ Giám đốc chốt";
        pr.preparedBy=DEPTS[state.dept].user;
        pushActivity(DEPTS[state.dept].user,
          "Trình phê duyệt đề xuất "+pr.title,pr.by);
        toast("ok","Đã trình Giám đốc chốt đề xuất “"
          +pr.title+"”");
      }
    }else{
      state.approvalPrep[arg]=true;
      pushActivity(DEPTS[state.dept].user,
        "Trình phê duyệt",label||arg);
      toast("ok","Đã trình Giám đốc chốt");
    }
    renderPreservingScroll();
    return;
  }
  if(kind==="approval-ok"||kind==="approval-no"){
    if(!isDirector()){
      toast("err","Admin chuẩn bị trình · Giám đốc chốt "
        +"phê duyệt");
      return;
    }
    treeApprovalDecide(arg,kind==="approval-ok");
    return;
  }
  if(kind==="exception-assign"){
    if(!isDirector()){
      toast("err","Giám đốc phân xử ngoại lệ");
      return;
    }
    var ex=exceptionList().filter(function(x){
      return x.id===arg; })[0];
    if(!ex) return;
    var deptNames=Object.keys(DEPTS)
      .filter(function(k){return k!=="giamdoc";})
      .map(function(k){return DEPTS[k].name;});
    var fields=[["dept","Bộ phận nhận xử lí","select",
      deptNames,treeDeptName(ex.dept),1]];
    openModal("Phân xử ngoại lệ","",
      '<div class="d-row"><span>Ngoại lệ</span><b>'
      +esc(ex.title)+'</b></div>'
      +'<div class="d-row"><span>Số</span><b>'
      +esc(ex.value)+'</b></div>'
      +fields.map(fieldHTML).join(""),"Phân xử",
      function(){
        var v=readForm(fields);
        if(!v) return;
        var dk=Object.keys(DEPTS).filter(function(k){
          return DEPTS[k].name===v.dept; })[0]||ex.dept;
        state.exceptionState[ex.id]={st:"Đã phân xử",
          by:DEPTS[state.dept].user,dept:dk};
        closeModal();
        pushNotif(dk,"he-thong","Phân xử: "+ex.title,
          ex.value+" · Giám đốc phân xử cho "+v.dept);
        pushActivity(DEPTS[state.dept].user,
          "Phân xử ngoại lệ "+ex.title,"Giao "+v.dept);
        toast("ok","Đã phân xử “"+ex.title+"” cho "
          +v.dept);
        renderPreservingScroll();
      });
    return;
  }
  if(kind==="exception-fix"){
    if(isDirector()){
      toast("err","Giám đốc phân xử · Admin xử lí lỗi");
      return;
    }
    var parts=String(arg).split("|");
    var ex2=exceptionList().filter(function(x){
      return x.id===parts[0]; })[0];
    if(ex2){
      state.exceptionState[ex2.id]={st:"Đang xử lí",
        by:DEPTS[state.dept].user};
      pushActivity(DEPTS[state.dept].user,
        "Xử lí ngoại lệ "+ex2.title,ex2.value);
      toast("ok","Admin đang xử lí “"+ex2.title+"”");
    }
    go(parts[1]||"kiem-soat-ngoai-le");
    return;
  }
  treeOrigHandleAct(kind,arg,label,el);
};


/* ============================================================
   GIAO DIỆN CHÍNH TỪNG BỘ PHẬN (June chốt 10:37 18/12/2026)
   Cây vận hành: Giám đốc vận hành trên cùng; 3 nhánh kiểm
   soát HCNS / Quản trị & Tối ưu / Kế toán; 7 bộ phận hằng
   ngày MKT Ads / Sale / Shopee / Kho / Vận đơn / Ship /
   Thu ngân. Admin ngang Giám đốc, quyền hệ thống cao nhất.
   Mỗi bộ phận cùng một chuẩn: 5 số chính tách riêng,
   VIỆC HÔM NAY, BÀN GIAO NHẬN, BÀN GIAO GỬI,
   NGOẠI LỆ QUAY VỀ, BÁO CÁO. CHUNG toàn công ty: Lịch làm
   việc Offline/Online/Parttime/Nghỉ, Chấm công, Thông báo bộ phận
   + phạt, Quy trình & Quy định, Đề xuất, Cài đặt cá nhân,
   Cây vận hành · Luồng kín. Một chức năng một chỗ.
   ============================================================ */
function deptWaitWeigh(){
  return (state.weighTickets||[]).filter(function(x){
    return String(x.createdAt||"").slice(0,10)===new Date().toLocaleDateString("en-CA",{timeZone:"Asia/Bangkok"})&&x.lines.some(function(l){return l.st==="cho";});
  }).length;
}
function deptWaitSuggest(){
  return (state.khoSuggests||[]).filter(function(g){
    return g.status==="Chờ duyệt"; }).length;
}
function deptWaitLeave(){
  return (state.ktLeave||[]).filter(function(x){
    return x.st==="Chờ duyệt"; }).length;
}
var DEPT_HOME={
  hcns:{
    metrics:function(){return [
      ["users","Nhân sự",(state.ktRoster||[]).length
        +" <small>người</small>"],
      ["clock","Chưa vào ca","2 <small>Sale</small>","warn"],
      ["flag","Nghỉ phép chờ",deptWaitLeave()
        +" <small>đơn</small>","warn"],
      ["file","Hợp đồng sắp hết","1 <small>hồ sơ</small>",
        "warn"],
      ["key","Chưa đặt PIN","1 <small>tài khoản</small>"]
    ];},
    viec:[["Duyệt nghỉ phép",deptWaitLeave()+" đơn",
        "nghi-phep"],
      ["Chấm công hôm nay","2 Sale chưa vào ca","cham-cong"],
      ["Hợp đồng sắp hết hạn","Hoàng Thị Quỳnh · 31/12/2026",
        "hop-dong"]],
    nhan:[["Đề xuất nhân viên",proposalWait().length
        +" đề xuất","de-xuat"],
      ["Lịch làm việc toàn công ty","Offline · Online · Nghỉ",
        "lich-lam-viec"]],
    gui:[["Lương · Thưởng · Phạt","Kỳ 01–15/12/2026","luong"],
      ["Thông báo bộ phận","Gửi HCNS · toàn công ty",
        "thong-bao"]],
    ngoai:[["Thiếu chấm công","Thiếu 1 lần nhấn = 0 giờ",
        "cham-cong"],
      ["Hồ sơ còn thiếu","Bổ sung trước khi chốt lương",
        "hop-dong"]],
    bao:[["Nhân sự","nhan-su"],["Chấm công","cham-cong"],
      ["Lương · Thưởng · Phạt","luong"]]
  },
  quantri:{
    metrics:function(){return [
      ["alert","Đơn Mới tồn",SNAP.moi+" <small>đơn</small>",
        "warn"],
      ["flag","Vấn đề mức cao","2 <small>việc</small>","warn"],
      ["globe","Kết nối lỗi",
        (state.connections||[]).filter(function(c){
          return c.status==="error"; }).length
        +" <small>cổng</small>","warn"],
      ["refresh","Cải tiến đang làm","3 <small>việc</small>"],
      ["check","Chờ phê duyệt",approvalQueue().length
        +" <small>việc</small>"]
    ];},
    viec:[["Điểm nghẽn luồng kín","17 đơn Mới tồn ở Sale",
        "luong-kin-diem-nghen"],
      ["Vấn đề hệ thống","2 việc mức cao",
        "van-de-he-thong"],
      ["App & kết nối","Kiểm tra cổng lỗi",
        "app-du-lieu-ket-noi"]],
    nhan:[["Đề xuất cải tiến",proposalWait().length
        +" đề xuất","de-xuat"],
      ["Ngoại lệ bộ phận","Quay về đúng bộ phận",
        "luong-kin-diem-nghen"]],
    gui:[["Báo cáo Giám đốc","Điểm nghẽn · Vấn đề · Cải tiến",
        "tong-quan-he-thong"],
      ["Quy trình & Quy định","Cập nhật toàn công ty",
        "quy-trinh-quy-dinh"]],
    ngoai:[["Kết nối lỗi","Xử lí, không để nhân viên tự đoán",
        "app-du-lieu-ket-noi"],
      ["Việc chưa khép vòng","Quay về bộ phận giữ việc",
        "van-de-he-thong"]],
    bao:[["Tổng quan hệ thống","tong-quan-he-thong"],
      ["Vấn đề hệ thống","van-de-he-thong"],
      ["Cải tiến","cai-tien"]]
  },
  ketoan:{
    metrics:function(){return [
      ["receipt","COD còn thiếu",fmtMoney(2960000),"warn"],
      ["truck","Phí ship nhà cần trả",fmtMoney(2160000)],
      ["money","Tiền hằng ngày","Chưa chốt","warn"],
      ["box","Chênh lệch kho","1 <small>mặt hàng</small>",
        "warn"],
      ["shield","Kiểm soát nội bộ","4 <small>mục</small>"]
    ];},
    viec:[["Đối soát thu ngân","COD thiếu "
        +fmtMoney(2960000),"doi-soat-thu-ngan"],
      ["Trả phí ship nhà",fmtMoney(2160000),
        "tra-phi-ship-nha"],
      ["Đối soát tiền hằng ngày","Chốt cuối ngày",
        "doi-soat-tien-hang-ngay"]],
    nhan:[["COD · Tiền mặt · Chuyển khoản","Từ Thu ngân",
        "doi-soat-thu-ngan"],
      ["Phiếu nhập xuất kho","Từ Kho",
        "kiem-soat-nhap-xuat-kho"]],
    gui:[["Báo cáo Giám đốc","Tiền · Kho · Thu ngân",
        "tong-quan-kiem-soat"],
      ["Phí ship nhà","Trả ngày hôm sau, không trừ COD",
        "tra-phi-ship-nha"]],
    ngoai:[["COD thiếu","Hạn nộp đủ trước 22:00",
        "doi-soat-thu-ngan"],
      ["Kho lệch sổ","Cua thịt Y8 −0,5 kg",
        "kiem-soat-nhap-xuat-kho"]],
    bao:[["Đối soát thu ngân","doi-soat-thu-ngan"],
      ["Đối soát tiền hằng ngày","doi-soat-tien-hang-ngay"],
      ["Kiểm soát nhập xuất kho","kiem-soat-nhap-xuat-kho"]]
  },
  mkt:{
    metrics:function(){return [
      ["money","Đã chi quảng cáo",fmtMoney(4100000)],
      ["users","Lead hôm nay","65 <small>lead</small>"],
      ["flag","Lead chưa liên hệ","24 <small>lead</small>",
        "warn"],
      ["chart","Đơn Sale chốt","21 <small>đơn</small>"],
      ["target","Ngân sách còn",fmtMoney(400000),"warn"]
    ];},
    viec:[["Chiến dịch đang chạy","Ngân sách sắp chạm trần",
        "chien-dich"],
      ["Lead bàn giao Sale","24 lead chưa liên hệ",
        "lead-ban-giao"],
      ["Chi phí quảng cáo",fmtMoney(4100000)
        +" / "+fmtMoney(4500000),"chi-phi-quang-cao"]],
    nhan:[["Ngân sách quảng cáo","Trần ngày "
        +fmtMoney(4500000),"chi-phi-quang-cao"],
      ["Kết quả chốt từ Sale","Khép vòng lead",
        "lead-ban-giao"]],
    gui:[["Lead cho Sale","65 lead hôm nay","lead-ban-giao"],
      ["Báo cáo hiệu quả","Chi phí · Lead · Đơn chốt",
        "bao-cao-ads"]],
    ngoai:[["Lead chưa liên hệ","Sale liên hệ trong ca",
        "lead-ban-giao"],
      ["Chiến dịch chốt thấp","Cân nhắc giảm ngân sách",
        "chien-dich"]],
    bao:[["Báo cáo quảng cáo","bao-cao-ads"],
      ["Chiến dịch","chien-dich"],
      ["Chi phí quảng cáo","chi-phi-quang-cao"]]
  },
  sale:{
    metrics:function(){return [
      ["money","Doanh thu bán hàng",fmtMoney(44080000)],
      ["receipt","Đơn chốt","71 <small>đơn</small>"],
      ["users","Lead mới","65 <small>lead</small>"],
      ["target","KPI đội","58,5%"],
      ["file","Đã nộp báo cáo","6/9 <small>Sale</small>",
        "warn"]
    ];},
    viec:[["Nhập báo cáo ngày","3/9 Sale chưa nộp",
        "bao-cao-ngay"],
      ["Phiếu cân","Xác nhận lấy / Hủy lấy","phieu-can"],
      ["Chương trình Sale","Gửi khách","chuong-trinh"]],
    nhan:[["Chương trình Sale","Gửi khách","chuong-trinh"],
      ["Phiếu cân đã cân xong","Xác nhận lấy / Hủy lấy",
        "phieu-can"]],
    gui:[["Báo cáo Sale",
        "Tổng đơn · Lead · Đơn lead mới · Doanh thu",
        "bao-cao-ngay"],
      ["Phiếu cân","Gửi Kho cân","phieu-can"]],
    ngoai:[["Sale chưa nộp báo cáo","3 Sale · nhắc nộp",
        "bao-cao-ngay"],
      ["Phiếu cân hết hàng","Báo khách đổi dòng",
        "phieu-can"]],
    bao:[["Báo cáo ngày","bao-cao-ngay"],
      ["KPI của tôi","kpi-cua-toi"],
      ["Chương trình Sale","chuong-trinh"]]
  },
  shopee:{
    metrics:function(){return [
      ["store","Doanh thu Shopee",fmtMoney(12480000)],
      ["receipt","Đơn sàn","32 <small>đơn</small>"],
      ["box","Chờ Kho đóng","6 <small>đơn</small>","warn"],
      ["refresh","Hoàn / hủy","3 <small>đơn</small>","warn"],
      ["money","Tiền sàn lệch",fmtMoney(185000),"warn"]
    ];},
    viec:[["Đơn Shopee","6 đơn chờ Kho đóng","don-shopee"],
      ["Bàn giao đối tác sàn","Đợt đóng hàng của Kho",
        "ban-giao-kho-san"],
      ["Hoàn / hủy","3 đơn chờ xử lí","hoan-huy-san"]],
    nhan:[["Đơn sàn mới","Từ Shopee","don-shopee"],
      ["Hàng hoàn về","Kho kiểm lại","hoan-huy-san"]],
    gui:[["Đơn xuống Kho","Kho đóng hàng","don-shopee"],
      ["Đối soát tiền sàn","Thu ngân · Kế toán",
        "doi-soat-san"]],
    ngoai:[["Hoàn / hủy chờ xử lí","Tiền hoàn đối soát",
        "hoan-huy-san"],
      ["Tiền sàn lệch",fmtMoney(185000),"doi-soat-san"]],
    bao:[["Đơn Shopee","don-shopee"],
      ["Đối soát tiền sàn","doi-soat-san"],
      ["Hoàn / hủy","hoan-huy-san"]]
  },
  kho:{
    metrics:function(){return [
      ["scale","Phiếu cân chờ",deptWaitWeigh()
        +" <small>phiếu</small>","warn"],
      ["box","Cảnh báo tồn","2 <small>mặt hàng</small>",
        "warn"],
      ["alert","Lệch tồn","1 <small>mặt hàng</small>","warn"],
      ["in","Đề xuất nhập chờ",deptWaitSuggest()
        +" <small>đề xuất</small>"],
      ["check","Đã xác nhận chờ Kho",SNAP.xacNhan
        +" <small>đơn</small>"]
    ];},
    viec:[["Phiếu chờ cân",deptWaitWeigh()+" phiếu",
        "phieu-can"],
      ["Đóng hàng","Đơn Đã xác nhận xuống Kho","trang-chu"],
      ["Kiểm kho","Lệch tồn cần giải trình","kiem-kho"]],
    nhan:[["Đơn từ Sale · Shopee","Đóng hàng","trang-chu"],
      ["Phiếu cân từ Sale","Cân + chụp ảnh","phieu-can"]],
    gui:[["Hàng chờ chuyển","Vận đơn điều phối ship",
        "xuat-hang"],
      ["Đề xuất nhập",deptWaitSuggest()+" đề xuất",
        "de-xuat-nhap"]],
    ngoai:[["Tôm sú hết hàng","Đề xuất nhập ngay",
        "de-xuat-nhap"],
      ["Cua thịt Y8 lệch −0,5 kg","Giải trình lệch tồn",
        "kiem-kho"]],
    bao:[["Tra cứu tồn","tra-cuu-ton"],
      ["Lịch sử phiếu","lich-su"],
      ["Đối soát trừ kho","doi-soat"]]
  },
  vandon:{
    metrics:function(){
      /* v81 overview một nguồn assignable/common/state.orders:
         chưa gán gồm dispatch-only, hồ chung chỉ không ghi chú. */
      var st=(typeof orderStats==="function")?orderStats():{};
      return [
      ["box","Chưa gán ship",(st.unassigned||0)+" <small>đơn</small>","warn"],
      ["truck","Hồ chung Ship",(st.common||0)+" <small>đơn</small>"],
      ["wallet","COD chưa thu",
        fmtMoney(SNAP.codDeliveredUnpaid),"warn"],
      ["route","Ship nhà","5 <small>ship</small>"],
      ["check","Đã gửi hàng",SNAP.daGui+" <small>đơn</small>"]
    ];},
    viec:[["Điều phối đơn","Gán ship nhà","dieu-phoi"],
      ["Giám sát ship","Đơn đang giao","giam-sat-ship"],
      ["Đối soát COD","Nộp đủ trước 22:00","doi-soat-cod"]],
    nhan:[["Hàng chờ chuyển","Từ Kho","dieu-phoi"],
      ["Kết quả giao hàng","Từ Ship","giam-sat-ship"]],
    gui:[["Đơn cho Ship","Điều phối theo chuyến",
        "dieu-phoi"],
      ["COD đối soát","Thu ngân · Kế toán","doi-soat-cod"]],
    ngoai:[["Đơn chưa gán ship","Điều phối ngay","dieu-phoi"],
      ["COD chưa thu",fmtMoney(SNAP.codDeliveredUnpaid),
        "doi-soat-cod"]],
    bao:[["Giám sát ship","giam-sat-ship"],
      ["Đối soát COD","doi-soat-cod"],
      ["Điều phối","dieu-phoi"]]
  },
  ship:{
    metrics:function(){
      var done=(typeof todayOrders==="function")
        ?todayOrders().filter(function(o){
          return o.ship===MY_SHIP&&o.stage==="done"; }):[];
      var held=done.reduce(function(t,o){
        return t+(o.codCollected||0); },0);
      var cod=Math.max(0,held-Math.min(held,
        (state.codPaid||{})[MY_SHIP]||0));
      return [
      ["receipt","Đơn của tôi",
        ((typeof shipPool==="function")
          ?shipPool("mine").length:0)+" <small>đơn</small>"],
      ["truck","Đơn chờ lấy",
        ((typeof shipPool==="function")
          ?shipPool("waiting").length:0)+" <small>đơn</small>"],
      ["check","Đã giao hôm nay",done.length
        +" <small>đơn</small>"],
      ["wallet","COD đang giữ",fmtMoney(cod),
        cod?"warn":""]
    ];},
    viec:[["Đơn của tôi","Quét nhận · Giao hàng",
        "don-cua-toi"],
      ["Ảnh bill","Chụp khi giữ đơn","anh-bill"],
      ["Ví tiền","COD · Phí ship","tien-cua-toi"]],
    nhan:[["Đơn từ Vận đơn","Điều phối giao","don-cua-toi"],
      ["Hàng từ Kho","Chờ chuyển hàng","don-cua-toi"]],
    gui:[["Kết quả giao hàng","Đã nhận · Hoàn · Hủy",
        "don-cua-toi"],
      ["COD nộp Thu ngân","100% trước 22:00",
        "tien-cua-toi"]],
    ngoai:[["COD còn thiếu","Nộp đủ, không trừ phí ship",
        "tien-cua-toi"],
      ["Đơn hoàn / hủy","Quay về Vận đơn · Kho",
        "don-cua-toi"]],
    bao:[["Ví tiền","tien-cua-toi"],
      ["Ảnh bill","anh-bill"],
      ["Đơn của tôi","don-cua-toi"]]
  },
  thungan:{
    metrics:function(){return [
      ["wallet","COD còn thiếu",fmtMoney(tnCodThieu()),tnCodThieu()?"warn":""],
      ["receipt","COD ship nộp","Xác nhận kèm bill · trước 22:00"],
      ["money","Tiền mặt · Chuyển khoản","Kiểm đếm · đối chiếu sao kê"],
      ["truck","Phí book còn trả",fmtMoney(tnPhiConTra()),tnPhiConTra()?"warn":""],
      ["check","Đối soát cuối ngày",
        state.tnClosed?"Đã chốt "+state.tnClosed.at:"Chưa chốt",
        state.tnClosed?"":"warn"]
    ];},
    viec:[["COD ship nộp","Thiếu "+fmtMoney(tnCodThieu()),
        "cod-ship-nop"],
      ["Phí ship tại quầy","Trả ngay sau giao",
        "phi-ship-quay"],
      ["Đối soát cuối ngày","Chốt trước bàn giao ca",
        "doi-soat-cuoi-ngay"]],
    nhan:[["COD từ Ship","100% theo bill","cod-ship-nop"],
      ["Tiền khách tại cửa hàng","Mới · Đã thu tiền",
        "tien-mat-chuyen-khoan"]],
    gui:[["Đối soát cho Kế toán","COD · Tiền mặt · CK",
        "doi-soat-cuoi-ngay"],
      ["Báo cáo ca","Tổng thu theo ca","bao-cao-ca"]],
    ngoai:[["Ship thiếu COD","Nhắc nộp đủ trước 22:00",
        "cod-ship-nop"],
      ["Phí book chưa trả",fmtMoney(tnPhiConTra()),
        "phi-ship-quay"]],
    bao:[["Báo cáo ca","bao-cao-ca"],
      ["Đối soát cuối ngày","doi-soat-cuoi-ngay"],
      ["COD ship nộp","cod-ship-nop"]]
  }
};
function deptRowsHTML(rows){
  if(typeof rows==="function")rows=rows(); /* v31: hàng việc tính lại mỗi lần vẽ, không đóng băng lúc tải */
  return '<div class="rows">'+(rows||[]).map(function(r){
    return '<div class="row"><div class="r-main"><b>'
      +esc(r[0])+'</b></div>'
      +(r[1]?'<div class="r-amt">'+esc(r[1])+'</div>':"")
      +(r[2]?'<div class="row-actions">'
        +'<button type="button" class="btn tinted sm" '
        +'data-go="'+esc(r[2])+'"><span class="btn-label">'
        +'Mở</span>'+ic("chev","sm")+'</button></div>':"")
      +'</div>';
  }).join("")+'</div>';
}
function deptPanelHTML(icon,tone,title,rows){
  return '<div class="panel"><div class="panel-head">'
    +'<span class="chip '+tone+'">'+ic(icon)+'</span>'
    +'<h3>'+esc(title)+'</h3></div>'
    +deptRowsHTML(rows)+'</div>';
}
function deptHomeSections(cfg){
  var h='<div class="kpi-grid admin-kpis">'
    +cfg.metrics().map(function(m){
      return kpiHTML([m[0],m[1],m[2],"",m[3]||"","",""]);
    }).join("")+'</div>';
  h+='<div class="bento">'
    +deptPanelHTML("flag","green","Việc hôm nay",cfg.viec)
    +deptPanelHTML("in","blue","Bàn giao nhận",cfg.nhan)
    +deptPanelHTML("out","teal","Bàn giao gửi",cfg.gui)
    +deptPanelHTML("alert","orange","Ngoại lệ quay về",
      cfg.ngoai)
    +'</div>';
  h+=deptPanelHTML("chart","purple","Báo cáo",
    cfg.bao.map(function(b){ return [b[0],"",b[1]]; }));
  return h;
}
CUSTOM.deptHomeStd=function(sc){
  var cfg=DEPT_HOME[state.dept];
  if(!cfg) return "";
  var h=deptHomeSections(cfg);
  if(state.dept==="thungan"&&typeof tnLogHTML==="function")
    h+=tnLogHTML(4);
  if(state.dept==="ship"){
    h+=(typeof commonOrigShipOrders==="function")
      ?commonOrigShipOrders(sc):CUSTOM.shipOrders(sc);
  }
  return h;
};
[["hcns","tong-quan-nhan-su","Tổng quan HCNS"],
 ["quantri","tong-quan-he-thong","Tổng quan"],
 ["ketoan","tong-quan-kiem-soat","Tổng quan"],
 ["mkt","tong-quan-ads","Tổng quan MKT Ads"],
 ["shopee","tong-quan-shopee","Tổng quan Shopee"],
 ["thungan","tong-quan-thu-tien","Tổng quan Thu ngân"]
].forEach(function(x){
  if(S[x[0]+":"+x[1]]){
    S[x[0]+":"+x[1]]=Object.assign({},S[x[0]+":"+x[1]],
      {sub:"",custom:"deptHomeStd"});
    TITLES[x[0]+":"+x[1]]=x[2];
  }
});
delete DYNAMIC["sale:trang-chu"];
delete DYNAMIC["kho:trang-chu"];
delete DYNAMIC["vandon:tong-quan-dvvc"];
