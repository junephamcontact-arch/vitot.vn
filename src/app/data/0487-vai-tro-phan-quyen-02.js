"use strict";
/* ============================================================
   02 · VAI TRÒ & PHÂN QUYỀN — CHỈ GIAO DIỆN/ÁNH XẠ HIỂN THỊ
   (June chốt 01/01/2027: không chạm vận hành luồng hiện tại)
   - Chỉ thay cách trình bày panel mục 02 cho Admin.
   - Dùng dữ liệu đã có trong trang: staffList, departments,
     settingsDraft().permLevels, PERM_STD/permLevelOf.
   - KHÔNG gọi API, KHÔNG ghi dữ liệu quyền, KHÔNG đổi menu
     nhân viên, KHÔNG mở backend đóng băng v6.010127.34.
   - Khối điều chỉnh mức quyền cũ được giữ nguyên ở dưới,
     gồm chọn Quản lí/Nhân viên, Về chuẩn và Lưu phân quyền.
   - Ma trận là ánh xạ hiển thị: quyền thật hiện tại chỉ tách
     Xem/Thao tác theo chức năng; Tạo/Sửa/Xóa/Duyệt/Xuất chưa
     tách hiệu lực riêng nên ô ghi rõ Theo chức năng.
   - Giám sát độc lập là mẫu đích chưa áp dụng, không cấp
     quyền cho bất kỳ tài khoản nào.
   ============================================================ */
