"use strict";
/* v4.271226.96 (June 27/12/2026): bảng Nhân sự đúng cột Mã nhân
   viên/Họ và tên/Ngày sinh/Địa chỉ/Bộ phận/Ngày vào làm; thao tác
   PIN/Key POS/Sửa/Xóa/Nhắc. Bấm nhân viên mở centered modal chi
   tiết đầy đủ; nút Sửa mở thẳng form sửa, không qua xem thông tin.
   Cập nhật thông tin trong modal cũng mở form sửa cũ,
   Xem hợp đồng/Xóa nhân sự dùng đúng luồng và phân quyền hiện có.
   PIN/Key chỉ hiện trạng thái trong modal, không hiện giá trị. */
(function(){
  function personOf(arg){
    if(typeof hrPerson==="function"){
      var p=hrPerson(arg);if(p)return p;
    }
    var raw=String(arg||"");
    return (state.ktRoster||[]).filter(function(x){
      return String(x.sourceId||x.legacyId||x.id||"")===raw;
    })[0]||null;
  }
  function isAdmin(){
    return state.dept==="admin"
      ||!!(window.VITOT_AUTH_USER&&window.VITOT_AUTH_USER.admin);
  }
  function canEdit(){
    return typeof hrCanEdit==="function"?hrCanEdit():isAdmin();
  }
  function rowsOf(p){
    if(typeof hrInit==="function")hrInit(p);
    var rows=[
      ["Mã nhân viên",p.employeeCode||"Chưa có mã"],
      ["Họ và tên",p.name],
      ["SĐT",typeof hrInfoTxt==="function"?hrInfoTxt(p.phone):(p.phone||"Chưa điền")],
      ["Ngày sinh",typeof hrDateTxt==="function"?hrDateTxt(p.dob):(p.dob||"Chưa điền")],
      ["Địa chỉ",typeof hrInfoTxt==="function"?hrInfoTxt(p.address):(p.address||"Chưa điền")],
      ["Gmail",typeof hrInfoTxt==="function"?hrInfoTxt(p.gmail):(p.gmail||"Chưa điền")],
      ["Bộ phận",typeof hrDeptLabel==="function"?hrDeptLabel(p.dept):p.dept],
      ["Chức vụ",p.role||"—"],
      ["Ngày vào làm",typeof hrDateTxt==="function"?hrDateTxt(p.joined):(p.joined||"Chưa điền")],
      ["Trạng thái",typeof hrEmploymentStatus==="function"?hrEmploymentStatus(p):(p.employmentStatus||p.status||"Đang làm")],
      ["Hình thức làm việc",typeof wcWorkForm==="function"?wcWorkForm(p):(p.mode||"—")],
      ["Thời gian làm việc",typeof wcWorkTime==="function"?wcWorkTime(p):(p.workTime||"—")],
      ["Lương cơ bản",typeof wcBaseTxt==="function"?wcBaseTxt(p):(p.baseSalary||"Chưa điền")]
    ];
    if(isAdmin()){
      rows.push(["PIN đăng nhập",p.pin||"Chưa đặt"]);
      rows.push(["Key POS",
        (typeof v187KeyTxt==="function"?v187KeyTxt(p):(p.key||"Chưa cài"))
        +(p.keyShopId?" · Shop "+p.keyShopId:"")]);
    }
    rows.push(["Loại hợp đồng",p.contractType||"Chưa có hợp đồng"]);
    rows.push(["Hợp đồng hết hạn",
      p.contractEnd&&p.contractEnd!=="—"
        ?p.contractEnd+(typeof hrRemainTxt==="function"?" · "+hrRemainTxt(p):"")
        :"—"]);
    rows.push(["Hồ sơ",(p.doc||"Chưa rõ hồ sơ")
      +(p.docDue?" · hạn bổ sung "+p.docDue:"")]);
    rows.push(["Người sửa gần nhất",p.editedBy
      ?p.editedBy+" · "+(p.editedAt||""):"Chưa sửa trong kỳ này"]);
    if(typeof hrHistRows==="function")
      rows=rows.concat(hrHistRows(p));
    return rows;
  }
  var prevHandleAct=handleAct;
  function openDetail(arg){
    var p=personOf(arg);
    if(!p){toast("err","Chưa tìm thấy nhân viên");return;}
    var id=typeof hrId==="function"?hrId(p):(p.dept+"|"+p.name);
    var body='<div class="vt-staff-detail">'
      +rowsOf(p).map(function(r){
        var wide=/^(Địa chỉ|Hồ sơ|Người sửa gần nhất)$/.test(r[0])
          ||String(r[1]==null?"":r[1]).length>72;
        return '<div class="d-row'+(wide?" is-wide":"")+'"><span>'
          +esc(r[0])+'</span><b>'+esc(r[1]==null?"—":r[1])
          +'</b></div>';
      }).join("")+'</div>'
      +'<div class="row-actions vt-staff-detail-actions">'
      +(canEdit()
        ?'<button type="button" class="btn primary sm" id="vtStaffUpdate">'
          +ic("edit","sm")+'<span class="btn-label">Cập nhật thông tin</span></button>'
        :"")
      +'<button type="button" class="btn gray sm" id="vtStaffContract">'
      +ic("file","sm")+'<span class="btn-label">Xem hợp đồng</span></button>'
      +(canEdit()
        ?'<button type="button" class="btn danger-tinted sm" id="vtStaffDelete">'
          +ic("trash","sm")+'<span class="btn-label">Xóa nhân sự</span></button>'
        :"")
      +'</div>';
    openModal(p.name,
      (typeof hrDeptLabel==="function"?hrDeptLabel(p.dept):p.dept)
        +" · "+(p.role||"Nhân viên")
        +(p.employeeCode?" · "+p.employeeCode:""),
      body,"",null);
    var modal=document.querySelector(".modal");
    if(modal)modal.classList.add("vt-staff-detail-modal","wide");
    var upd=document.getElementById("vtStaffUpdate");
    if(upd)upd.addEventListener("click",function(){
      prevHandleAct("hr-staff-edit",id,"Cập nhật thông tin",upd);
    });
    var contract=document.getElementById("vtStaffContract");
    if(contract)contract.addEventListener("click",function(){
      closeModal();
      prevHandleAct("hr-go","hop-dong|"+id,"Xem hợp đồng",contract);
    });
    var del=document.getElementById("vtStaffDelete");
    if(del)del.addEventListener("click",function(){
      var argDel=typeof hrStaffDeleteArg==="function"
        ?hrStaffDeleteArg(p):id;
      prevHandleAct("hr-staff-delete",argDel,"Xóa nhân sự",del);
    });
  }
  window.vitotOpenStaffDetail=openDetail;
  /* Không chặn hr-staff-edit: nút Sửa đi thẳng form sửa cũ
     (hrOpenEditStaff), chỉ bấm dòng nhân viên mới mở chi tiết. */
  function rowArg(e){
    if(!e.target||!e.target.closest)return "";
    if(e.target.closest("button,a,input,select,textarea,label"))
      return "";
    var tr=e.target.closest('tr[data-kt-row^="nhan-su|"]');
    if(!tr)return "";
    return tr.getAttribute("data-kt-row").slice("nhan-su|".length);
  }
  document.addEventListener("click",function(e){
    var arg=rowArg(e);if(!arg)return;
    e.preventDefault();e.stopPropagation();
    openDetail(arg);
  },true);
  document.addEventListener("keydown",function(e){
    if(e.key!=="Enter"&&e.key!==" ")return;
    var tr=e.target&&e.target.closest
      ?e.target.closest('tr[data-kt-row^="nhan-su|"]'):null;
    if(!tr||e.target!==tr)return;
    e.preventDefault();e.stopPropagation();
    openDetail(tr.getAttribute("data-kt-row").slice("nhan-su|".length));
  },true);
})();
