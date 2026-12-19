"use strict";
ADMIN_FUNC_DESC["du-lieu-ket-noi"]="Lượt gọi Sheets/POS/Neon, hạn mức và điểm tốn truyền";
S["admin:nhan-su"].sub="Bảng nhân sự mọi bộ phận · PIN và Key POS mọi nhân sự · lọc, tìm không dấu, phân trang 30–50";
S["kho:nhap-hang"].sub="Nhập nhiều sản phẩm một phiếu · ĐVT tùy chỉnh · ảnh chụp/tải tùy chọn";
S["kho:xuat-hang"].sub="Xuất nhiều sản phẩm một phiếu · ảnh tùy chọn · chỉ Admin xóa phiếu kèm lý do";
S["sale:lich-lam"].sub="Đăng kí mới hiệu lực ngay · đổi ca đã đăng kí cần lý do chờ duyệt";
S["sale:cham-cong"].sub="Vào/Ra ca báo Đang ghi nhận ngay · giờ làm = ra ca − vào ca";

/* Trạng thái bổ sung v187 (reset demo về đúng mốc này) */
state.pinValues={}; state.keyLast={};
state.ktRoster.forEach(function(p,i){
  if(p.pin==="Đã đặt") state.pinValues[p.dept+"|"+p.name]=String(120000+((i*137)%880000)).slice(0,6);
  if(p.key==="Đã cài") state.keyLast[p.dept+"|"+p.name]=String(1000+((i*7919)%9000));
});
state.schedOpen=true;
state.calRegistered={};
[16,17,18,19,20,21].forEach(function(d){ state.calRegistered[calKey(2026,11,d)]=true; });
state.schedPending=[];
state.shipMonDetail=null; state.partnerOpen=""; state.dataPeriod="today"; state.dataOpen="";
state.attBusy=false;
/* Đăng nhập nằm ở Theo dõi thao tác, không nằm ở Thông báo */
state.activityLog.unshift(
  {actor:"Vũ Thùy Linh",dept:"Sale",action:"Đăng nhập app",detail:"Offline · điện thoại cá nhân",time:"08:01 hôm nay",badge:["Sale","blue"]},
  {actor:"June",dept:"Admin",action:"Đăng nhập app",detail:"Máy tính văn phòng",time:"07:58 hôm nay",badge:["Admin","blue"]});

function v187Person(arg){
  var p=String(arg||"").split("|");
  return state.ktRoster.filter(function(x){return x.dept===p[0]&&x.name===p[1];})[0]||null;
}
function v187KeyTxt(p){
  var last=state.keyLast[p.dept+"|"+p.name];
  return p.key==="Đã cài"?"Đã cài"+(last?" …"+last:""):"Chưa cài";
}
/* ----- 1. Admin Nhân sự dạng bảng + Key POS mọi bộ phận ----- */
function staffTableHTML(admin){
  var rows=state.ktRoster.map(function(p){
    var st=ktStatusOf(p), id=p.dept+"|"+p.name;
    var acts=[];
    if(admin){
      acts.push(["PIN","pin-view",id,"tinted","eye"]);
      acts.push([(p.key==="Đã cài"?"Sửa key":"Nhập key"),"key-pos",id,"gray","key"]);
    }
    acts.push(["Chi tiết "+p.name,"detail",p.name+"|Bộ phận:"+KT_DEPT_LBL[p.dept]+"|Vai trò:"+p.role+"|Trạng thái:"+st[0]+"|PIN:"+p.pin+"|Key POS:"+v187KeyTxt(p),"gray","eye","icon"]);
    return '<tr data-cat="'+p.dept+'" data-search="'+esc(p.name+" "+KT_DEPT_LBL[p.dept]+" "+p.role+" "+st[0]+" "+p.pin+" "+v187KeyTxt(p))+'">'
      +dtNameCell("Nhân viên",p.name,p.role)
      +dtCell("Bộ phận/Vai trò",pill(KT_DEPT_LBL[p.dept],KT_DEPT_TONE[p.dept])+'<span class="dt-sub">'+esc(p.role)+'</span>',"dt-left")
      +dtCell("Trạng thái",pill(st[0],st[1]),"dt-center")
      +dtCell("PIN",pill(p.pin,p.pin==="Đã đặt"?"green":"amber"),"dt-center")
      +dtCell("Key POS",pill(v187KeyTxt(p),p.key==="Đã cài"?"green":"grey"),"dt-center")
      +dtActsCell(acts)+'</tr>';
  }).join("");
  var filters=[["all","Tất cả"]].concat(Object.keys(KT_DEPT_LBL).map(function(k){return [k,KT_DEPT_LBL[k]];}));
  return '<div class="filter-row" role="group" aria-label="Lọc nhân sự theo bộ phận">'
    +filters.map(function(f,i){return '<button type="button" class="fchip" data-filter="'+f[0]+'" aria-pressed="'+(i===0)+'">'+esc(f[1])+'</button>';}).join("")+'</div>'
    +dtPanel("users","green",admin?"Nhân sự mọi bộ phận":"Nhân sự",
      pill(state.ktRoster.length+" người","grey"),
      listSearchHTML("Tìm nhân viên không dấu, ví dụ: le tuan son…")
      +dtPagedWrap(dtTable("Bảng nhân sự",
        [["Nhân viên","dt-left"],["Bộ phận/Vai trò","dt-left"],["Trạng thái","dt-center"],["PIN","dt-center"],["Key POS","dt-center"],["Thao tác"]],
        rows,
        '<tr>'+dtTotalName("người",state.ktRoster.length,"Cộng các dòng đang hiện sau lọc/tìm")
        +dtCell("Bộ phận/Vai trò","—","dt-left")+dtCell("Trạng thái","—","dt-center")
        +dtCell("PIN","—","dt-center")+dtCell("Key POS","—","dt-center")
        +dtCell("Thao tác","","dt-actions")+'</tr>'),
        "Bộ phận này chưa có nhân sự nào"));
}
CUSTOM.staffList=function(){ return staffTableHTML(true); };
CUSTOM.ktStaff=function(){ return staffTableHTML(false); };
/* ----- 2. Modal PIN: không ô PIN Admin, mắt hiện/che tự ẩn,
   Copy nhỏ, chỉ một nút Đóng ----- */
