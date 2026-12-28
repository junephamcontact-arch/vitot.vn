"use strict";
var DATA_SHEETS=[
  ["Báo cáo Sale","Sale nộp/sửa báo cáo ngày",1840,312,"21:02"],
  ["Lịch & chấm công","Đăng kí lịch, vào/ra ca",1265,428,"21:04"],
  ["Kho nhập xuất","Phiếu nhập/xuất/kiểm/chế biến",642,218,"20:58"],
  ["Đối soát COD","COD ship nộp, phí ship",518,164,"21:01"],
  ["Danh mục sản phẩm","Đọc danh mục chuẩn cho Kho/Sale",2310,12,"21:05"],
  ["Nhật ký thao tác","Ghi nhật ký, đăng nhập",96,874,"21:05"],
  ["Chương trình Sale","Đọc chương trình gửi khách",388,24,"20:47"]
];
var DATA_CALLS=[
  ["POS Pancake","Đơn, tồn, danh mục sản phẩm",3420,486,"Đơn Chờ chuyển hàng + tồn kho"],
  ["Neon · Sale","Báo cáo, KPI, lịch Sale",2180,640,"Bảng báo cáo Sale đọc lặp"],
  ["Neon · Kho","Phiếu kho, tồn, cân hàng",1540,520,"Ảnh phiếu + lịch sử tồn"],
  ["Neon · Ship–Vận đơn","Đơn giữ, COD, đối soát",3960,1180,"Hồ đơn quét/giữ cập nhật 60 giây"],
  ["Neon · Nhân viên","Nhân sự, chấm công, phân quyền",1720,590,"Chấm công + vị trí trong ca"],
  ["Google Sheets","Gương báo cáo, danh mục, nhật ký",7059,2032,"Danh mục sản phẩm đọc nhiều nhất"],
  ["Google Drive","Ảnh bill, ảnh cân, sao lưu đêm",214,168,"Ảnh bill lưu 7 ngày"]
];
function dataFactor(){ return state.dataPeriod==="week"?6.4:state.dataPeriod==="month"?17.5:1; }
function dataNum(n){ return Math.round(n*dataFactor()).toLocaleString("vi-VN"); }
CUSTOM.dataConn=function(){
  if(isDirector()){
    return '<div class="panel"><div class="panel-head"><span class="chip blue">'+ic("globe")
      +'</span><h3>Trạng thái kết nối</h3></div><div class="rows">'
      +state.connections.map(function(c){
        return rowHTML({t:c.name,s:c.dept+" · kiểm tra gần nhất "+c.last,badge:[connStatus(c)==="run"?"Đang chạy":connStatus(c)==="wait"?"Đang chờ":"Lỗi kết nối",connStatus(c)==="run"?"green":connStatus(c)==="wait"?"amber":"red"],acts:[]});
      }).join("")+'</div><p class="report-note">Chi tiết lượt gọi, hạn mức và khóa kết nối chỉ Admin thấy đầy đủ.</p></div>';
  }
  var f=dataFactor();
  var sheetsTotal=DATA_SHEETS.reduce(function(a,x){return a+x[2]+x[3];},0);
  var callsTotal=DATA_CALLS.reduce(function(a,x){return a+x[2]+x[3];},0);
  var neon=state.connections.filter(function(c){return c.type==="Cơ sở dữ liệu Neon";});
  var transfer=neon.reduce(function(a,c){return a+(c.quota[0]?c.quota[0].used:0);},0);
  var bad=state.connections.filter(function(c){return connStatus(c)!=="run";});
  var kpis=[
    ["chart","Tổng truyền Neon","479,47 <small>MB</small>","Neon Console 08:14 18/12 · kỳ từ 03/12",""],
    ["box","Neon tốn nhất","Kho 243,17 <small>MB</small>","4,86% trần 5 GB","warn"],
    ["clock","Compute cao nhất","Ship 4,90<small>/100 giờ</small>","4,90% trần Free",""],
    ["file","Gọi Google Sheets","Chưa có số thật","Chờ bộ đếm bền theo ngày","warn"],
    ["alert","Kết nối lỗi",bad.length+" <small>cổng</small>",bad.map(function(c){return c.name;}).join(" · ")||"Không có",bad.length?"warn":""]
  ];
  var h='<div class="filter-row" role="group" aria-label="Kỳ xem dữ liệu">'
    +[["today","Hôm nay"],["week","7 ngày"],["month","Tháng này"]].map(function(x){
      return '<button type="button" class="fchip" data-act="data-period" data-arg="'+x[0]
        +'" aria-pressed="'+(state.dataPeriod===x[0])+'">'+x[1]+'</button>';}).join("")+'</div>';
  h+='<div class="kpi-grid admin-kpis">'+kpis.map(kpiHTML).join("")+'</div>';
  h+='<p class="report-note"><b>Cơ sở đếm:</b> mỗi request API tính 1 lượt gọi; truyền dữ liệu tính cả gửi + nhận; '
    +'hạn mức Free mỗi dự án Neon: truyền 5 GB/tháng, lưu 1 GB, compute 100 CU-hrs/tháng; cảnh báo vàng từ 70%, đỏ từ 90%. '
    +'Số Neon là số thật Neon Console 08:14 18/12/2026, lũy kế kỳ từ 03/12/2026, đặt lại 01/01, Neon có thể chậm tối đa 1 giờ. Số lần gọi Sheets/POS/Neon chưa có bộ đếm bền nên ghi Chưa có số thật — chờ bộ đếm bền, không hiển thị số ước lượng.</p>';
  /* Bảng nguồn dữ liệu */
  var srcRows=state.connections.map(function(c){
    var call=DATA_CALLS.filter(function(x){return x[0]===c.name||(c.id==="pos"&&x[0]==="POS Pancake")
      ||(c.id==="sheets"&&x[0]==="Google Sheets")||(c.id==="drive"&&x[0]==="Google Drive");})[0];
    var calls=c.id==="oracle"?"—":"Chưa có số thật";
    var usage=c.quota?("Truyền "+fmtQuotaNum(c.quota[0].used)+" MB/5 GB · lưu "+fmtQuotaNum(c.quota[2].used)+" MB/1 GB")
      :c.id==="oracle"?"Chưa chạy qua cổng này":"Không áp hạn mức Free";
    var open=state.dataOpen===c.id;
    return '<tr class="'+(open?"row-open":"")+'" data-search="'+esc(c.name+" "+c.dept+" "+c.note)+'">'
      +dtNameCell("Nguồn",c.name,c.type)
      +dtCell("Vai trò",esc(c.note),"dt-left dt-wrap")
      +dtCell("Trạng thái",connStatusPill(c),"dt-center")
      +dtCell("Lượt gọi",calls,"dt-num")
      +dtCell("Truyền / lưu",esc(usage),"dt-left dt-wrap")
      +dtCell("Kiểm tra cuối",esc(c.last),"dt-center")
      +dtActsCell([[open?"Thu gọn":"Chi tiết","data-open",c.id,open?"gray":"tinted",open?"chev-up":"eye"]])
      +'</tr>';
  }).join("");
  h+=dtPanel("globe","blue","Nguồn dữ liệu",pill("8 cổng","grey"),
    listSearchHTML("Tìm nguồn dữ liệu, bộ phận phục vụ…")
    +dtPagedWrap(dtTable("Bảng nguồn dữ liệu",
      [["Nguồn","dt-left"],["Vai trò","dt-left"],["Trạng thái","dt-center"],["Lượt gọi"],
       ["Truyền / lưu","dt-left"],["Kiểm tra cuối","dt-center"],["Thao tác"]],
      srcRows),"Chưa có nguồn nào"));
  var openC=state.connections.filter(function(c){return c.id===state.dataOpen;})[0];
  if(openC){
    var call2=DATA_CALLS.filter(function(x){return x[0]===openC.name||(openC.id==="pos"&&x[0]==="POS Pancake")
      ||(openC.id==="sheets"&&x[0]==="Google Sheets")||(openC.id==="drive"&&x[0]==="Google Drive");})[0];
    h+='<div class="panel detail-below"><div class="panel-head"><span class="chip green">'+ic("eye")
      +'</span><h3>Chi tiết '+esc(openC.name)+'</h3>'+connStatusPill(openC)+'</div>'
      +'<div class="d-row"><span>Phục vụ</span><b>'+esc(openC.dept)+'</b></div>'
      +'<div class="d-row"><span>Vai trò</span><b>'+esc(openC.note)+'</b></div>'
      +(call2?'<div class="d-row"><span>Lượt gọi</span><b>Chưa có số thật — chờ bộ đếm bền</b></div>'
        +'<div class="d-row"><span>Việc cần đếm</span><b>'+esc(call2[1])+'</b></div>':"")
      +(openC.quota?openC.quota.map(function(q){
          return '<div class="d-row"><span>'+esc(q.label)+'</span><b>'+fmtQuotaNum(q.used)+'/'+fmtQuotaNum(q.limit)
            +' '+esc(q.unit)+' · '+connQuotaPct(q)+'%</b></div>';}).join(""):"")
      +'<div class="d-row"><span>Kiểm tra cuối</span><b>'+esc(openC.last)+'</b></div>'
      +'<div class="d-row"><span>Khóa kết nối</span><b>'+esc(openC.masked||"•••• đã cấu hình")+'</b></div>'
      +'<div class="row-actions" style="margin-top:10px">'
      +actBtn(["Sửa kết nối","conn-edit",openC.id,"tinted","edit"],true)
      +actBtn(["Kiểm tra kết nối","settings-conn",openC.id,"gray","refresh"],true)
      +'</div></div>';
  }
  /* Hạn mức Neon */
  var neonRows=neon.map(function(c){
    function cell(q){
      var pct=connQuotaPct(q);
      return fmtQuotaNum(q.used)+'/'+fmtQuotaNum(q.limit)+' '+esc(q.unit)+' · '+pct+'%'
        +'';
    }
    var maxPct=connMaxPct(c);
    return '<tr data-search="'+esc(c.name)+'">'
      +dtNameCell("Dự án Neon",c.name,c.dept)
      +dtCell("Truyền / 5 GB",cell(c.quota[0]),"dt-left")
      +dtCell("Lưu / 1 GB",cell(c.quota[2]),"dt-left")
      +dtCell("Compute (CU-hrs)",cell(c.quota[1]),"dt-left")
      +dtCell("Cảnh báo",pill(maxPct>=90?"Đỏ · gần hết":maxPct>=70?"Vàng · sắp chạm":"Bình thường",
        maxPct>=90?"red":maxPct>=70?"amber":"green"),"dt-center")+'</tr>';
  }).join("");
  h+=dtPanel("chart","teal","Hạn mức Neon",pill("70% vàng · 90% đỏ","amber"),
    dtPagedWrap(dtTable("Bảng hạn mức Neon",
      [["Dự án Neon","dt-left"],["Truyền / 5 GB","dt-left"],["Lưu / 1 GB","dt-left"],
       ["Compute (CU-hrs)","dt-left"],["Cảnh báo","dt-center"]],neonRows),"Chưa có dự án Neon"));
  var DATA_SHEET_JOBS=[
    ["Sản phẩm mới cho Kho","Chỉ cập nhật khi có sản phẩm mới · tồn Kho tự quản lí sau mốc đầu kỳ"],
    ["Cầu tạm khẩn cấp","Ghi/đọc khi cơ sở dữ liệu chính gặp sự cố"],
    ["Lưu trữ Shopee 23:30","Đơn thành công, COD, phí vận chuyển, hủy/hoàn sau chốt cuối ngày"],
    ["Đọc/ghi khác","Các tab còn lại chưa tách việc"]
  ];
  var sheetRows=DATA_SHEET_JOBS.map(function(x){
    return '<tr data-search="'+esc(x[0]+" "+x[1])+'">'
      +dtNameCell("Gọi Sheets",x[0],x[1])
      +dtCell("Đọc","Chưa có số thật","dt-center")
      +dtCell("Ghi","Chưa có số thật","dt-center")
      +dtCell("Trạng thái",pill("Chờ bộ đếm bền","amber"),"dt-center")
      +'</tr>';
  }).join("");
  h+=dtPanel("file","green","Lượt gọi Google Sheets",pill("Chờ bộ đếm bền","amber"),
    '<p class="report-note">Chưa có số thật — chờ bộ đếm bền theo ngày (Asia/Bangkok). Bộ đếm hiện nằm trong bộ nhớ máy chủ, mất khi triển khai lại nên không dùng làm số chính thức.</p>'
    +dtPagedWrap(dtTable("Bảng lượt gọi Google Sheets theo việc",
      [["Gọi Sheets","dt-left"],["Đọc","dt-center"],["Ghi","dt-center"],["Trạng thái","dt-center"]],
      sheetRows),"Chưa có việc nào"));
  /* POS/Neon calls + điểm tốn */
  var callRows=DATA_CALLS.map(function(x){
    var total=x[2]+x[3];
    return '<tr data-search="'+esc(x[0]+" "+x[1]+" "+x[4])+'">'
      +dtNameCell("Hệ thống",x[0],x[1])
      +dtCell("Đọc",dataNum(x[2])+" lượt","dt-num")
      +dtCell("Ghi",dataNum(x[3])+" lượt","dt-num")
      +dtCell("Tổng",dataNum(total)+" lượt","dt-num")
      +dtCell("Tốn truyền",esc(x[4]),"dt-left dt-wrap")+'</tr>';
  }).join("");
  h+=dtPanel("route","orange","Lượt gọi hệ thống",
    pill(dataNum(callsTotal)+" lượt","grey"),
    dtPagedWrap(dtTable("Bảng lượt gọi hệ thống",
      [["Hệ thống","dt-left"],["Đọc"],["Ghi"],["Tổng"],["Tốn truyền","dt-left"]],
      callRows,
      '<tr>'+dtTotalName("hệ thống",DATA_CALLS.length,"Cộng các hệ thống đang hiện")
      +dtCell("Đọc",dataNum(DATA_CALLS.reduce(function(a,x){return a+x[2];},0))+" lượt","dt-num")
      +dtCell("Ghi",dataNum(DATA_CALLS.reduce(function(a,x){return a+x[3];},0))+" lượt","dt-num")
      +dtCell("Tổng",dataNum(callsTotal)+" lượt","dt-num")
      +dtCell("Tốn truyền","Ship–Vận đơn hồ đơn 60 giây","dt-left")+'</tr>'),
      "Chưa có hệ thống nào"));
  h+='<div class="insight"><h3>'+ic("star")+'Điểm cần tối ưu trước</h3><ul>'
    +'<li>Kho tốn truyền nhất trong kỳ (243,17 MB · 4,86% trần): tối ưu danh mục sản phẩm và phiếu kho trước.</li>'
    +'<li>Google Sheets cần bộ đếm bền theo ngày mới biết việc nào gọi nhiều nhất; chưa có số thật, chờ bộ đếm bền theo ngày.</li>'
    +'<li>Oracle vẫn chờ hỗ trợ 261216-000770; 4 Neon và các cổng còn lại đang chạy.</li>'
    +'</ul></div>';
  return h;
};
/* ----- Nối thao tác v187 ----- */
var v187bOrigHandleAct=handleAct;
handleAct=function(kind,arg,label,el){
  if(kind==="pin-view"){ openPinView(v187Person(arg)); return; }
  if(kind==="key-pos"){ openKeyPos(v187Person(arg)); return; }
  if(kind==="sched-toggle"){
    state.schedOpen=!state.schedOpen;
    pushActivity(DEPTS[state.dept].user,state.schedOpen?"Mở đăng kí lịch":"Khóa đăng kí lịch","Thử trên demo");
    toast("ok",state.schedOpen?"Đăng kí lịch đang mở tới hết tháng sau":"Đăng kí lịch đã khóa");
    renderPreservingScroll(); return;
  }
  if(kind==="conn-edit"||kind==="conn-add"){
    if(isDirector()){ toast("err","Giám đốc chỉ xem tổng quan trạng thái kết nối"); return; }
    openConnForm(kind==="conn-edit"?connById(arg):null); return;
  }
  if(kind==="settings-conn"){
    if(isDirector()){ toast("err","Giám đốc chỉ xem tổng quan trạng thái kết nối"); return; }
    checkConnCard(connById(arg),el); return;
  }
  if(kind==="scan"){ openScan(arg||state.dept); return; }
  if(kind==="ship-mon-detail"){
    var mp=String(arg).split("|");
    state.shipMonDetail={name:mp[0],key:mp[1],count:Number(mp[2])||0};
    renderPreservingScroll();
    setTimeout(function(){
      var p=$("shipDetailPanel");
      if(p) p.scrollIntoView({block:"nearest",behavior:(window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth")});
    },60);
    return;
  }
  if(kind==="ship-mon-close"){ state.shipMonDetail=null; renderPreservingScroll(); return; }
  if(kind==="partner-detail"){
    state.partnerOpen=state.partnerOpen===arg?"":arg;
    renderPreservingScroll(); return;
  }
  if(kind==="form:stock-in"){ openKhoMulti("in",arg); return; }
  if(kind==="form:stock-out"){ openKhoMulti("out",arg); return; }
  if(kind==="data-period"){ state.dataPeriod=arg; renderPreservingScroll(); return; }
  if(kind==="data-open"){
    state.dataOpen=state.dataOpen===arg?"":arg;
    renderPreservingScroll(); return;
  }
  if(kind==="confirm"&&label==="Đăng xuất"){ openLogin(); return; }
  if(kind==="check-in"){
    var a=attOf(MY_SALE);
    if(a.in&&!a.out){ toast("err",MY_SALE+" đã vào ca lúc "+a.in+", không ghi nhận lại"); return; }
    attBusy(el,"Đang ghi nhận vào ca…",function(){
      a.in=nowTime(); a.out=""; a.mode=CAL_MODES[calMode(2026,11,15)][0];
      state.attendanceIn=true; state.checkedOut=false;
      pushActivity(MY_SALE,"Vào ca",a.mode+" · "+a.in);
      toast("ok",MY_SALE+" đã vào ca lúc "+a.in+" · "+a.mode);
      renderPreservingScroll();
    });
    return;
  }
  if(kind==="check-out"){
    var a2=attOf(MY_SALE);
    if(!a2.in){ toast("err","Chưa vào ca nên chưa ra ca được, kiểm tra lại"); return; }
    attBusy(el,"Đang ghi nhận ra ca…",function(){
      a2.out=nowTime(); state.checkedOut=true;
      pushActivity(MY_SALE,"Ra ca","Vào "+a2.in+" · ra "+a2.out+" · tổng "+attHours(a2));
      toast("ok",MY_SALE+" đã ra ca lúc "+a2.out+" · tổng "+attHours(a2));
      renderPreservingScroll();
    });
    return;
  }
  if(kind==="common-att-in"||kind==="common-att-out"){
    var me=DEPTS[state.dept].user,dk=commonAttDept(),key=dk+"|"+me;
    if(kind==="common-att-in"&&state.commonAttIn[key]&&!state.commonAttOut[key]){
      toast("err",me+" đã vào ca lúc "+state.commonAttIn[key]+", không ghi nhận lại"); return;
    }
    if(kind==="common-att-out"&&!state.commonAttIn[key]){
      toast("err","Chưa vào ca nên chưa ra ca được, kiểm tra lại"); return;
    }
    attBusy(el,kind==="common-att-in"?"Đang ghi nhận vào ca…":"Đang ghi nhận ra ca…",function(){
      if(kind==="common-att-in"){
        state.commonAttIn[key]=nowTime();
        pushActivity(me,"Vào ca",DEPTS[dk].name+" · "+state.commonAttIn[key]);
        toast("ok",me+" đã vào ca lúc "+state.commonAttIn[key]);
      }else{
        state.commonAttOut[key]=nowTime();
        pushActivity(me,"Ra ca",DEPTS[dk].name+" · "+state.commonAttOut[key]);
        toast("ok",me+" đã ra ca lúc "+state.commonAttOut[key]);
      }
      renderPreservingScroll();
    });
    return;
  }
  if(kind==="common-att-tomorrow"&&!state.schedOpen){
    toast("err","Lịch đã khóa, liên hệ quản lí"); return;
  }
  v187bOrigHandleAct(kind,arg,label,el);
};


/* ----- Menu tài khoản: bấm chip tài khoản (góc phải PC, cuối
   sidebar xanh, header mobile) ở mọi bộ phận mở menu gọn gồm
   thông tin tài khoản, Cài đặt cá nhân, Đổi PIN, Đăng xuất.
   Chặn ở pha capture để handler cũ của chip không nhảy thẳng
   sang màn tài khoản nữa. ----- */
var acctMenuEl=document.createElement("div");
acctMenuEl.className="acct-menu";
acctMenuEl.id="acctMenu";
acctMenuEl.setAttribute("role","menu");
acctMenuEl.setAttribute("aria-label","Menu tài khoản");
acctMenuEl.hidden=true;
document.body.appendChild(acctMenuEl);
var acctAnchor=null;
var acctOpenedAt=0;
var acctOpenedKey="";
function acctChips(){
  return [$("headAcct"),$("mAcct"),$("sideAcct")].filter(Boolean);
}
function acctMenuOpen(){ return !!acctAnchor&&!acctMenuEl.hidden; }
function syncAcctChips(){
  var d=DEPTS[state.dept];
  if($("mAvatar")&&$("mAvatar").textContent!==d.initial)
    $("mAvatar").textContent=d.initial;
  acctChips().forEach(function(chip){
    var lbl="Tài khoản "+d.user+", "+d.role+" — mở menu tài khoản";
    if(chip.getAttribute("aria-label")!==lbl)
      chip.setAttribute("aria-label",lbl);
    var exp=acctMenuOpen()&&chip===acctAnchor?"true":"false";
    if(chip.getAttribute("aria-expanded")!==exp)
      chip.setAttribute("aria-expanded",exp);
  });
}
function closeAcctMenu(refocus){
  var anchor=acctAnchor;
  acctAnchor=null;
  acctOpenedAt=0;
  acctOpenedKey="";
  acctMenuEl.hidden=true;
  acctMenuEl.classList.remove("open");
  syncAcctChips();
  if(refocus&&anchor) anchor.focus({preventScroll:true});
}
function acctMenuHTML(){
  var d=DEPTS[state.dept];
  var device=state.mobile?"Điện thoại · chế độ Mobile":"Máy tính · chế độ PC";
  return '<div class="acct-menu-head"><span class="avatar" aria-hidden="true">'
    +esc(d.initial)+'</span><div><b>'+esc(d.user)+'</b><span>'
    +esc(d.role)+' · '+esc(d.name)+'</span></div></div>'
    +'<div class="acct-menu-info">'
    +'<div><span>Bộ phận</span><b>'+esc(d.name)+'</b></div>'
    +'<div><span>Vai trò</span><b>'+esc(d.role)+'</b></div>'
    +'<div><span>Thiết bị</span><b>'+esc(device)+'</b></div>'
    +'<div><span>Trạng thái</span><b class="acct-on"><i aria-hidden="true"></i>Đang đăng nhập</b></div>'
    +'</div>'
    +'<button type="button" class="acct-menu-item" role="menuitem" data-acct-act="settings">'
    +ic("settings")+'Cài đặt cá nhân'+ic("chev","acct-item-chev")+'</button>'
    +'<button type="button" class="acct-menu-item" role="menuitem" data-acct-act="pin">'
    +ic("key")+'Đổi PIN'+ic("chev","acct-item-chev")+'</button>'
    +'<div class="acct-menu-sep" aria-hidden="true"></div>'
    +'<button type="button" class="acct-menu-item logout" role="menuitem" data-acct-act="logout" aria-label="Đăng xuất khỏi app trên máy này">'
    +'<span class="acct-logout-ic" aria-hidden="true">'+ic("logout")+'</span>'
    +'<span class="acct-logout-text"><b>Đăng xuất</b><small>Thoát khỏi app trên máy này</small></span>'
    +ic("chev","acct-item-chev")+'</button>';
}
function positionAcctMenu(chip){
  var r=chip.getBoundingClientRect();
  var w=acctMenuEl.offsetWidth,h=acctMenuEl.offsetHeight;
  var vv=window.visualViewport;
  var vx=vv?vv.offsetLeft:0, vy=vv?vv.offsetTop:0;
  var vw=vv?vv.width:window.innerWidth;
  var vh=vv?vv.height:window.innerHeight;
  var left=chip.id==="sideAcct"?r.left:r.right-w;
  left=Math.max(vx+8,Math.min(left,vx+vw-w-8));
  var top=r.bottom+8;
  if(top+h>vy+vh-8&&r.top-h-8>=vy+8) top=r.top-h-8;
  top=Math.max(vy+8,Math.min(top,vy+vh-h-8));
  acctMenuEl.style.left=left+"px";
  acctMenuEl.style.top=top+"px";
}
function openAcctMenu(chip){
  acctAnchor=chip;
  acctOpenedAt=Date.now();
  acctOpenedKey=String(state.dept||"")+":"+String(state.screen||"");
  acctMenuEl.innerHTML=acctMenuHTML();
  acctMenuEl.hidden=false;
  positionAcctMenu(chip);
  acctMenuEl.classList.remove("open");
  void acctMenuEl.offsetWidth;
  acctMenuEl.classList.add("open");
  syncAcctChips();
  var first=acctMenuEl.querySelector("[data-acct-act]");
  if(first) first.focus({preventScroll:true});
}
function toggleAcctMenu(chip){
  if(acctMenuOpen()&&acctAnchor===chip) closeAcctMenu(true);
  else openAcctMenu(chip);
}
function acctMenuAction(act){
  var d=DEPTS[state.dept];
  closeAcctMenu(false);
  if(act==="settings"){
    go(d.acct);
    if(d.acct==="cai-dat"){
      /* Admin/Giám đốc: tới thẳng mục Cá nhân trong Cài đặt,
         nhảy ngay không cuộn mượt qua các mục phía trên */
      setTimeout(function(){
        if(state.screen!=="cai-dat") return;
        var target=$("set-ca-nhan");
        if(!target) return;
        if(target.style.display==="none"){
          var sInput=$("settingsSearch");
          if(sInput){ sInput.value=""; applySettingsSearch(); }
        }
        document.querySelectorAll("[data-set-nav]").forEach(function(item){
          item.classList.toggle("active",
            item.getAttribute("data-set-nav")==="ca-nhan");
        });
        var sel=document.querySelector("[data-settings-jump-select]");
        if(sel) sel.value="ca-nhan";
        target.scrollIntoView({block:"start"});
      },80);
    }
  }else if(act==="pin"){
    handleAct("form:pin","","Đổi PIN",null);
  }else if(act==="logout"){
    handleAct("confirm",d.user+" đã đăng xuất khỏi app","Đăng xuất",null);
  }
}
document.addEventListener("click",function(e){
  if(!e.target.closest) return;
  var chip=e.target.closest("#headAcct,#mAcct,#sideAcct");
  if(chip){
    e.preventDefault(); e.stopPropagation();
    toggleAcctMenu(chip);
    return;
  }
  var item=e.target.closest("[data-acct-act]");
  if(item&&acctMenuEl.contains(item)){
    e.preventDefault(); e.stopPropagation();
    acctMenuAction(item.getAttribute("data-acct-act"));
    return;
  }
  if(acctMenuOpen()&&!acctMenuEl.contains(e.target)) closeAcctMenu(false);
},true);
document.addEventListener("keydown",function(e){
  if(!acctMenuOpen()) return;
  if(e.key==="Escape"){
    e.preventDefault();
    closeAcctMenu(true);
  }else if(e.key==="ArrowDown"||e.key==="ArrowUp"){
    var items=Array.prototype.slice.call(
      acctMenuEl.querySelectorAll("[data-acct-act]"));
    if(!items.length) return;
    e.preventDefault();
    var at=items.indexOf(document.activeElement);
    var next=e.key==="ArrowDown"
      ?items[(at+1)%items.length]
      :items[(at-1+items.length)%items.length];
    next.focus({preventScroll:true});
  }
});
/* v5.281226.51: header/menu đều cố định theo viewport nên
   cuộn nội dung không làm menu lệch; không tự đóng khi cuộn
   hoặc khi focus/click mobile phát sinh scroll, tránh June
   chưa kịp bấm Đăng xuất menu đã biến mất. Resize thì neo
   lại đúng chip thay vì đóng. */
window.addEventListener("resize",function(){
  if(acctMenuOpen()&&acctAnchor) positionAcctMenu(acctAnchor);
});
/* Chỉ đổi bộ phận/chuyển màn mới đóng menu. Render nền cùng
   màn (delta phiếu cân/chỉ số) giữ menu để bấm Đăng xuất;
   đồng bộ tên, chữ cái đầu, nhãn của cả ba chip theo bộ phận. */
var acctOrigRenderNav=renderNav;
renderNav=function(){ acctOrigRenderNav(); syncAcctChips(); };
var acctOrigRenderScreen=renderScreen;
renderScreen=function(opts){
  var key=String(state.dept||"")+":"+String(state.screen||"");
  if(acctMenuOpen()&&acctOpenedKey&&key!==acctOpenedKey)
    closeAcctMenu(false);
  return acctOrigRenderScreen(opts);
};
syncAcctChips();

/* ----- Ô điền tiền tự định dạng dấu ngăn cách .000 khi gõ ----- */
document.addEventListener("input",function(e){
  var el=e.target;
  if(!el||!el.hasAttribute||!el.hasAttribute("data-money")) return;
  var digitsBefore=String(el.value).slice(0,el.selectionStart||0)
    .replace(/\D/g,"").length;
  var digits=String(el.value).replace(/\D/g,"").replace(/^0+(?=\d)/,"");
  el.value=digits?Number(digits).toLocaleString("vi-VN"):"";
  var pos=0,seen=0;
  while(pos<el.value.length&&seen<digitsBefore){
    if(/\d/.test(el.value[pos])) seen++;
    pos++;
  }
  try{ el.setSelectionRange(pos,pos); }catch(err){}
},true);

/* ----- Tổng quan giờ làm tính lương cho HCNS -----
   Kỳ demo 01–15/12/2026: tổng giờ, ngày công, OT đã duyệt,
   ngày nghỉ, lượt thiếu chấm theo từng nhân viên và bộ phận.
   Giờ làm = ra ca − vào ca, thiếu 1 lần nhấn = 0 giờ; OT chỉ
   tính khi đã duyệt. June tính một lần ở Quản trị & Tối ưu. */
state.payDept="all";
function payFmtHours(v){
  return (Math.round(v*10)/10).toFixed(1).replace(".",",").replace(/,0$/,"");
}
function payRows(){
  var base={sale:[11,9.5],kho:[13,10],ship:[13,9.5],vandon:[12,9.5],
    thungan:[12,9],ketoan:[11,8.5],quantri:[11,8.5],mkt:[11,8.5],
    shopee:[11,8.5],hcns:[11,8.5]};
  var over={
    "Vũ Thùy Linh":{ot:2},
    "Hoàng Thị Quỳnh":{missing:1},
    "Hà Thị Kim":{days:10,leave:1},
    "Bùi Ngọc Trúc Linh":{missing:1},
    "Đoàn Thị Phương Mai":{ot:3},
    "Bùi Thúy Hằng":{days:12,leave:1},
    "Vận đơn trực ca":{ot:2},
    "Lê Tuấn Sơn":{ot:2.5},
    "Nguyễn Bá Dần":{ot:4},
    "Nguyễn Xuân Hoàng":{missing:1},
    "Thu ngân trực ca":{ot:1.5}
  };
  var seen={};
  return state.ktRoster.filter(function(p){return p.dept!=="admin";})
    .map(function(p){
      var i=seen[p.dept]=(seen[p.dept]||0)+1;
      var b=base[p.dept]||[11,8.5];
      var days=b[0]-(i%3===0?1:0);
      var r={name:p.name,dept:p.dept,role:p.role,days:days,
        hours:Math.round((days*b[1]-(i%4)*0.5)*10)/10,
        ot:0,leave:0,missing:0};
      var o=over[p.name]||{};
      Object.keys(o).forEach(function(k){ r[k]=o[k]; });
      if(o.days!=null) r.hours=Math.round((r.days*b[1]-(i%4)*0.5)*10)/10;
      r.status=r.missing>0?"Cần bổ sung chấm":"Đủ để chốt";
      return r;
    });
}
function paySum(rows,key){
  return rows.reduce(function(t,r){return t+r[key];},0);
}
function payrollHTML(){
  var rows=payRows();
  var dept=state.payDept||"all";
  var shown=rows.filter(function(r){return dept==="all"||r.dept===dept;});
  var h='<div class="panel" style="margin-top:12px"><div class="panel-head">'
    +'<span class="chip teal">'+ic("wallet")+'</span>'
    +'<h3>Giờ làm tính lương · kỳ 01–15/12/2026</h3>'
    +pill("HCNS chốt lương","green")+'</div>'
    +'<p class="report-note">Số demo kỳ 01–15/12/2026 để HCNS duyệt bố cục. '
    +'Giờ làm = ra ca − vào ca, thiếu 1 lần nhấn = 0 giờ. '
    +'OT chỉ tính khi đã duyệt; đơn nghỉ chờ duyệt chưa tính vào ngày nghỉ.</p>'
    +'<div class="kpi-grid admin-kpis">'
    +[["clock","Tổng giờ làm kỳ",payFmtHours(paySum(rows,"hours"))+" <small>giờ</small>",
        rows.length+" nhân viên · mọi bộ phận","","",""],
      ["cal","Ngày công",paySum(rows,"days")+" <small>ngày</small>",
        "Cộng ngày công từng nhân viên","","",""],
      ["history","Giờ OT đã duyệt",payFmtHours(paySum(rows,"ot"))+" <small>giờ</small>",
        "OT chờ duyệt chưa tính","","",""],
      ["flag","Nghỉ đã duyệt",paySum(rows,"leave")+" <small>ngày</small>",
        "Hà Thị Kim 1 ngày · Bùi Thúy Hằng 1 ngày","","",""],
      ["alert","Lượt thiếu chấm",paySum(rows,"missing")+" <small>lượt</small>",
        "Thiếu vào hoặc ra ca tính 0 giờ","warn","",""]
     ].map(kpiHTML).join("")+'</div>';
  var deptKeys=Object.keys(KT_DEPT_LBL).filter(function(k){
    return rows.some(function(r){return r.dept===k;}); });
  var deptRows=deptKeys.map(function(k){
    var list=rows.filter(function(r){return r.dept===k;});
    return '<tr data-search="'+esc(KT_DEPT_LBL[k])+'">'
      +dtNameCell("Bộ phận",KT_DEPT_LBL[k],list.length+" nhân viên")
      +dtCell("Ngày công",paySum(list,"days")+" ngày","dt-num")
      +dtCell("Tổng giờ",payFmtHours(paySum(list,"hours"))+" giờ","dt-num")
      +dtCell("OT đã duyệt",payFmtHours(paySum(list,"ot"))+" giờ","dt-num")
      +dtCell("Ngày nghỉ",paySum(list,"leave")+" ngày","dt-num")
      +dtCell("Thiếu chấm",paySum(list,"missing")+" lượt","dt-num")+'</tr>';
  }).join("");
  h+=dtPanel("users","teal","Giờ làm theo bộ phận",
    pill(deptKeys.length+" bộ phận","grey"),
    dtTable("Bảng giờ làm theo bộ phận",
      [["Bộ phận","dt-left"],["Ngày công"],["Tổng giờ"],
       ["OT đã duyệt"],["Ngày nghỉ"],["Thiếu chấm"]],
      deptRows,
      '<tr>'+dtTotalName("bộ phận",deptKeys.length,rows.length+" nhân viên")
      +dtCell("Ngày công",paySum(rows,"days")+" ngày","dt-num")
      +dtCell("Tổng giờ",payFmtHours(paySum(rows,"hours"))+" giờ","dt-num")
      +dtCell("OT đã duyệt",payFmtHours(paySum(rows,"ot"))+" giờ","dt-num")
      +dtCell("Ngày nghỉ",paySum(rows,"leave")+" ngày","dt-num")
      +dtCell("Thiếu chấm",paySum(rows,"missing")+" lượt","dt-num")+'</tr>'));
  var empRows=shown.map(function(r){
    return '<tr data-search="'+esc(r.name+" "+KT_DEPT_LBL[r.dept]+" "+r.role+" "+r.status)+'">'
      +dtNameCell("Nhân viên",r.name,KT_DEPT_LBL[r.dept]+" · "+r.role)
      +dtCell("Ngày công",r.days+" ngày","dt-num")
      +dtCell("Tổng giờ",payFmtHours(r.hours)+" giờ","dt-num")
      +dtCell("OT đã duyệt",payFmtHours(r.ot)+" giờ","dt-num")
      +dtCell("Ngày nghỉ",r.leave+" ngày","dt-num")
      +dtCell("Thiếu chấm",r.missing+" lượt","dt-num")
      +dtCell("Chốt",pill(r.status,r.missing?"amber":"green"),"dt-center")
      +'</tr>';
  }).join("");
  var chips='<div class="pay-tools"><div class="filter-row" role="group" '
    +'aria-label="Lọc bảng tính lương theo bộ phận">'
    +[["all","Tất cả bộ phận"]].concat(deptKeys.map(function(k){
        return [k,KT_DEPT_LBL[k]]; }))
      .map(function(f){
        return '<button type="button" class="fchip" data-act="pay-dept" data-arg="'
          +f[0]+'" aria-pressed="'+(dept===f[0])+'">'+esc(f[1])+'</button>';
      }).join("")+'</div>'
    +actBtn(["Xuất bảng tính lương (CSV)","pay-export","","primary","download"],true)
    +'</div>';
  h+=dtPanel("wallet","green","Giờ làm tính lương",
    pill(shown.length+" nhân viên","grey"),
    chips+listSearchHTML("Tìm theo tên tài khoản nhân sự…")
    +dtPagedWrap(dtTable("Giờ làm tính lương",
      [["Nhân viên","dt-left"],["Ngày công"],["Tổng giờ"],
       ["OT đã duyệt"],["Ngày nghỉ"],["Thiếu chấm"],["Chốt","dt-center"]],
      empRows,
      '<tr>'+dtTotalName("nhân viên",shown.length,
        dept==="all"?"Mọi bộ phận":"Bộ phận "+KT_DEPT_LBL[dept])
      +dtCell("Ngày công",paySum(shown,"days")+" ngày","dt-num")
      +dtCell("Tổng giờ",payFmtHours(paySum(shown,"hours"))+" giờ","dt-num")
      +dtCell("OT đã duyệt",payFmtHours(paySum(shown,"ot"))+" giờ","dt-num")
      +dtCell("Ngày nghỉ",paySum(shown,"leave")+" ngày","dt-num")
      +dtCell("Thiếu chấm",paySum(shown,"missing")+" lượt","dt-num")
      +dtCell("Chốt","—","dt-center")+'</tr>'),
      "Bộ phận này chưa có nhân sự nào"));
  return h+"</div>";
}
function payExportCSV(){
  var rows=payRows();
  var head=["Nhân viên","Bộ phận","Vai trò","Ngày công","Tổng giờ",
    "OT đã duyệt (giờ)","Ngày nghỉ","Thiếu chấm (lượt)",
    "Giờ dư chưa tính (phút)","Chốt"];
  function cell(v){ return '"'+String(v).replace(/"/g,'""')+'"'; }
  var lines=[head.map(cell).join(",")].concat(rows.map(function(r){
    return [r.name,KT_DEPT_LBL[r.dept],r.role,r.days,
      payFmtHours(r.hours),payFmtHours(r.ot),r.leave,r.missing,
      r.excessMin||0,r.status]
      .map(cell).join(",");
  }));
  lines.push(["TỔNG","","",paySum(rows,"days"),
    payFmtHours(paySum(rows,"hours")),payFmtHours(paySum(rows,"ot")),
    paySum(rows,"leave"),paySum(rows,"missing"),
    paySum(rows,"excessMin"),""].map(cell).join(","));
  var blob=new Blob(["\ufeff"+lines.join("\r\n")],
    {type:"text/csv;charset=utf-8"});
  var a=document.createElement("a");
  a.href=URL.createObjectURL(blob);
  a.download="bang-gio-lam-tinh-luong-01-15-12-2026.csv";
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(function(){ URL.revokeObjectURL(a.href); },4000);
  pushActivity(DEPTS[state.dept].user,
    "Xuất bảng giờ làm tính lương kỳ 01–15/12/2026",
    rows.length+" nhân viên · tổng "+payFmtHours(paySum(rows,"hours"))+" giờ");
  toast("ok","Đã xuất bảng tính lương "+rows.length+" nhân viên (CSV)");
}
var payOrigHandleAct=handleAct;
var payExportAt=0;
handleAct=function(kind,arg,label,el){
  if(kind==="pay-dept"){
    state.payDept=arg; renderPreservingScroll(); return;
  }
  if(kind==="pay-export"){
    var now=Date.now();
    if(now-payExportAt<1000) return;
    payExportAt=now; payExportCSV(); return;
  }
  payOrigHandleAct(kind,arg,label,el);
};
var payOrigKtAttendance=CUSTOM.ktAttendance;
CUSTOM.ktAttendance=function(){ return payOrigKtAttendance()+payrollHTML(); };
var payOrigAttendance=CUSTOM.attendance;
CUSTOM.attendance=function(){ return payOrigAttendance()+payrollHTML(); };

/* ===== Cây vận hành + Luồng kín: phần CHUNG mọi bộ phận =====
   Đồng bộ đủ 12 bộ phận kể cả Admin (Giám đốc dùng chung menu
   Admin): hai mục nằm đầu nhóm CHUNG, đúng một lần, không ở đầu
   sidebar Admin và không ở tab mobile; mở từ CHUNG ở sidebar PC
   hoặc Chức năng → CHUNG trên mobile. Admin vẫn ngoài chuỗi. */
Object.keys(DEPTS).forEach(function(dk){
  if(dk==="giamdoc") return;
  var d=DEPTS[dk];
  d.tabs=(d.tabs||[]).filter(function(tab){
    return tab[0]!=="cay-van-hanh"&&tab[0]!=="luong-kin-van-hanh";
  });
  var chung=d.groups.filter(function(g){return g[0]==="Chung";})[0];
  if(!chung){ chung=["Chung",[],"file"]; d.groups.push(chung); }
  d.groups.forEach(function(g){
    g[1]=g[1].filter(function(it){
      return it[0]!=="cay-van-hanh"&&it[0]!=="luong-kin-van-hanh";
    });
  });
  chung[1].unshift(["cay-van-hanh","Cây vận hành Vitot","tree"],
    ["luong-kin-van-hanh","Luồng kín vận hành","route"]);
  TITLES[dk+":cay-van-hanh"]="Cây vận hành Vitot";
  TITLES[dk+":luong-kin-van-hanh"]="Luồng kín vận hành";
});
DEPTS.giamdoc.groups=DEPTS.admin.groups;
DEPTS.giamdoc.tabs=DEPTS.admin.tabs;
