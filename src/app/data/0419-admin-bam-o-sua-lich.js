"use strict";
/* v88 (June 20/12/2026): bỏ bút cạnh tên Sale trong bảng
   lịch; Admin bấm trực tiếp ô của nhân sự mọi bộ phận để
   sửa đúng người, đúng ngày trong ô. */
(function(){
  var pending=null;
  var DOW=["T2","T3","T4","T5","T6","T7","CN"];
  function adminLike(){
    return state.dept==="hcns"||(typeof isAdminLike==="function"
      ?isAdminLike():state.dept==="admin");
  }
  function ownRow(cell){
    var row=cell&&cell.closest("tr");
    return !!(row&&row.classList.contains("me"));
  }
  function canEditCell(cell){
    return adminLike()||(ownRow(cell)&&state.schedOpen!==false);
  }
  function noHours(mode){
    return mode==="Off"||mode==="Nghỉ"
      ||mode==="Nghỉ phép"||mode==="Nghỉ đột xuất"
      ||mode==="Partner";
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
    var mode=typeof wsModeOn==="function"
      ?wsModeOn(person,date):"cty";
    if(mode==="partner")return "Partner";
    if(mode==="online")return "Online";
    if(mode==="parttime")return "Parttime";
    if(mode==="cty")return "Offline";
    var base=(state.workForms||{})[person.name]
      ||person.mode||"Offline";
    return base==="Đối tác"?"Partner":base;
  }
  function shiftOf(person,date){
    var code=typeof saleShiftCode==="function"
      ?saleShiftCode(person,date):"";
    if(code==="P")return "Nghỉ phép";
    if(code==="Đ")return "Nghỉ đột xuất";
    if(code==="S")return "Ca sáng";
    if(code==="C")return "Ca tối";
    if(code==="NGHI")return "Nghỉ phép";
    return "Theo mặc định";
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
        /* Mọi người focus/chạm ô để xem tooltip giờ làm (0466);
           chỉ Admin có role button + bấm sửa. Không dùng title
           native để tránh tooltip đôi. */
        cell.setAttribute("tabindex","0");
        cell.removeAttribute("title");
        if(canEditCell(cell)){
          cell.setAttribute("role","button");
          cell.style.cursor="pointer";
        }else{
          cell.removeAttribute("role");
          cell.style.cursor="";
        }
      });
  }
  function openCell(cell){
    if(!cell)return;
    if(!adminLike()){
      if(!ownRow(cell))return;
      if(state.schedOpen===false){
        toast("err","Đăng kí lịch chưa mở theo ngày auto đã cấu hình");return;
      }
      var idx0=cell.cellIndex-1;
      if(idx0<0||idx0>6)return;
      if(typeof wsOpenCalDay==="function")wsOpenCalDay(iso(dateOf(cell,idx0)));
      return;
    }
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
      date:date,iso:iso(date),idx:idx,monday:monday,labels:labels,
      mode:modeOf(personOf(row,name),date),
      shift:shiftOf(personOf(row,name),date)};
    if(typeof WEEK_DAYS!=="undefined")WEEK_DAYS=labels.slice();
    openForm("schedule-edit",name);
    var day=document.getElementById("f_day");
    if(day){
      day.innerHTML=labels.map(function(x){
        return '<option value="'+x+'">'+x+"</option>";}).join("");
      day.value=labels[idx];
    }
    var mode=document.getElementById("f_form");
    if(mode){
      mode.value=pending.mode;
      mode.dispatchEvent(new Event("change",{bubbles:true}));
    }
    var shiftEl=document.getElementById("f_shift");
    if(shiftEl){
      shiftEl.value=pending.shift;
      shiftEl.dispatchEvent(new Event("change",{bubbles:true}));
    }
    var hours=document.getElementById("f_hours");
    if(hours&&!noHours(pending.mode)&&!noHours(pending.shift)){
      var custom=(state.shiftTimes||{})[name+"|"+pending.iso];
      var person=pending.person;
      var fixed=typeof fixedShiftOf==="function"
        ?fixedShiftOf(person):"";
      var portion=(pending.shift==="Ca sáng"
          ||pending.shift==="Ca tối")
        &&typeof fixedShiftPortion==="function"
        ?fixedShiftPortion(person,
          pending.shift==="Ca sáng"?"S":"C"):"";
      hours.value=pending.shift==="Theo mặc định"
          &&pending.mode!=="Parttime"
        ?(fixed||hours.value||"")
        :(custom||portion||fixed||hours.value||"");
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
    if(!cell||!canEditCell(cell))return;
    e.preventDefault();e.stopPropagation();
    e.stopImmediatePropagation();
    openCell(cell);
  },true);
  document.addEventListener("keydown",function(e){
    if(e.key!=="Enter"&&e.key!==" ")return;
    var cell=e.target.closest&&e.target.closest(
      ".week-table tbody td.wk-cell,"
      +".ws-week-table tbody td.wk-cell");
    if(!cell||!canEditCell(cell))return;
    e.preventDefault();e.stopPropagation();
    openCell(cell);
  },true);
  if(typeof formSaveHook==="function"){
    var origHook=formSaveHook;
    formSaveHook=function(name,arg,v,photoState){
      if(name!=="schedule-edit"||!pending||arg!==pending.name)
        return origHook(name,arg,v,photoState);
      if(!adminLike()){
        toast("err","Chỉ Admin/HCNS/Giám đốc sửa lịch tại bảng");
        return "stop";
      }
      /* Đổi Ngày ngay trong form phải đổi luôn ngày áp state;
         trước đây state ghi ngày ô cũ, lưu bền ghi ngày mới. */
      var dayIdx=pending.labels.indexOf(v&&v.day);
      if(dayIdx>=0&&dayIdx!==pending.idx){
        pending.idx=dayIdx;
        pending.date=addDays(pending.monday,dayIdx);
        pending.iso=iso(pending.date);
      }
      var out=window.vitotApplyScheduleEdit
        ?window.vitotApplyScheduleEdit(pending.person,arg,pending.iso,pending.idx,v)
        :origHook(name,arg,v,photoState);
      pending=null;
      return out;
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
