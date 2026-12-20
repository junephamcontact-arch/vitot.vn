"use strict";
/* v2.201226.11 (June 20/12/2026): hình thức chung công ty
   Online / Offline / Parttime / Partner; ca tách riêng
   Ca sáng / Ca tối / Nghỉ phép / Nghỉ đột xuất.
   Chuẩn hóa nhãn cũ "Đối tác" -> "Partner" và "Ca chiều"
   -> "Ca tối" ở state/form còn sót, không đổi mã dữ liệu. */
(function(){
  var WORK_FORMS=["Online","Offline","Parttime","Partner"];
  function normForm(v){
    return v==="Đối tác"?"Partner":v;
  }
  state.workForms=state.workForms||{};
  Object.keys(state.workForms).forEach(function(k){
    state.workForms[k]=normForm(state.workForms[k]);
  });
  [state.ktRoster,state.staffList,state.salePeople]
  .forEach(function(list){
    (list||[]).forEach(function(p){
      if(!p)return;
      if(p.mode)p.mode=normForm(p.mode);
      if(p.form)p.form=normForm(p.form);
      if(p.dept==="ship"&&WORK_FORMS.indexOf(p.mode)<0)
        p.mode="Partner";
    });
  });
  if(typeof SALE_SHIFT!=="undefined"){
    SALE_SHIFT[""]="Ca sáng + Ca tối";
    SALE_SHIFT.S="Ca sáng";
    SALE_SHIFT.C="Ca tối";
    SALE_SHIFT.P="Nghỉ phép";
    SALE_SHIFT["Đ"]="Nghỉ đột xuất";
  }
  if(typeof FORMS!=="undefined"){
    Object.keys(FORMS).forEach(function(name){
      var f=FORMS[name];
      if(!f||!Array.isArray(f.fields))return;
      f.fields=f.fields.map(function(fd){
        var c=fd.slice();
        if(Array.isArray(c[3])){
          c[3]=c[3].map(normForm);
          /* Trường hình thức mặc định/hôm nay: đủ 4 hình thức */
          if(/hình thức/i.test(String(c[1]||""))
              &&c[3].indexOf("Offline")>=0
              &&c[3].indexOf("Online")>=0
              &&name!=="schedule-edit"){
            var extra=c[3].filter(function(x){
              return WORK_FORMS.indexOf(x)<0;});
            c[3]=WORK_FORMS.concat(extra);
          }
        }
        return c;
      });
    });
  }
  window.vitotWorkForms=WORK_FORMS.slice();
  window.vitotShiftLabels=["Ca sáng","Ca tối",
    "Ca sáng + Ca tối","Nghỉ phép","Nghỉ đột xuất"];
})();