(function(){
  if(window.__vitotPerm02Installed)return;
  window.__vitotPerm02Installed=true;
  var selectedTemplate="admin";
  var selectedPerson="";

  var TEMPLATES=[
    {id:"admin",name:"Admin",sub:"Toàn quyền hệ thống",state:"Đang áp dụng",tone:"blue"},
    {id:"director",name:"Ban lãnh đạo",sub:"Giám đốc · xem toàn hệ thống",state:"Đang áp dụng",tone:"green"},
    {id:"manager",name:"Quản lí bộ phận",sub:"Quản lí việc và người trong bộ phận",state:"Đang áp dụng",tone:"green"},
    {id:"staff",name:"Nhân viên",sub:"Việc được giao · đúng bộ phận",state:"Đang áp dụng",tone:"grey"},
    {id:"supervisor",name:"Giám sát độc lập",sub:"Chỉ xem · báo cáo ngoại lệ",state:"Mẫu đích · chưa áp dụng",tone:"amber"}
  ];
  /* Giá trị: yes=Có, part=Theo chức năng/phạm vi, no=Không,
     lock=Khóa cứng. Đây là nhãn hiển thị, không phải công tắc. */
  var ROWS=[
    {name:"Tổng quan & báo cáo",scope:{
      admin:"Toàn hệ thống",director:"Toàn hệ thống",manager:"Bộ phận mình",
      staff:"Việc của mình",supervisor:"Toàn hệ thống · chỉ xem"},
     values:{admin:["yes","part","part","part","part","yes"],
       director:["yes","part","part","part","part","part"],
       manager:["yes","part","part","part","yes","yes"],
       staff:["yes","yes","part","part","no","part"],
       supervisor:["yes","no","no","no","no","part"]}},
    {name:"Sale & khách hàng",scope:{
      admin:"Toàn hệ thống",director:"Toàn hệ thống",manager:"Đội Sale",
      staff:"Khách/việc được giao",supervisor:"Toàn hệ thống · chỉ xem"},
     values:{admin:["yes","yes","yes","part","yes","yes"],
       director:["yes","part","part","part","part","part"],
       manager:["yes","yes","yes","part","yes","yes"],
       staff:["yes","yes","yes","part","no","part"],
       supervisor:["yes","no","no","no","no","part"]}},
    {name:"Kho · phiếu cân · chế biến",scope:{
      admin:"Số liệu & kiểm soát",director:"Số liệu & kiểm soát",manager:"Kho của mình",
      staff:"Phiếu/việc được giao",supervisor:"Toàn hệ thống · chỉ xem"},
     values:{admin:["yes","part","part","part","yes","yes"],
       director:["yes","part","part","part","part","part"],
       manager:["yes","yes","yes","part","yes","yes"],
       staff:["yes","yes","part","part","no","part"],
       supervisor:["yes","no","no","no","no","part"]}},
    {name:"Vận đơn · Ship · Thu ngân",scope:{
      admin:"Toàn hệ thống",director:"Toàn hệ thống",manager:"Tuyến/đội của mình",
      staff:"Đơn của mình",supervisor:"Toàn hệ thống · chỉ xem"},
     values:{admin:["yes","yes","yes","part","yes","yes"],
       director:["yes","part","part","part","part","part"],
       manager:["yes","yes","yes","part","yes","yes"],
       staff:["yes","part","part","part","no","part"],
       supervisor:["yes","no","no","no","no","part"]}},
    {name:"HCNS · lịch · chấm công",scope:{
      admin:"Toàn công ty",director:"Toàn công ty",manager:"Bộ phận mình",
      staff:"Của mình",supervisor:"Toàn công ty · chỉ xem"},
     values:{admin:["yes","yes","yes","part","yes","yes"],
       director:["yes","part","part","part","part","part"],
       manager:["yes","yes","yes","part","yes","yes"],
       staff:["yes","yes","part","part","no","part"],
       supervisor:["yes","no","no","no","no","part"]}},
    {name:"Kế toán & đối soát",scope:{
      admin:"Toàn hệ thống",director:"Toàn hệ thống",manager:"Phần việc bộ phận",
      staff:"Chứng từ được giao",supervisor:"Toàn hệ thống · chỉ xem"},
     values:{admin:["yes","yes","yes","part","yes","yes"],
       director:["yes","part","part","part","part","part"],
       manager:["yes","part","part","part","part","yes"],
       staff:["yes","part","part","part","no","part"],
       supervisor:["yes","no","no","no","no","part"]}},
    {name:"Marketing Ads & Shopee",scope:{
      admin:"Toàn hệ thống",director:"Toàn hệ thống",manager:"Kênh của mình",
      staff:"Việc được giao",supervisor:"Toàn hệ thống · chỉ xem"},
     values:{admin:["yes","yes","yes","part","yes","yes"],
       director:["yes","part","part","part","part","part"],
       manager:["yes","yes","yes","part","yes","yes"],
       staff:["yes","yes","part","part","no","part"],
       supervisor:["yes","no","no","no","no","part"]}},
    {name:"Cấu hình hệ thống",scope:{
      admin:"Chỉ Admin",director:"Khóa",manager:"Khóa",
      staff:"Khóa",supervisor:"Khóa"},
     values:{admin:["yes","yes","yes","yes","yes","yes"],
       director:["lock","lock","lock","lock","lock","lock"],
       manager:["lock","lock","lock","lock","lock","lock"],
       staff:["lock","lock","lock","lock","lock","lock"],
       supervisor:["lock","lock","lock","lock","lock","lock"]}},
    {name:"Vai trò & phân quyền",scope:{
      admin:"Chỉ Admin",director:"Khóa",manager:"Khóa",
      staff:"Khóa",supervisor:"Khóa"},
     values:{admin:["yes","yes","yes","yes","yes","yes"],
       director:["lock","lock","lock","lock","lock","lock"],
       manager:["lock","lock","lock","lock","lock","lock"],
       staff:["lock","lock","lock","lock","lock","lock"],
       supervisor:["lock","lock","lock","lock","lock","lock"]}}
  ];
  var ACTIONS=["Xem","Tạo","Sửa","Xóa","Duyệt","Xuất"];
  var MARK={
    yes:["●","Có"],part:["◐","Theo chức năng"],
    no:["—","Không"],lock:["🔒","Khóa"]
  };

  function staff(){ return Array.isArray(state.staffList)?state.staffList:[]; }
  function levels(){
    try{return settingsDraft().permLevels||{};}catch(e){return {};}
  }
  function levelOf(p){
    try{return permLevelOf(levels(),p);}catch(e){return "Nhân viên";}
  }
  function standardOf(p){
    try{return permStdLevel(p);}catch(e){return "Nhân viên";}
  }
  function deptLabel(p){
    try{return deptByKey(p.dept).label||p.dept||"—";}
    catch(e){return p.dept||"—";}
  }
  function templateCount(id){
    if(id==="admin"||id==="director")return 1;
    if(id==="supervisor")return 0;
    var want=id==="manager"?"Quản lí bộ phận":"Nhân viên";
    return staff().filter(function(p){return levelOf(p)===want;}).length;
  }
  function exceptions(){
    return staff().filter(function(p){return levelOf(p)!==standardOf(p);});
  }
  function currentTemplate(){
    return TEMPLATES.filter(function(t){return t.id===selectedTemplate;})[0]
      ||TEMPLATES[0];
  }
  function markHTML(v){
    var m=MARK[v]||MARK.no;
    return '<span class="vt-perm-mark '+v+'" title="'+esc(m[1])+'" '
      +'aria-label="'+esc(m[1])+'">'+m[0]+'</span>';
  }
  function templatesHTML(){
    return '<aside class="vt-perm-col vt-perm-templates set-item" '
      +'data-search="mẫu quyền admin ban lãnh đạo quản lí nhân viên giám sát độc lập">'
      +'<div class="vt-perm-col-head"><b>Mẫu quyền</b>'
      +'<span>Chọn để xem ánh xạ</span></div>'
      +TEMPLATES.map(function(t){
        var active=t.id===selectedTemplate;
        return '<button type="button" class="vt-perm-template'
          +(active?" active":"")+'" data-vt-perm-template="'+t.id+'" '
          +'aria-pressed="'+(active?"true":"false")+'">'
          +'<span class="vt-perm-template-main"><b>'+esc(t.name)+'</b>'
          +'<span>'+esc(t.sub)+'</span></span>'
          +'<span class="vt-perm-template-meta">'
          +pill(templateCount(t.id)+" người",t.tone)
          +'<small>'+esc(t.state)+'</small></span></button>';
      }).join("")
      +'<p class="vt-perm-note"><b>Cấu hình hệ thống chỉ Admin.</b> '
      +'Ban lãnh đạo, Quản lí, Nhân viên và Giám sát đều khóa cấu hình.</p>'
      +'</aside>';
  }
  function matrixHTML(){
    var t=currentTemplate();
    return '<section class="vt-perm-col vt-perm-matrix set-item" '
      +'data-search="ma trận quyền xem tạo sửa xóa duyệt xuất phạm vi '+esc(t.name)+'">'
      +'<div class="vt-perm-col-head"><b>Ma trận quyền · '+esc(t.name)+'</b>'
      +'<span>'+esc(t.state)+' · chỉ ánh xạ hiển thị</span></div>'
      +'<div class="vt-perm-table-wrap"><table class="vt-perm-table">'
      +'<thead><tr><th>Chức năng</th>'
      +ACTIONS.map(function(a){return '<th>'+a+'</th>';}).join("")
      +'<th>Phạm vi</th></tr></thead><tbody>'
      +ROWS.map(function(r){
        return '<tr><th scope="row">'+esc(r.name)+'</th>'
          +r.values[t.id].map(function(v){
            return '<td>'+markHTML(v)+'</td>';}).join("")
          +'<td class="vt-perm-scope">'+esc(r.scope[t.id])+'</td></tr>';
      }).join("")
      +'</tbody></table></div>'
      +'<div class="vt-perm-legend">'
      +'<span>'+markHTML("yes")+' Có</span>'
      +'<span>'+markHTML("part")+' Theo chức năng</span>'
      +'<span>'+markHTML("no")+' Không</span>'
      +'<span>'+markHTML("lock")+' Khóa</span></div>'
      +'<p class="vt-perm-note">Quyền thật hiện tại tách <b>Xem / Thao tác</b> '
      +'theo từng chức năng. Tạo, Sửa, Xóa, Duyệt và Xuất chưa tách hiệu lực '
      +'riêng, nên ô ◐ không phải công tắc cấp quyền mới.</p>'
      +'</section>';
  }
  function previewPerson(){
    var list=staff();
    return list.filter(function(p){return p.name===selectedPerson;})[0]
      ||list[0]||null;
  }
  function sideHTML(){
    var diff=exceptions();
    var p=previewPerson();
    var preview="";
    if(p){
      var cur=levelOf(p),std=standardOf(p),isDiff=cur!==std;
      preview='<label class="vt-perm-preview-label">Xem thử theo người'
        +'<select data-vt-perm-person aria-label="Xem thử quyền theo người">'
        +staff().map(function(x){
          return '<option value="'+esc(x.name)+'"'
            +(x.name===p.name?" selected":"")+'>'+esc(x.name)
            +' · '+esc(deptLabel(x))+'</option>';
        }).join("")+'</select></label>'
        +'<div class="vt-perm-preview-card">'
        +'<b>'+esc(p.name)+'</b>'
        +'<span>'+esc(deptLabel(p))+(p.role?" · "+esc(p.role):"")+'</span>'
        +'<dl><div><dt>Mức hiện tại</dt><dd>'+esc(cur)+'</dd></div>'
        +'<div><dt>Chuẩn bộ phận</dt><dd>'+esc(std)+'</dd></div>'
        +'<div><dt>Phạm vi</dt><dd>'
        +(cur==="Quản lí bộ phận"?"Bộ phận mình":"Việc được giao")
        +'</dd></div>'
        +'<div><dt>Cấu hình hệ thống</dt><dd>Khóa · chỉ Admin</dd></div></dl>'
        +(isDiff?pill("Khác chuẩn","amber"):pill("Đúng chuẩn","green"))
        +'</div>';
    }else{
      preview='<p class="vt-perm-note">Chưa có danh sách nhân viên trong trang.</p>';
    }
    return '<aside class="vt-perm-col vt-perm-side set-item" '
      +'data-search="ngoại lệ khác chuẩn xem thử quyền từng người">'
      +'<div class="vt-perm-col-head"><b>Ngoại lệ & xem thử</b>'
      +'<span>'+diff.length+' người khác chuẩn</span></div>'
      +'<div class="vt-perm-exceptions">'
      +(diff.length?diff.map(function(x){
          return '<div class="vt-perm-exception"><b>'+esc(x.name)+'</b>'
            +'<span>'+esc(deptLabel(x))+' · đang '+esc(levelOf(x))
            +' · chuẩn '+esc(standardOf(x))+'</span></div>';
        }).join("")
        :'<p class="vt-perm-note">Mọi người đang đúng chuẩn bộ phận.</p>')
      +'</div>'+preview
      +'<p class="vt-perm-note">Xem thử chỉ đổi phần hiển thị trên máy này, '
      +'không đăng nhập thay người khác và không ghi dữ liệu.</p>'
      +'</aside>';
  }
  function panelHTML(originalBody){
    return '<div class="vt-perm02">'
      +'<div class="vt-perm02-banner set-item" '
      +'data-search="vai trò phân quyền chỉ admin cấu hình hệ thống">'
      +'<b>02 · Vai trò & phân quyền</b>'
      +'<span>Mẫu quyền trái · ma trận giữa · ngoại lệ/xem thử phải. '
      +'Chỉ cập nhật giao diện và ánh xạ hiển thị; quyền hiệu lực giữ nguyên.</span>'
      +pill("Cấu hình chỉ Admin","blue")+'</div>'
      +'<div class="vt-perm02-grid">'
      +templatesHTML()+matrixHTML()+sideHTML()
      +'</div>'
      +'<section class="vt-perm-current set-item" '
      +'data-search="mức quyền từng người quản lí nhân viên về chuẩn lưu phân quyền">'
      +'<div class="vt-perm-col-head"><b>Điều chỉnh mức quyền hiện tại</b>'
      +'<span>Cơ chế cũ giữ nguyên · đổi xong bấm Lưu phân quyền</span></div>'
      +originalBody+'</section></div>';
  }

  var originalSettingsGroup=CUSTOM.settingsGroup;
  if(typeof originalSettingsGroup==="function"){
    CUSTOM.settingsGroup=function(sc){
      var html=originalSettingsGroup(sc);
      if(!sc||sc.setGroup!=="phan-quyen")return html;
      /* Giám đốc giữ nguyên panel khóa cũ; cấu hình chỉ Admin. */
      try{if(typeof isDirector==="function"&&isDirector())return html;}
      catch(e){}
      try{
        var doc=new DOMParser().parseFromString(
          "<div>"+html+"</div>","text/html");
        var panel=doc.querySelector("#set-phan-quyen");
        var body=panel&&panel.querySelector(".set-body");
        if(!panel||!body)return html;
        var originalBody=body.innerHTML;
        body.innerHTML=panelHTML(originalBody);
        var title=panel.querySelector(".set-head h3");
        if(title)title.textContent="Vai trò & phân quyền";
        var sum=panel.querySelector(".set-head .set-sum");
        if(sum)sum.textContent="Mẫu quyền · ma trận Xem/Tạo/Sửa/Xóa/Duyệt/Xuất + phạm vi · ngoại lệ/xem thử";
        return doc.body.firstElementChild.innerHTML;
      }catch(e){
        return html;
      }
    };
  }

  document.addEventListener("click",function(e){
    var btn=e.target&&e.target.closest
      ?e.target.closest("[data-vt-perm-template]"):null;
    if(!btn)return;
    selectedTemplate=btn.getAttribute("data-vt-perm-template")||"admin";
    if(typeof renderScreen==="function")renderScreen({preserve:true});
  });
  document.addEventListener("change",function(e){
    var sel=e.target&&e.target.closest
      ?e.target.closest("[data-vt-perm-person]"):null;
    if(!sel)return;
    selectedPerson=sel.value||"";
    if(typeof renderScreen==="function")renderScreen({preserve:true});
  });
})();