function openPinView(p){
  if(!p) return;
  var id=p.dept+"|"+p.name, val=state.pinValues[id]||"";
  if(!val||p.pin!=="Đã đặt"){
    openModal("PIN của "+p.name,KT_DEPT_LBL[p.dept]+" · "+p.role,
      '<div class="empty short"><b>Chưa đặt PIN</b><p>'+esc(p.name)+' chưa đặt PIN đăng nhập.</p></div>',
      "Cấp PIN tạm",function(){
        var temp=String(Math.floor(100000+Math.random()*900000));
        state.pinValues[id]=temp; p.pin="Đã đặt";
        pushActivity(MY_ADMIN,"Cấp PIN tạm cho "+p.name,"Dùng một lần, hết hạn 30 phút");
        closeModal(); toast("ok","Đã cấp PIN tạm cho "+p.name+" · dùng một lần, hết hạn 30 phút");
        renderPreservingScroll();
      });
    return;
  }
  openModal("PIN của "+p.name,KT_DEPT_LBL[p.dept]+" · "+p.role+" · PIN tự ẩn sau 5 giây khi hiện",
    '<div class="pin-big" id="pinBig" aria-label="PIN đang che">••••••</div>'
    +'<div class="pin-row">'
    +'<button type="button" class="btn tinted sm" id="pinEye">'+ic("eye","sm")+'<span class="btn-label">Hiện PIN</span></button>'
    +'<button type="button" class="btn gray sm" id="pinCopy">'+ic("copy","sm")+'<span class="btn-label">Copy</span></button>'
    +'</div>',"",null);
  var shown=false,timer=null;
  function setShown(v){
    shown=v;
    var el=$("pinBig"),btn=$("pinEye");
    if(el){ el.textContent=v?val:"••••••"; el.setAttribute("aria-label",v?"PIN đang hiện":"PIN đang che"); }
    if(btn) btn.querySelector(".btn-label").textContent=v?"Che PIN":"Hiện PIN";
    if(timer){ clearTimeout(timer); timer=null; }
    if(v) timer=setTimeout(function(){ setShown(false); },5000);
  }
  $("pinEye").addEventListener("click",function(){ setShown(!shown); });
  $("pinCopy").addEventListener("click",function(){
    function done(){ toast("ok","Đã sao chép PIN của "+p.name); }
    if(navigator.clipboard&&navigator.clipboard.writeText)
      navigator.clipboard.writeText(val).then(done,function(){ toast("err","Chưa sao chép được trên máy này"); });
    else toast("err","Chưa sao chép được trên máy này");
  });
}
/* Modal nhập Key POS: dạng che, Kiểm tra key / Lưu key,
   chỉ lưu 4 ký tự cuối, không hiện key đầy đủ ở đâu */
function openKeyPos(p){
  if(!p) return;
  var id=p.dept+"|"+p.name;
  openModal((p.key==="Đã cài"?"Sửa key POS":"Nhập key POS")+" · "+p.name,
    KT_DEPT_LBL[p.dept]+" · "+p.role+" · hiện tại: "+v187KeyTxt(p),
    '<div class="field" data-field="posKey"><label for="f_posKey">Key POS mới</label>'
    +'<div class="secret-wrap"><input id="f_posKey" type="password" autocomplete="off" placeholder="Dán key POS vào đây">'
    +'<button type="button" class="eye-btn" id="keyEye" aria-label="Hiện hoặc che key">'+ic("eye","sm")+'</button></div>'
    +'<span class="err-msg">Key chưa đúng, kiểm tra lại</span></div>'
    +'<p class="report-note">Key chỉ hiện dạng che. Sau khi lưu, bảng chỉ hiện Đã cài kèm 4 ký tự cuối.</p>'
    +'<div class="row-actions"><button type="button" class="btn tinted sm" id="keyCheck">'+ic("check","sm")+'<span class="btn-label">Kiểm tra key</span></button></div>',
    "Lưu key",function(){
      var v=($("f_posKey")||{}).value||"";
      if(v.trim().length<8){
        var w=document.querySelector('[data-field="posKey"]'); if(w) w.classList.add("invalid");
        toast("err","Key chưa đúng: cần ít nhất 8 ký tự, chưa lưu"); return;
      }
      p.key="Đã cài"; state.keyLast[id]=v.trim().slice(-4);
      pushActivity(MY_ADMIN,"Cài key POS cho "+p.name,KT_DEPT_LBL[p.dept]+" · chỉ hiện 4 ký tự cuối …"+state.keyLast[id]);
      closeModal();
      toast("ok","Đã lưu key POS cho "+p.name+" · Đã cài …"+state.keyLast[id]);
      renderPreservingScroll();
    });
  var cancel=$("modalCancel"); if(cancel) cancel.textContent="Hủy";
  $("keyEye").addEventListener("click",function(){
    var i=$("f_posKey"); i.type=i.type==="password"?"text":"password"; i.focus({preventScroll:true});
  });
  $("keyCheck").addEventListener("click",function(){
    var v=(($("f_posKey")||{}).value||"").trim();
    var w=document.querySelector('[data-field="posKey"]');
    if(v.length<8){ if(w) w.classList.add("invalid"); toast("err","Kiểm tra key: chưa đạt, key cần ít nhất 8 ký tự"); return; }
    if(w) w.classList.remove("invalid");
    toast("ok","Kiểm tra key đạt · key của "+p.name+" dùng được, bấm Lưu key để cài");
  });
}
/* Rà modal trùng nút: nút chính trùng Đóng/Hủy thì bỏ nút phụ */
var v187bOrigOpenModal=openModal;
openModal=function(title,sub,bodyHTML,okLabel,onOk){
  v187bOrigOpenModal(title,sub,bodyHTML,okLabel,onOk);
  if(okLabel==="Đóng"||okLabel==="Hủy"||okLabel==="Huỷ"){
    var c=$("modalCancel"); if(c) c.remove();
  }
};
/* ----- 5. Thông báo: chỉ tin bộ phận + phạt, Đã đọc tất cả,
   bỏ nút đọc từng thẻ, chưa đọc phân biệt màu ----- */
