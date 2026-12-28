"use strict";
/* v86 (June 20/12/2026): Off/Nghỉ phép không điền giờ;
   thêm Nghỉ phép, Sáng, Chiều. Bảng lịch phía dưới chỉ
   Admin sửa; nhân viên đăng kí trực tiếp trên lịch. */
(function(){
  function adminLike(){
    /* 27/12/2026: Admin/HCNS/Giám đốc cùng sửa ca tại bảng;
       trước đây HCNS qua được click 0419 nhưng bị chặn ở form. */
    return state.dept==="hcns"
      ||(typeof isAdminLike==="function"
        ?isAdminLike():state.dept==="admin");
  }
  function noHours(mode){
    return mode==="Off"||mode==="Nghỉ"||mode==="Nghỉ phép"
      ||mode==="Nghỉ đột xuất"||mode==="Partner";
  }
  if(typeof SALE_SHIFT!=="undefined"){
    SALE_SHIFT.P="Nghỉ phép";SALE_SHIFT.S="Ca sáng";
    SALE_SHIFT.C="Ca tối";SALE_SHIFT.NGHI="Off";
  }
  function paintHours(){
    var form=document.getElementById("f_form");
    var shift=document.getElementById("f_shift");
    var wrap=document.querySelector('[data-field="hours"]');
    var input=document.getElementById("f_hours");
    if(!form||!shift||!wrap||!input)return;
    var hide=noHours(form.value)||noHours(shift.value);
    wrap.style.display=hide?"none":"";
    input.disabled=hide;
    input.required=false;
    wrap.classList.remove("invalid");
    if(hide)input.value="";
  }
  function paintDirectCalendar(){
    document.querySelectorAll(".modal .row b")
      .forEach(function(el){
        el.childNodes.forEach(function(n){
          if(n.nodeType!==3)return;
          n.textContent=n.textContent
            .replace("Chỉ ca sáng","Ca sáng")
            .replace("Chỉ ca chiều","Ca tối")
            .replace(/^Nghỉ$/,"Off");
        });
      });
  }
  if(typeof openForm==="function"){
    var origOpenForm=openForm;
    openForm=function(name,arg){
      if(name==="schedule-edit"&&!adminLike()){
        toast("err",
          "Nhân viên đăng kí trực tiếp trên lịch");
        return;
      }
      var out=origOpenForm(name,arg);
      if(name==="schedule-edit"){
        var mode=document.getElementById("f_form");
        var shiftEl=document.getElementById("f_shift");
        var hours=document.getElementById("f_hours");
        var person=typeof salePerson==="function"
          ?salePerson(arg):null;
        if(hours&&person&&person.workHours
            &&!hours.value)hours.value=person.workHours;
        if(mode)mode.addEventListener("change",paintHours);
        if(shiftEl)shiftEl.addEventListener("change",paintHours);
        paintHours();
      }
      return out;
    };
    window.openForm=openForm;
  }
  if(typeof wsOpenCalDay==="function"){
    var origWsOpenCalDay=wsOpenCalDay;
    wsOpenCalDay=function(iso){
      var out=origWsOpenCalDay(iso);
      paintDirectCalendar();
      return out;
    };
    window.wsOpenCalDay=wsOpenCalDay;
  }
  function isoOfDay(day){
    var m=String(day||"").match(/(\d{1,2})\/(\d{1,2})/);
    if(!m)return "";
    /* Tuần chéo năm: suy từ thứ Hai đang xem, không ghim năm. */
    var input=document.getElementById("wsWeekDate");
    if(input&&/^\d{4}-\d{2}-\d{2}$/.test(input.value)){
      var bp=input.value.split("-").map(Number);
      for(var di=0;di<7;di++){
        var dd=new Date(bp[0],bp[1]-1,bp[2]+di);
        if(dd.getDate()===Number(m[1])
            &&dd.getMonth()+1===Number(m[2]))
          return dd.getFullYear()+"-"
            +String(dd.getMonth()+1).padStart(2,"0")+"-"
            +String(dd.getDate()).padStart(2,"0");
      }
    }
    var y=new Date().getFullYear();
    return y+"-"+String(m[2]).padStart(2,"0")
      +"-"+String(m[1]).padStart(2,"0");
  }
  /* v95 dọn trùng: một hàm áp đăng ký lịch duy nhất.
     0419 (Admin bấm ô) và hook bảng Sale dưới đây cùng gọi;
     trước đây hai bản logic sao chép lệch nhau dần. */
  function applyScheduleEdit(person,arg,iso,idx,v){
    var p=person||{name:arg,dept:"sale",mode:"Offline"};
    var base=(state.workForms&&state.workForms[arg])||p.mode||"Offline";
    if(base==="Đối tác")base="Partner";
    /* v2.201226.11: Hình thức (v.form) tách khỏi Ca (v.shift);
       v.mode cũ chỉ còn để đọc form/đăng ký đời trước. */
    var form=v.form||(["Online","Offline","Parttime","Partner"]
      .indexOf(v.mode)>=0?v.mode:base);
    var shift=v.shift||(v.mode==="Sáng"||v.mode==="Ca sáng"?"Ca sáng"
      :v.mode==="Chiều"||v.mode==="Ca tối"?"Ca tối"
      :v.mode==="Nghỉ phép"?"Nghỉ phép"
      :v.mode==="Nghỉ đột xuất"?"Nghỉ đột xuất"
      :noHours(v.mode)?"Nghỉ phép":"Theo mặc định");
    var rest=shift==="Nghỉ phép"||shift==="Nghỉ đột xuất";
    var byDefault=shift==="Theo mặc định"&&form!=="Parttime";
    var key=form==="Partner"?"partner"
      :rest?"off"
      :form==="Online"?"online"
      :form==="Parttime"?"parttime":"cty";
    var code=shift==="Nghỉ phép"?"P"
      :shift==="Nghỉ đột xuất"?"Đ"
      :shift==="Ca sáng"?"S":shift==="Ca tối"?"C":"";
    v.form=form;v.shift=shift;v.mode=form;
    state.wsCalModes=state.wsCalModes||{};
    state.wsCalRegistered=state.wsCalRegistered||{};
    state.saleShiftCodes=state.saleShiftCodes||{};
    state.shiftTimes=state.shiftTimes||{};
    if(iso){
      var personKey=arg+"|"+iso;
      state.wsCalModes[p.dept+"|"+personKey]=key;
      state.wsCalRegistered[p.dept+"|"+personKey]=true;
      state.saleShiftCodes[personKey]=code;
      var hours=String(v.hours||"").trim();
      if(rest||form==="Partner"||byDefault)
        delete state.shiftTimes[personKey];
      else if(hours)state.shiftTimes[personKey]=hours;
      else if(code==="S"||code==="C"){
        var fixed=typeof fixedShiftPortion==="function"
          ?fixedShiftPortion(p,code):"";
        if(fixed)state.shiftTimes[personKey]=fixed;
        else delete state.shiftTimes[personKey];
      }else delete state.shiftTimes[personKey];
      if(p.dept==="sale"){
        state.calModes=state.calModes||{};
        state.calRegistered=state.calRegistered||{};
        state.calModes[personKey]=key;
        state.calRegistered[personKey]=true;
        if(typeof calKey==="function"){
          var q=iso.split("-").map(Number);
          state.calModes[calKey(q[0],q[1]-1,q[2])]=key;
          state.calRegistered[calKey(q[0],q[1]-1,q[2])]=true;
        }
      }
    }
    if(p.dept==="sale"&&idx>=0){
      state.scheduleWeek=state.scheduleWeek||{};
      if(!state.scheduleWeek[arg])
        state.scheduleWeek[arg]=["cty","cty","cty","cty","cty","online","off"];
      state.scheduleWeek[arg][idx]=key;
    }
    state.workForms=state.workForms||{};
    state.workForms[arg]=form;p.mode=form;
    if(!rest&&!byDefault&&form!=="Partner"
        &&String(v.hours||"").trim())
      p.workHours=String(v.hours).trim();
    var actor=DEPTS[state.dept].user;
    var detailHours=rest||form==="Partner"?""
      :byDefault?((typeof fixedShiftOf==="function"
          &&fixedShiftOf(p))||String(v.hours||"").trim())
      :(iso&&state.shiftTimes[arg+"|"+iso])||"";
    var detail=v.day+": "+form+" · "+shift
      +(detailHours?" · "+detailHours:"");
    if(typeof pushNotif==="function")
      pushNotif(p.dept,"he-thong",
        actor+" đã sửa đăng ký lịch của "+arg,detail);
    if(typeof pushActivity==="function")
      pushActivity(actor,"Sửa đăng ký lịch của "+arg,detail);
    return "act";
  }
  window.vitotApplyScheduleEdit=applyScheduleEdit;
  if(typeof formSaveHook==="function"){
    var origHook=formSaveHook;
    formSaveHook=function(name,arg,v,photoState){
      if(name!=="schedule-edit")
        return origHook(name,arg,v,photoState);
      if(!adminLike()){
        toast("err","Nhân viên đăng kí trực tiếp trên lịch");
        return "stop";
      }
      var idx=typeof WEEK_DAYS!=="undefined"?WEEK_DAYS.indexOf(v.day):-1;
      if(idx<0)idx=0;
      var person=typeof salePerson==="function"?salePerson(arg):null;
      return applyScheduleEdit(person,arg,isoOfDay(v.day),idx,v);
    };
    window.formSaveHook=formSaveHook;
  }
  function hideBelowEditForStaff(){
    if(adminLike())return;
    document.querySelectorAll(
      'button[aria-label^="Sửa đăng ký lịch"],'
      +'button[aria-label="Sửa đăng ký"],'
      +'button[data-label^="Sửa đăng ký lịch"],'
      +'button[data-label="Sửa đăng ký"]')
    .forEach(function(btn){btn.remove();});
  }
  if(typeof renderScreen==="function"){
    var origRenderScreen=renderScreen;
    renderScreen=function(opts){
      var out=origRenderScreen(opts);
      hideBelowEditForStaff();
      return out;
    };
    window.renderScreen=renderScreen;
  }
})();
