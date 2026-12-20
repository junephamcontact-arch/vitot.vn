"use strict";
/* v86 (June 20/12/2026): Off/Nghỉ phép không điền giờ;
   thêm Nghỉ phép, Sáng, Chiều. Bảng lịch phía dưới chỉ
   Admin sửa; nhân viên đăng kí trực tiếp trên lịch. */
(function(){
  function adminLike(){
    return typeof isAdminLike==="function"
      ?isAdminLike():state.dept==="admin";
  }
  var MODES=["Offline","Online","Parttime","Off",
    "Nghỉ phép","Sáng","Chiều"];
  function noHours(mode){
    return mode==="Off"||mode==="Nghỉ"
      ||mode==="Nghỉ phép";
  }
  if(typeof SALE_SHIFT!=="undefined"){
    SALE_SHIFT.P="Nghỉ phép";
    SALE_SHIFT.S="Sáng";
    SALE_SHIFT.C="Chiều";
    SALE_SHIFT.NGHI="Off";
  }
  if(typeof FORMS!=="undefined"&&FORMS["schedule-edit"]){
    FORMS["schedule-edit"]={
      t:"Sửa đăng ký lịch",
      sub:"Chỉ Admin sửa tại bảng lịch",
      fields:[
        ["day","Ngày","select",
          typeof WEEK_DAYS!=="undefined"?WEEK_DAYS:[]],
        ["mode","Hình thức","select",MODES],
        ["hours","Giờ làm","text","",
          "Để trống nếu dùng giờ ca cố định"]],
      done:function(v){
        return "Đã đổi đăng ký "+v.day+" thành "+v.mode
          +(noHours(v.mode)||!String(v.hours||"").trim()
            ?"":" · giờ làm "+String(v.hours).trim());
      }};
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
  if(typeof formSaveHook==="function"){
    var origHook=formSaveHook;
    formSaveHook=function(name,arg,v,photoState){
      if(name!=="schedule-edit")
        return origHook(name,arg,v,photoState);
      if(!adminLike()){
        toast("err",
          "Nhân viên đăng kí trực tiếp trên lịch");
        return "stop";
      }
      var idx=typeof WEEK_DAYS!=="undefined"
        ?WEEK_DAYS.indexOf(v.day):-1;
      if(idx<0)idx=0;
      var iso=isoOfDay(v.day);
      var person=typeof salePerson==="function"
        ?salePerson(arg):null;
      var base=(state.workForms&&state.workForms[arg])
        ||(person&&person.mode)||"Offline";
      var key=v.mode==="Online"?"online"
        :v.mode==="Parttime"?"parttime"
        :noHours(v.mode)?"off"
        :(v.mode==="Sáng"||v.mode==="Chiều")
          ?(base==="Online"?"online"
            :base==="Parttime"?"parttime":"cty")
          :"cty";
      var code=v.mode==="Off"||v.mode==="Nghỉ"?"NGHI"
        :v.mode==="Nghỉ phép"?"P"
        :v.mode==="Sáng"?"S"
        :v.mode==="Chiều"?"C":"";
      state.scheduleWeek=state.scheduleWeek||{};
      if(!state.scheduleWeek[arg])
        state.scheduleWeek[arg]=
          ["cty","cty","cty","cty","cty","online","off"];
      state.scheduleWeek[arg][idx]=key;
      state.saleShiftCodes=state.saleShiftCodes||{};
      state.shiftTimes=state.shiftTimes||{};
      state.wsCalModes=state.wsCalModes||{};
      state.wsCalRegistered=state.wsCalRegistered||{};
      state.calModes=state.calModes||{};
      state.calRegistered=state.calRegistered||{};
      if(iso){
        var personKey=arg+"|"+iso;
        state.saleShiftCodes[personKey]=code;
        state.wsCalModes["sale|"+personKey]=key;
        state.wsCalRegistered["sale|"+personKey]=true;
        state.calModes[personKey]=key;
        state.calRegistered[personKey]=true;
        if(typeof calKey==="function"){
          var p=iso.split("-").map(Number);
          state.calModes[calKey(p[0],p[1]-1,p[2])]=key;
          state.calRegistered[calKey(p[0],p[1]-1,p[2])]=true;
        }
        var hours=String(v.hours||"").trim();
        if(noHours(v.mode))delete state.shiftTimes[personKey];
        else if(hours)state.shiftTimes[personKey]=hours;
        else if(code==="S"||code==="C"){
          var fixed=person&&person.workHours
            ?person.workHours:"08:30–18:00";
          var parts=fixed.split("·").map(function(x){
            return x.trim();}).filter(Boolean);
          state.shiftTimes[personKey]=code==="S"
            ?(parts.length>1?parts[0]
              :parts[0].split("–")[0]+"–12:00")
            :(parts.length>1?parts[parts.length-1]
              :"13:30–"+parts[0].split("–")[1]);
        }else delete state.shiftTimes[personKey];
      }
      if(person&&!noHours(v.mode)
          &&v.mode!=="Sáng"&&v.mode!=="Chiều")
        person.mode=v.mode;
      if(person&&String(v.hours||"").trim()
          &&!noHours(v.mode)
          &&v.mode!=="Sáng"&&v.mode!=="Chiều")
        person.workHours=String(v.hours).trim();
      var actor=DEPTS[state.dept].user;
      var detail=v.day+": "+v.mode
        +(noHours(v.mode)?""
          :(iso&&state.shiftTimes[arg+"|"+iso]
            ?" · "+state.shiftTimes[arg+"|"+iso]:""));
      pushNotif("sale","he-thong",
        actor+" đã sửa đăng ký lịch của "+arg,detail);
      pushActivity(actor,
        "Sửa đăng ký lịch của "+arg,detail);
      return "act";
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