CUSTOM.notifications=function(){
  var list=commonNotifList(state.dept);
  var unread=list.filter(function(n){return n.unread;}).length;
  var tin=list.filter(function(n){return n.type==="tin";}).length;
  var phat=list.filter(function(n){return n.type==="phat";}).length;
  var h='<div class="common-tools"><span class="common-sum"><b>'+unread+' chưa đọc</b> · '+tin+' tin bộ phận · '+phat+' phạt</span>'
    +'<span class="row-actions">'
    +actBtn(["Nhắn bộ phận","common-notif-compose","","primary","megaphone"],true)
    +'<button type="button" class="btn gray sm" data-act="common-notif-readall"'+(unread?"":" disabled")+'>'+ic("check")
    +'<span class="btn-label">Đã đọc tất cả'+(unread?" ("+unread+")":"")+'</span></button></span></div>';
  h+=listSearchHTML("Tìm theo tên tài khoản, bộ phận gửi, nội dung…");
  h+='<div class="filter-row" role="group" aria-label="Lọc thông báo">'
    +[["all","Tất cả"],["tin","Tin bộ phận"],["phat","Phạt"]].map(function(f,i){
      return '<button type="button" class="fchip" data-filter="'+f[0]+'" aria-pressed="'+(i===0)+'">'+f[1]+'</button>';}).join("")+'</div>';
  h+='<div class="cards" data-paged data-filter="all">';
  list.forEach(function(n){
    var isPhat=n.type==="phat", acts="";
    if(!isPhat&&n.fromDept&&n.fromDept!==state.dept&&!(isAdminLike()&&isAdminLike(n.fromDept)))
      acts=actBtn(["Trả lời","common-notif-reply",n.fromDept,"tinted","megaphone"],true);
    h+='<div class="card item-card notif-card'+(n.unread?" unread":"")+'" data-cat="'+esc(n.type)+'" data-search="'
      +esc((n.from||"")+" "+n.t+" "+n.s)+'"><div class="notif-top">'
      +'<span class="chip '+(isPhat?"red":"green")+'">'+ic(isPhat?"alert":"bell")+'</span>'
      +'<div class="r-main"><h4>'+esc(n.t)+(n.unread?' '+pill("Chưa đọc","blue"):"")+'</h4>'
      +'<div class="c-sub">'+esc(n.s)+'</div>'
      +'<div class="notif-meta">'+pill(isPhat?"Phạt":"Tin bộ phận",isPhat?"red":"blue")
      +'<span>'+esc(n.from||"")+(n.time?" · "+esc(n.time):"")+'</span></div></div></div>'
      +(acts?'<div class="row-actions">'+acts+'</div>':"")+'</div>';
  });
  return h+'<div class="empty short" data-empty hidden><span class="chip grey">'+ic("bell")
    +'</span><b>Chưa có thông báo</b><p>Mục này đang trống.</p></div></div>';
};
/* ----- 3. Lịch/Chấm công ----- */
function schedBannerHTML(){
  var open=state.schedOpen;
  var pend=state.schedPending.length;
  return '<div class="sched-banner'+(open?"":" locked")+'"><div class="sb-main">'
    +'<b>'+(open?"Đăng kí lịch đang mở":"Đăng kí lịch đang khóa")+'</b>'
    +(open?(pend?'<span>'+pend+" yêu cầu đổi đang chờ duyệt</span>":"")
      :'<span>Cần đổi lịch thì báo quản lí/HCNS</span>')+'</div>'
    +'<button type="button" class="btn gray sm" data-act="sched-toggle"><span class="btn-label">'
    +(open?"Thử khóa":"Thử mở")+'</span></button></div>';
}
var v187bOrigMySchedule=CUSTOM.mySchedule;
CUSTOM.mySchedule=function(){ var b=schedBannerHTML(); return b+v187bOrigMySchedule().split(b).join(""); };
var v187bOrigMyAttendance=CUSTOM.myAttendance;
CUSTOM.myAttendance=function(){ var b=schedBannerHTML(); return b+v187bOrigMyAttendance().split(b).join(""); };
var v187bOrigCommonAtt=CUSTOM.commonAtt;
CUSTOM.commonAtt=function(){
  var b=schedBannerHTML(), h=v187bOrigCommonAtt().split(b).join("");
  return b+h+(h.indexOf("week-table")>=0?"":weekTableHTML(commonAttDept()));
};
/* Bảng tuần mọi bộ phận: ô trống = ca chuẩn, ngoại lệ P/Đ/S/C */
function weekCodeOf(p,i){
  var seed=seedFromText(p.name)+i*13;
  if(p.name==="Hà Thị Kim"&&i===0) return "P";
  if(seed%17===0) return "P";
  if(seed%13===0) return "Đ";
  if(p.dept==="kho"&&i%3===1) return "S";
  if(p.dept==="kho"&&i%3===2) return "C";
  if(p.dept==="ship"&&i===5) return "S";
  return "";
}
function weekTableHTML(deptFilter){
  var dow=["T2","T3","T4","T5","T6","T7","CN"];
  var dates=["15/12","16/12","17/12","18/12","19/12","20/12","21/12"];
  var list=state.ktRoster.filter(function(p){return !deptFilter||deptFilter==="all"||p.dept===deptFilter;});
  var h='<div class="panel"><div class="panel-head"><span class="chip blue">'+ic("cal")
    +'</span><h3>Lịch làm việc '+(deptFilter&&deptFilter!=="all"?esc(KT_DEPT_LBL[deptFilter]||deptFilter):"mọi bộ phận")
    +' · tuần 15/12–21/12/2026</h3>'+pill(list.length+" người","grey")+'</div>'
    +'<div class="cal-legend" style="margin-bottom:8px">'
    +'<span class="lg"><span class="wk-code">P</span> Nghỉ phép</span>'
    +'<span class="lg"><span class="wk-code">Đ</span> Nghỉ đột xuất</span>'
    +'<span class="lg"><span class="wk-code">S</span> Chỉ ca sáng</span>'
    +'<span class="lg"><span class="wk-code">C</span> Chỉ ca chiều</span>'
    +'<span class="lg">Nghỉ</span>'
    +'</div>'
    +'<table class="week-table" aria-label="Lịch làm việc tuần 15 đến 21 tháng 12"><thead><tr>'
    +'<th class="wk-name" scope="col">Nhân viên · bộ phận</th>'
    +dates.map(function(d,i){return '<th scope="col"'+(i===0?' class="today"':"")+'>'+dow[i]+'<br>'+d+(i===0?"<br>Hôm nay":"")+'</th>';}).join("")
    +'</tr></thead><tbody>';
  list.forEach(function(p){
    h+='<tr><td class="wk-name"><b>'+esc(p.name)+'</b><span>'+esc((KT_DEPT_LBL[p.dept]||p.dept)+" · "+p.role+" · "+(p.mode||"Offline"))+'</span></td>'
      +dates.map(function(d,i){
        var code=i===6?"":weekCodeOf(p,i);
        var time=code?"":"08:30–18:00";
        var lbl=i===6?"Nghỉ":code==="P"?"P Nghỉ phép":code==="Đ"?"Đ Nghỉ đột xuất":code==="S"?"S Chỉ ca sáng":code==="C"?"C Chỉ ca chiều":"Ca chuẩn · "+time;
        return '<td class="wk-cell'+(code?" wk-exc":i===6?" wk-off":" wk-std")+(i===0?" today":"")+'" aria-label="'+esc(p.name+" "+dow[i]+" "+d+": "+lbl)+'">'
          +(i===6?'<span class="wk-time">Nghỉ</span>'
            :code?'<span class="wk-code shift-code '+(code==="P"?"p":code==="Đ"?"d":code==="S"?"s":"c")+'">'+code+'</span><span class="wk-time">'+(time||lbl.slice(2))+'</span>'
            :'<span class="wk-time">'+time+'</span>')+'</td>';
      }).join("")+'</tr>';
  });
  h+='</tbody><tfoot><tr><td class="wk-name"><b>TỔNG · '+list.length+' người</b><span>Ngoại lệ theo ngày</span></td>'
    +dates.map(function(d,i){
      var n=list.filter(function(p){return weekCodeOf(p,i);}).length;
      return '<td>'+n+' ngoại lệ</td>';
    }).join("")+'</tr></tfoot></table></div>';
  return h;
}
CUSTOM.ktWeek=function(){
  var dept=state.ktWeekDept||"all";
  var chips='<div class="filter-row" role="group" aria-label="Lọc lịch theo bộ phận">'
    +[["all","Tất cả bộ phận"]].concat(Object.keys(KT_DEPT_LBL).map(function(k){return [k,KT_DEPT_LBL[k]];}))
      .map(function(f){return '<button type="button" class="fchip" data-act="kt-week-dept" data-arg="'+f[0]
        +'" aria-pressed="'+(dept===f[0])+'">'+esc(f[1])+'</button>';}).join("")+'</div>';
  return schedBannerHTML()+chips+weekTableHTML(dept);
};
/* Đăng kí mới hiệu lực ngay; đổi đã đăng kí cần lý do chờ duyệt */
openCalDay=function(y,m,d){
  var cur=calMode(y,m,d), key=calKey(y,m,d);
  var dowTxt=["Chủ nhật","Thứ 2","Thứ 3","Thứ 4","Thứ 5","Thứ 6","Thứ 7"][new Date(y,m,d).getDay()];
  var isPast=new Date(y,m,d)<new Date(CAL_TODAY.y,CAL_TODAY.m,CAL_TODAY.d);
  if(isPast){
    openModal(dowTxt+" · "+calFmt(y,m,d),"Ngày đã qua, không sửa đăng ký được",
      '<div class="d-row"><span>Hình thức đã đăng ký</span><b>'+CAL_MODES[cur][0]+'</b></div>',"",null);
    return;
  }
  if(!state.schedOpen){
    toast("err","Lịch đã khóa, liên hệ quản lí");
    return;
  }
  var registered=!!state.calRegistered[key];
  openModal(dowTxt+" · "+calFmt(y,m,d),
    registered?"Đã đăng kí ngày này · đổi hình thức cần lý do, chờ duyệt":"Đăng kí mới · hiệu lực ngay",
    '<div class="rows">'+Object.keys(CAL_MODES).map(function(k){
      return '<div class="row"><div class="r-main"><b>'+CAL_MODES[k][0]+'</b><span>'
        +(k===cur?"Đang đăng ký ngày này":registered?"Đổi sang hình thức này cần lý do":"Bấm để đăng kí, hiệu lực ngay")
        +'</span></div><button type="button" class="btn '+(k===cur?"primary":"tinted")
        +' sm" data-v187-cal-mode="'+k+'" data-cal-date="'+y+'|'+m+'|'+d+'">'
        +(k===cur?"Đang chọn":"Chọn")+'</button></div>';
    }).join("")+'</div>',"",null);
};
document.addEventListener("click",function(e){
  var b=e.target.closest?e.target.closest("[data-v187-cal-mode]"):null;
  if(!b||e.__v187cal) return; e.__v187cal=true;
  e.preventDefault(); e.stopPropagation();
  var dp=b.getAttribute("data-cal-date").split("|");
  var y=+dp[0],m=+dp[1],d=+dp[2],key=calKey(y,m,d),mode=b.getAttribute("data-v187-cal-mode");
  if(mode===calMode(y,m,d)){ closeModal(); return; }
  if(!state.calRegistered[key]){
    state.calModes[key]=mode; state.calRegistered[key]=true;
    if(d>=15&&d<=21&&state.scheduleWeek[MY_SALE]) state.scheduleWeek[MY_SALE][d-15]=mode;
    pushActivity(MY_SALE,"Đăng ký lịch "+calFmt(y,m,d),CAL_MODES[mode][0]+" · hiệu lực ngay");
    closeModal();
    toast("ok",MY_SALE+" đã đăng ký "+calFmt(y,m,d)+": "+CAL_MODES[mode][0]+" · hiệu lực ngay");
    renderPreservingScroll(); return;
  }
  openModal("Đổi hình thức "+calFmt(y,m,d),
    "Ngày này đã đăng kí "+CAL_MODES[calMode(y,m,d)][0]+" · đổi sang "+CAL_MODES[mode][0]+" cần lý do, chờ duyệt",
    fieldHTML(["reason","Lý do đổi hình thức (cần nhập)","textarea","","Ví dụ: việc gia đình, xin đổi sang Online",1]),
    "Gửi chờ duyệt",function(){
      var v=readForm([["reason","Lý do","textarea","","",1]]);
      if(!v){ toast("err","Chưa nhập lý do đổi hình thức"); return; }
      state.schedPending.push({who:MY_SALE,day:calFmt(y,m,d),from:CAL_MODES[calMode(y,m,d)][0],to:CAL_MODES[mode][0],reason:v.reason});
      pushNotif("admin","tin",MY_SALE+" xin đổi lịch "+calFmt(y,m,d),
        CAL_MODES[calMode(y,m,d)][0]+" → "+CAL_MODES[mode][0]+" · lý do: "+v.reason+" · chờ duyệt");
      pushActivity(MY_SALE,"Xin đổi lịch "+calFmt(y,m,d),CAL_MODES[mode][0]+" · chờ duyệt · "+v.reason);
      closeModal();
      toast("ok","Đã gửi yêu cầu đổi lịch "+calFmt(y,m,d)+" · chờ duyệt, lịch hiện tại chưa đổi");
      renderPreservingScroll();
    });
},true);
/* Vào/Ra ca: báo Đang ghi nhận ngay, lỗi rõ */
function attBusy(btn,txt,done){
  if(state.attBusy){ toast("err","Đang ghi nhận, chờ một chút rồi bấm lại"); return; }
  state.attBusy=true;
  var old=btn?btn.innerHTML:"";
  if(btn){ btn.disabled=true; btn.innerHTML='<span class="btn-label">'+esc(txt)+'</span>'; }
  setTimeout(function(){
    state.attBusy=false;
    if(btn&&btn.isConnected){ btn.disabled=false; btn.innerHTML=old; }
    done();
  },650);
}


