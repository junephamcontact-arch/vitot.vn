"use strict";
/* v88 (June 20/12/2026): bỏ bút cạnh tên Sale trong bảng
   lịch; Admin bấm trực tiếp ô của nhân sự mọi bộ phận để
   sửa đúng người, đúng ngày trong ô. */
(function(){
  var pending=null;
  var DOW=["T2","T3","T4","T5","T6","T7","CN"];
  function adminLike(){
    return typeof isAdminLike==="function"
      ?isAdminLike():state.dept==="admin";
  }
  function noHours(mode){
    return mode==="Off"||mode==="Nghỉ"
      ||mode==="Nghỉ phép";
  }
  function iso(d){
    return d.getFullYear()+"-"
      +String(d.getMonth()+1).padStart(2,"0")+"-"
      +String(d.getDate()).padStart(2,"0");
  }
  function fmt(d){
    return String(d.getDate()).padStart(2,"0")+"/"
      +String(d.getMonth()+1).padStart(2,"0");
  }
  function addDays(d,n){
    var x=new Date(d.getFullYear(),d.getMonth(),d.getDate());
    x.setDate(x.getDate()+n);return x;
  }
  function personOf(row,name){
    var key=row&&row.getAttribute("data-ws-person");
    var people=typeof wsPeople==="function"?wsPeople():[];
    if(key){
      var cut=key.indexOf("|");
      var dept=key.slice(0,cut),who=key.slice(cut+1);
      return people.filter(function(p){
        return p.dept===dept&&p.name===who;})[0]
        ||{name:who,dept:dept,mode:"Offline"};
    }
    return people.filter(function(p){
      return p.name===name;})[0]
      ||{name:name,dept:"sale",mode:"Offline"};
  }
  function dateOf(cell,idx){
    var table=cell.closest("table");
    var input=document.getElementById("wsWeekDate");
    if(input&&input.value){
      var p=input.value.split("-").map(Number);
      if(p.length===3)return addDays(new Date(p[0],p[1]-1,p[2]),idx);
    }
    var th=table&&table.querySelectorAll("thead th")[idx+1];
    var m=th&&th.textContent.match(/(\d{1,2})\/(\d{1,2})/);
    var year=typeof WS_TODAY!=="undefined"
      ?WS_TODAY.getFullYear():new Date().getFullYear();
    if(m)return new Date(year,Number(m[2])-1,Number(m[1]));
    return addDays(new Date(),idx);
  }
  function modeOf(person,date){
    var code=typeof saleShiftCode==="function"
      ?saleShiftCode(person,date):"";
    if(code==="P")return "Nghỉ phép";
    if(code==="S")return "Sáng";
    if(code==="C")return "Chiều";
    if(code==="NGHI")return "Off";
    var mode=typeof wsModeOn==="function"
      ?wsModeOn(person,date):"cty";
    return mode==="online"?"Online"
      :mode==="parttime"?"Parttime"
      :mode==="off"?"Off":"Offline";
  }
  function paint(){
    document.querySelectorAll(
      ".week-table button[aria-label^='Sửa đăng ký lịch'],"
      +".ws-week-table button[aria-label^='Sửa đăng ký lịch']")
      .forEach(function(btn){btn.remove();});
    document.querySelectorAll(
      ".week-table tbody td.wk-cell,"
      +".ws-week-table tbody td.wk-cell")
      .forEach(function(cell){
        if(adminLike()){
          cell.setAttribute("tabindex","0");
          cell.setAttribute("role","button");
          cell.style.cursor="pointer";
          cell.title="Bấm để sửa ô này";
        }else{
          cell.removeAttribute("tabindex");
          cell.removeAttribute("role");
          cell.style.cursor="";
          cell.removeAttribute("title");
        }
      });
  }
  function openCell(cell){
    if(!adminLike()||!cell)return;
    var row=cell.closest("tr");
    var nameEl=row&&row.querySelector(".wk-name b");
    var name=nameEl?nameEl.textContent
      .replace(/\s*\(bạn\)\s*$/,"").trim():"";
    if(!name)return;
    var idx=cell.cellIndex-1;
    if(idx<0||idx>6)return;
    var date=dateOf(cell,idx);
    var monday=addDays(date,-idx);
    var labels=DOW.map(function(d,i){
      return d+" "+fmt(addDays(monday,i));});
    pending={name:name,person:personOf(row,name),
      date:date,iso:iso(date),idx:idx,labels:labels,
      mode:modeOf(personOf(row,name),date)};
    if(typeof WEEK_DAYS!=="undefined")WEEK_DAYS=labels.slice();
    openForm("schedule-edit",name);
    var day=document.getElementById("f_day");
    if(day){
      day.innerHTML=labels.map(function(x){
        return '<option value="'+x+'">'+x+"</option>";}).join("");
      day.value=labels[idx];
    }
    var mode=document.getElementById("f_mode");
    if(mode){
      mode.value=pending.mode;
      mode.dispatchEvent(new Event("change",{bubbles:true}));
    }
    var hours=document.getElementById("f_hours");
    if(hours&&!noHours(pending.mode)){
      var custom=(state.shiftTimes||{})[name+"|"+pending.iso];
      var person=pending.person;
      var fixed=typeof fixedShiftSpan==="function"
        ?fixedShiftSpan(person):"";
      hours.value=custom||fixed||hours.value||"";
    }
    var sub=document.querySelector(".modal .m-sub,.modal .sub");
    if(sub)sub.textContent=name+" · "+labels[idx]+"/"
      +date.getFullYear();
  }
  document.addEventListener("click",function(e){
    if(!e.target.closest)return;
    var cell=e.target.closest(
      ".week-table tbody td.wk-cell,"
      +".ws-week-table tbody td.wk-cell");
    if(!cell||!adminLike())return;
    e.preventDefault();e.stopPropagation();
    e.stopImmediatePropagation();
    openCell(cell);
  },true);
  document.addEventListener("keydown",function(e){
    if(e.key!=="Enter"&&e.key!==" ")return;
    var cell=e.target.closest&&e.target.closest(
      ".week-table tbody td.wk-cell,"
      +".ws-week-table tbody td.wk-cell");
    if(!cell||!adminLike())return;
    e.preventDefault();e.stopPropagation();
    openCell(cell);
  },true);
  if(typeof formSaveHook==="function"){
    var origHook=formSaveHook;
    formSaveHook=function(name,arg,v,photoState){
      if(name!=="schedule-edit"||!pending||arg!==pending.name)
        return origHook(name,arg,v,photoState);
      if(!adminLike()){
        toast("err","Chỉ Admin sửa lịch tại bảng");
        return "stop";
      }
      var p=pending.person,isoDay=pending.iso,idx=pending.idx;
      var base=(state.workForms&&state.workForms[arg])
        ||p.mode||"Offline";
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
      state.wsCalModes=state.wsCalModes||{};
      state.wsCalRegistered=state.wsCalRegistered||{};
      state.saleShiftCodes=state.saleShiftCodes||{};
      state.shiftTimes=state.shiftTimes||{};
      state.wsCalModes[p.dept+"|"+arg+"|"+isoDay]=key;
      state.wsCalRegistered[p.dept+"|"+arg+"|"+isoDay]=true;
      state.saleShiftCodes[arg+"|"+isoDay]=code;
      var hours=String(v.hours||"").trim();
      if(noHours(v.mode))delete state.shiftTimes[arg+"|"+isoDay];
      else if(hours)state.shiftTimes[arg+"|"+isoDay]=hours;
      else if(code==="S"||code==="C"){
        var fixed=typeof fixedShiftPortion==="function"
          ?fixedShiftPortion(p,code):"";
        if(fixed)state.shiftTimes[arg+"|"+isoDay]=fixed;
        else delete state.shiftTimes[arg+"|"+isoDay];
      }else delete state.shiftTimes[arg+"|"+isoDay];
      if(p.dept==="sale"){
        state.scheduleWeek=state.scheduleWeek||{};
        if(!state.scheduleWeek[arg])
          state.scheduleWeek[arg]=
            ["cty","cty","cty","cty","cty","online","off"];
        state.scheduleWeek[arg][idx]=key;
        state.calModes=state.calModes||{};
        state.calRegistered=state.calRegistered||{};
        state.calModes[arg+"|"+isoDay]=key;
        state.calRegistered[arg+"|"+isoDay]=true;
      }
      if(!noHours(v.mode)&&v.mode!=="Sáng"&&v.mode!=="Chiều"){
        state.workForms=state.workForms||{};
        state.workForms[arg]=v.mode;
        p.mode=v.mode;
      }
      var actor=DEPTS[state.dept].user;
      var detail=v.day+": "+v.mode
        +(noHours(v.mode)?""
          :(state.shiftTimes[arg+"|"+isoDay]
            ?" · "+state.shiftTimes[arg+"|"+isoDay]:""));
      if(typeof pushNotif==="function")
        pushNotif(p.dept,"he-thong",
          actor+" đã sửa đăng ký lịch của "+arg,detail);
      if(typeof pushActivity==="function")
        pushActivity(actor,"Sửa đăng ký lịch của "+arg,detail);
      pending=null;
      return "act";
    };
    window.formSaveHook=formSaveHook;
  }
  if(typeof renderScreen==="function"){
    var origRenderScreen=renderScreen;
    renderScreen=function(opts){
      var out=origRenderScreen(opts);
      paint();
      return out;
    };
    window.renderScreen=renderScreen;
  }
  if(document.readyState==="loading")
    document.addEventListener("DOMContentLoaded",paint);
  else paint();
})();
