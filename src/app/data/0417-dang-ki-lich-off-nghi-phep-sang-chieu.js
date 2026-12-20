"use strict";
/* v86 (June 20/12/2026): Off/Nghỉ phép không điền giờ;
   thêm Nghỉ phép, Sáng, Chiều. Bảng lịch phía dưới chỉ
   Admin sửa; nhân viên đăng kí trực tiếp trên lịch. */
(function(){
  function adminLike(){
    return typeof isAdminLike==="function"
      ?isAdminLike():state.dept==="admin";
  }
  function noHours(mode){
    return mode==="Off"||mode==="Nghỉ"||mode==="Nghỉ phép";
  }
  if(typeof SALE_SHIFT!=="undefined"){
    SALE_SHIFT.P="Nghỉ phép";SALE_SHIFT.S="Sáng";
    SALE_SHIFT.C="Chiều";SALE_SHIFT.NGHI="Off";
  }
  function paintHours(){
    var mode=document.getElementById("f_mode");
    var wrap=document.querySelector('[data-field="hours"]');
    var input=document.getElementById("f_hours");
    if(!mode||!wrap||!input)return;
    var hide=noHours(mode.value);
    wrap.style.display=hide?"none":"";
    input.disabled=hide;
    input.required=false;
    wrap.classList.remove("invalid");
    if(hide)input.value="";
    else input.placeholder=(mode.value==="Sáng"
      ||mode.value==="Chiều")
      ?"Để trống để dùng giờ ca "+mode.value.toLowerCase()
      :"Để trống nếu dùng giờ ca cố định";
  }
  function paintDirectCalendar(){
    document.querySelectorAll(".modal .row b")
      .forEach(function(el){
        el.childNodes.forEach(function(n){
          if(n.nodeType!==3)return;
          n.textContent=n.textContent
            .replace("Chỉ ca sáng","Sáng")
            .replace("Chỉ ca chiều","Chiều")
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
        var mode=document.getElementById("f_mode");
        var hours=document.getElementById("f_hours");
        var person=typeof salePerson==="function"
          ?salePerson(arg):null;
        if(hours&&person&&person.workHours
            &&!hours.value)hours.value=person.workHours;
        if(mode)mode.addEventListener("change",paintHours);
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
    return "2026-"+String(m[2]).padStart(2,"0")
      +"-"+String(m[1]).padStart(2,"0");
  }
  /* v95 dọn trùng: một hàm áp đăng ký lịch duy nhất.
     0419 (Admin bấm ô) và hook bảng Sale dưới đây cùng gọi;
     trước đây hai bản logic sao chép lệch nhau dần. */
  function applyScheduleEdit(person,arg,iso,idx,v){
    var p=person||{name:arg,dept:"sale",mode:"Offline"};
    var base=(state.workForms&&state.workForms[arg])||p.mode||"Offline";
    var key=v.mode==="Online"?"online"
      :v.mode==="Parttime"?"parttime"
      :noHours(v.mode)?"off"
      :(v.mode==="Sáng"||v.mode==="Chiều")
        ?(base==="Online"?"online":base==="Parttime"?"parttime":"cty")
        :"cty";
    var code=v.mode==="Off"||v.mode==="Nghỉ"?"NGHI"
      :v.mode==="Nghỉ phép"?"P":v.mode==="Sáng"?"S"
      :v.mode==="Chiều"?"C":"";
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
      if(noHours(v.mode))delete state.shiftTimes[personKey];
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
    if(!noHours(v.mode)&&v.mode!=="Sáng"&&v.mode!=="Chiều"){
      state.workForms=state.workForms||{};
      state.workForms[arg]=v.mode;p.mode=v.mode;
      if(String(v.hours||"").trim())p.workHours=String(v.hours).trim();
    }
    var actor=DEPTS[state.dept].user;
    var detail=v.day+": "+v.mode
      +(noHours(v.mode)?""
        :(iso&&state.shiftTimes[arg+"|"+iso]
          ?" · "+state.shiftTimes[arg+"|"+iso]:""));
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