/* ----- 4. Cài đặt Kết nối 8 cổng nhập thủ công ----- */
connCard=function(c,overview){
  var st=connStatus(c), maxPct=connMaxPct(c);
  var h='<article class="conn-card set-item" data-conn-card="'+esc(c.id)+'">'
    +'<div class="conn-head"><div class="conn-title"><b>'+esc(c.name)+'</b>'
    +'<span class="pill grey">'+esc(c.type)+'</span></div>'+connStatusPill(c)
    +(!overview&&maxPct>=90?pill("Gần hết hạn mức","red"):!overview&&maxPct>=70?pill("Sắp chạm hạn mức","amber"):"")
    +'</div><p class="conn-dept">Phục vụ: <b>'+esc(c.dept||"Toàn hệ thống")+'</b> · '+esc(c.note||"")+'</p>';
  if(overview){
    if(c.quota&&c.quota.length)
      h+='<div class="conn-meta">Hạn mức tháng: <b>'+(maxPct>=90?"gần hết":maxPct>=70?"sắp chạm":"bình thường")+'</b> · chi tiết chỉ Admin thấy</div>';
  }else if(c.quota&&c.quota.length){
    h+=c.quota.map(function(q){
      var pct=connQuotaPct(q),tone=connTone(pct);
      return '<div class="conn-q"><div class="conn-q-top"><span>'+esc(q.label)+'</span><b>'
        +fmtQuotaNum(q.used)+'/'+fmtQuotaNum(q.limit)+' '+esc(q.unit)+' · '+pct+'%</b></div>'
        +'<div class="conn-bar" role="progressbar" aria-label="Hạn mức '+esc(q.label)+' của '+esc(c.name)
        +'" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+pct+'"><i class="'+tone
        +'" style="width:'+Math.min(pct,100)+'%"></i></div></div>';
    }).join("");
  }
  h+='<div class="conn-meta">'+esc(c.lastKind||"kiểm tra")+' gần nhất '+esc(c.last||"—")
    +(!overview?'<br>Khóa kết nối: <span class="conn-masked">'+esc(c.masked||"•••• đã cấu hình")+'</span>':"")+'</div>';
  if(!overview){
    h+='<div class="conn-foot">'
      +'<button type="button" class="btn gray sm" data-act="conn-edit" data-arg="'+esc(c.id)
      +'" aria-label="Sửa cấu hình cổng '+esc(c.name)+'">'+ic("edit","sm")+'<span class="btn-label">Sửa</span></button>'
      +actBtn(["Kiểm tra kết nối","settings-conn",c.id,st==="error"?"tinted":"gray","refresh"],true)
      +'</div>';
  }
  return h+'</article>';
};
connCardsHTML=function(overview){
  var neon=state.connections.filter(function(c){return c.type==="Cơ sở dữ liệu Neon";});
  var rest=state.connections.filter(function(c){return c.type!=="Cơ sở dữ liệu Neon";});
  var h='<p class="set-note set-item">'+(overview
    ?"Tổng quan trạng thái 8 cổng kết nối. Chi tiết hạn mức, khóa kết nối và sửa cấu hình chỉ Admin thấy đầy đủ."
    :"8 cổng nhập thủ công · vàng từ 70%, đỏ từ 90% hạn mức tháng. Khóa chỉ hiện dạng che •••• đã cấu hình, không hiện đầy đủ.")+'</p>';
  if(neon.length) h+=setSub("Cơ sở dữ liệu Neon · 4 dự án một tài khoản")
    +'<div class="conn-grid">'+neon.map(function(c){return connCard(c,overview);}).join("")+'</div>';
  if(rest.length) h+=setSub("Cổng ngoài & dự phòng")
    +'<div class="conn-grid">'+rest.map(function(c){return connCard(c,overview);}).join("")+'</div>';
  return h;
};
function connSecretLabel(c){
  if(!c) return "Khóa kết nối";
  if(c.type==="Cơ sở dữ liệu Neon") return "Chuỗi kết nối Neon";
  if(c.id==="pos") return "API key POS Pancake";
  if(c.id==="sheets") return "Khóa Google Sheets";
  if(c.id==="drive") return "Khóa Google Drive";
  if(c.id==="oracle") return "Khóa Oracle (chờ hỗ trợ)";
  return "Khóa kết nối";
}
openConnForm=function(c){
  if(!c){ toast("err","8 cổng đã cố định, bấm Sửa ở từng cổng để nhập thủ công"); return; }
  var isOracle=c.id==="oracle";
  var body='<div class="conn-conseq"><b>Đối tượng:</b> '+esc(c.name)+' · phục vụ '+esc(c.dept||"Toàn hệ thống")
    +'<br><b>Hiện tại:</b> '+(connStatus(c)==="run"?"đang chạy":connStatus(c)==="wait"?"đang chờ hỗ trợ":"lỗi kết nối")
    +' · khóa <span class="conn-masked">'+esc(c.masked||"•••• đã cấu hình")+'</span>'
    +'<br>Đổi khóa xong bấm Kiểm tra kết nối để xác nhận. Dữ liệu hiện có không bị xóa.</div>'
    +'<div class="field" data-field="connSecret"><label for="f_connSecret">'+esc(connSecretLabel(c))+'</label>'
    +'<div class="secret-wrap"><input id="f_connSecret" type="password" autocomplete="off" placeholder="'
    +(isOracle?"Chờ tài khoản Oracle, chưa nhập được":"Để trống nếu giữ khóa hiện tại")+'"'+(isOracle?" disabled":"")+'>'
    +'<button type="button" class="eye-btn" id="connEye" aria-label="Hiện hoặc che khóa"'+(isOracle?" disabled":"")+'>'+ic("eye","sm")+'</button></div>'
    +'<span class="err-msg">Khóa chưa đúng, kiểm tra lại</span></div>'
    +(c.id==="pos"?fieldHTML(["connShop","Mã cửa hàng POS","text","VITOT FOOD","",0]):"")
    +fieldHTML(["connNote","Ghi chú","text",c.note||"","Cổng này dùng để làm gì",0]);
  openModal("Sửa kết nối "+c.name,
    c.name+" · "+(connStatus(c)==="run"?"đang chạy":connStatus(c)==="wait"?"đang chờ hỗ trợ":"lỗi kết nối"),
    body,"Lưu",function(){
      var secret=(($("f_connSecret")||{}).value||"").trim();
      if(isOracle){ toast("err","Oracle đang chờ hỗ trợ, chưa lưu được khóa"); return; }
      if(secret&&secret.length<8){
        var w=document.querySelector('[data-field="connSecret"]'); if(w) w.classList.add("invalid");
        toast("err","Khóa chưa đúng: cần ít nhất 8 ký tự, chưa lưu"); return;
      }
      if(secret) c.masked="•••• đã cấu hình";
      var noteEl=$("f_connNote"); if(noteEl) c.note=noteEl.value.trim();
      c.last=nowTime()+" hôm nay"; c.lastKind="kiểm tra";
      if(secret&&c.status==="error") c.status="run";
      pushActivity(MY_ADMIN,"Sửa cấu hình cổng kết nối "+c.name,
        "Phục vụ "+c.dept+" · "+(secret?"đã thay khóa (không ghi giá trị)":"giữ khóa hiện tại"));
      closeModal();
      toast("ok","Đã lưu cấu hình "+c.name+" · bấm Kiểm tra kết nối để xác nhận");
      renderPreservingScroll();
    });
  var cancel=$("modalCancel"); if(cancel) cancel.textContent="Hủy";
  var foot=$("modalFoot"), ok=$("modalOk");
  if(foot&&ok){
    var check=document.createElement("button");
    check.type="button"; check.className="btn tinted"; check.id="connCheckBtn";
    check.innerHTML=ic("refresh","sm")+'<span class="btn-label">Kiểm tra kết nối</span>';
    foot.insertBefore(check,ok);
    check.addEventListener("click",function(){
      var secret=(($("f_connSecret")||{}).value||"").trim();
      check.disabled=true; check.querySelector(".btn-label").textContent="Đang kiểm tra…";
      setTimeout(function(){
        check.disabled=false; check.querySelector(".btn-label").textContent="Kiểm tra kết nối";
        if(isOracle){ toast("err","Kiểm tra Oracle: chưa đạt · đang chờ hỗ trợ 261216-000770"); return; }
        if(secret&&secret.length<8){
          var w=document.querySelector('[data-field="connSecret"]'); if(w) w.classList.add("invalid");
          toast("err","Kiểm tra "+c.name+": chưa đạt · khóa cần ít nhất 8 ký tự"); return;
        }
        if(c.status==="error"&&!secret){
          toast("err","Kiểm tra "+c.name+": chưa đạt · khóa hiện tại lỗi, nhập khóa mới rồi kiểm tra lại"); return;
        }
        toast("ok","Kiểm tra "+c.name+": đạt · kết nối đang chạy");
      },600);
    });
  }
  var eye=$("connEye");
  if(eye) eye.addEventListener("click",function(){
    var i=$("f_connSecret"); if(!i||i.disabled) return;
    i.type=i.type==="password"?"text":"password"; i.focus({preventScroll:true});
  });
};
function checkConnCard(c,btn){
  if(!c) return;
  var label=btn?btn.querySelector(".btn-label"):null, old=label?label.textContent:"";
  if(btn){ btn.disabled=true; if(label) label.textContent="Đang kiểm tra…"; }
  setTimeout(function(){
    if(btn&&btn.isConnected){ btn.disabled=false; if(label) label.textContent=old; }
    c.last=nowTime()+" hôm nay"; c.lastKind="kiểm tra";
    if(c.id==="oracle") toast("err","Oracle chưa đạt · đang chờ hỗ trợ 261216-000770");
    else if(connStatus(c)==="error") toast("err",c.name+" chưa đạt · lỗi kết nối, bấm Sửa nhập khóa mới");
    else toast("ok",c.name+" đạt · đang chạy · kiểm tra lúc "+c.last);
    pushActivity(MY_ADMIN,"Kiểm tra cổng kết nối "+c.name,connStatus(c)==="run"?"Đạt":"Chưa đạt");
    renderPreservingScroll();
  },600);
}
/* ----- 6. Quét Ship/Kho ----- */
function scanBeep(){
  try{
    var AC=window.AudioContext||window.webkitAudioContext;
    if(!AC) return;
    var ctx=scanBeep.ctx||(scanBeep.ctx=new AC());
    if(ctx.resume) ctx.resume();
    [0,180].forEach(function(off){
      var o=ctx.createOscillator(),g=ctx.createGain();
      o.frequency.value=1320; g.gain.value=0.08;
      o.connect(g); g.connect(ctx.destination);
      o.start(ctx.currentTime+off/1000); o.stop(ctx.currentTime+off/1000+0.09);
    });
  }catch(e){}
  if(navigator.vibrate) navigator.vibrate([60,40,60]);
}
openScan=function(dept){
  var isKho=dept==="kho", isShip=dept==="ship";
  var hint=isKho?"Quét mã hàng/phiếu để thêm vào phiên đối soát · không trừ kho lúc quét"
    :isShip?"Quét mã đơn để nhận ngay · bíp + rung, nút kết quả hiện ngay, không cần chụp ảnh"
    :"Nhập mã đơn cần tra cứu";
  openModal(isShip?"Quét mã nhận hàng":isKho?"Quét mã đối soát kho":"Quét mã đơn",hint,
    '<div class="scan-frame" id="scanFrame"><span class="scan-line"></span>'
    +'<div class="scan-txt">'+(isKho?"Đưa mã hàng vào khung ngang":"Đưa mã đơn vào khung ngang")+'</div></div>'
    +'<div class="scan-tools">'
    +'<button type="button" class="btn gray sm" id="scanTorch">'+ic("bulb","sm")+'<span class="btn-label">Đèn pin</span></button>'
    +'<button type="button" class="btn gray sm" id="scanZoom">'+ic("search","sm")+'<span class="btn-label">Phóng to</span></button>'
    +'<button type="button" class="btn gray sm" id="scanCam">'+ic("camera","sm")+'<span class="btn-label">Mở camera</span></button></div>'
    +'<div class="scan-err" id="scanErr" role="alert"></div>'
    +fieldHTML(["code",isKho?"Hoặc nhập tay mã hàng / mã phiếu":"Hoặc nhập tay mã đơn","text","",isKho?"Ví dụ: CUA-Y8 hoặc PC-1042":"Ví dụ: 251102",1]),
    isKho?"Thêm vào phiên":"Quét / Tra cứu",function(){
      var v=readForm([["code","Mã","text","","",1]]);
      if(!v){ toast("err","Chưa nhập mã, nhập tay mã rồi bấm lại"); return; }
      var raw=v.code.trim();
      if(isKho){
        var ticket=state.weighTickets.filter(function(x){return x.id.toUpperCase()===raw.toUpperCase();})[0];
        closeModal(); state.dept="kho"; syncDeptSeg();
        if(ticket){
          state.screen="phieu-can"; scanBeep(); renderScreen();
          toast("ok",MY_KHO+" đã quét phiếu cân "+ticket.id+" · Sale "+ticket.sale+" tạo phiếu");
          return;
        }
        state.recon.matchedCount=(state.recon.matchedCount||0)+1;
        state.recon.matched.unshift({prod:raw.toUpperCase(),qty:1,unit:"dòng",order:"Quét tay"});
        state.screen="doi-soat"; scanBeep(); renderScreen();
        pushActivity(MY_KHO,"Quét mã "+raw.toUpperCase()+" vào phiên đối soát","Chưa trừ kho, Kho chốt phiên mới trừ");
        toast("ok","Đã thêm "+raw.toUpperCase()+" vào phiên đối soát · chưa trừ kho, chốt phiên mới trừ");
        return;
      }
      var code="#"+raw.replace(/^#/,"").trim(), o=findOrder(code);
      closeModal();
      if(!o){
        toast("err","Không tìm thấy đơn "+code+". Chưa thực hiện được, đã báo Admin");
        reportToAdmin(DEPTS[dept].user+" quét mã không tìm thấy đơn "+code); return;
      }
      if(isShip){
        if(o.posStatus){
          state.shipTab="mine"; state.dept="ship"; state.screen="don-cua-toi"; syncDeptSeg();
          renderScreen(); openPosBlocked(o); return;
        }
        if(o.stage==="done"){ toast("err","Đơn "+code+" đã có kết quả "+o.result); return; }
        if(o.ship&&o.ship!==MY_SHIP){
          toast("err","Đơn "+code+" đã gán cho "+o.ship+". Chưa thực hiện được, đã báo Admin");
          reportToAdmin(MY_SHIP+" quét đơn "+code+" đã gán cho "+o.ship); return;
        }
        scanBeep();
        if(o.stage!=="sent"){ holdShipOrder(o,true); return; }
        state.shipTab="mine"; state.dept="ship"; state.screen="don-cua-toi"; syncDeptSeg();
        toast("ok","Đã mở đơn "+code); renderScreen(); return;
      }
      openDetail(code+"|Trạng thái:"+stageLabel(o)+"|Khách:"+o.cust+" · "+o.phone
        +"|COD:"+fmtMoney(o.stage==="done"?(o.codCollected||0):o.cod)
        +(o.ship?"|Ship:"+o.ship:"|Ship:Chưa gán"));
    });
  var frame=$("scanFrame");
  $("scanTorch").addEventListener("click",function(){
    frame.classList.toggle("torch");
    toast("ok",frame.classList.contains("torch")?"Đã bật đèn pin":"Đã tắt đèn pin");
  });
  $("scanZoom").addEventListener("click",function(){
    frame.classList.toggle("zoomed");
    toast("ok",frame.classList.contains("zoomed")?"Đã phóng to khung quét":"Đã về khung quét thường");
  });
  $("scanCam").addEventListener("click",function(){
    var err=$("scanErr");
    function fail(msg){
      err.textContent=msg+" Nhập tay mã ở ô dưới để tiếp tục.";
      err.classList.add("on");
      var i=$("f_code"); if(i) i.focus({preventScroll:true});
    }
    if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){
      fail("Camera chưa mở được trên máy này."); return;
    }
    navigator.mediaDevices.getUserMedia({video:{facingMode:"environment"}}).then(function(stream){
      stream.getTracks().forEach(function(t){t.stop();});
      err.classList.remove("on");
      toast("ok","Camera mở được · đưa mã vào khung ngang hoặc nhập tay mã");
    }).catch(function(){ fail("Chưa được cấp quyền camera hoặc camera đang bận."); });
  });
};
/* ----- 7. Đăng nhập/PIN + 5. Màn khóa định vị ----- */
var loginTries=5;
