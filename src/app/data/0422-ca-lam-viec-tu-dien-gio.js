"use strict";
/* v2.201226.17 (June 20/12/2026): bỏ lựa chọn ca gộp.
   Làm theo giờ mặc định không phải đăng ký ca; form hiện
   "Theo mặc định" cùng thời gian mặc định đã cài. Ca đăng ký
   riêng chỉ còn Ca sáng / Ca tối / Nghỉ phép / Nghỉ đột xuất.
   Mã dữ liệu cũ giữ nguyên: ""=Theo mặc định, S=Ca sáng,
   C=Ca tối, P=Nghỉ phép, Đ=Nghỉ đột xuất. */
(function(){
  var WORK_FORMS=["Online","Offline","Parttime","Partner"];
  var SHIFTS=["Theo mặc định","Ca sáng","Ca tối",
    "Nghỉ phép","Nghỉ đột xuất"];
  function noHours(form,shift){
    return form==="Partner"||shift==="Nghỉ phép"
      ||shift==="Nghỉ đột xuất";
  }
  if(typeof FORMS!=="undefined"&&FORMS["schedule-edit"]){
    FORMS["schedule-edit"].t="Sửa đăng ký lịch";
    FORMS["schedule-edit"].sub=
      "Admin/HCNS/Giám đốc sửa tại bảng lịch · hình thức tách khỏi ca";
    FORMS["schedule-edit"].done=function(v){
      return "Đã đổi đăng ký "+v.day+" · "+v.form+" · "+v.shift
        +(noHours(v.form,v.shift)||!String(v.hours||"").trim()
          ?"":" · giờ làm "+String(v.hours).trim());
    };
    FORMS["schedule-edit"].fields=[
      ["day","Ngày","select",
        typeof WEEK_DAYS!=="undefined"?WEEK_DAYS:[]],
      ["form","Hình thức","select",WORK_FORMS],
      ["shift","Ca","select",SHIFTS],
      ["hours","Giờ làm","text","",
        "Tự điền theo ca đã chọn"]];
  }
  function personOf(name){
    var people=typeof wsPeople==="function"?wsPeople():[];
    var found=people.filter(function(p){
      return p.name===name;})[0];
    if(found)return found;
    if(typeof salePerson==="function"){
      var sale=salePerson(name);
      if(sale)return sale;
    }
    return {name:name,dept:"sale",mode:"Offline"};
  }
  function formOf(person){
    var f=(state.workForms||{})[person.name]
      ||person.mode||person.form||"Offline";
    if(f==="Đối tác")f="Partner";
    return WORK_FORMS.indexOf(f)>=0?f:"Offline";
  }
  function hoursFor(form,shift,person){
    if(noHours(form,shift))return "";
    if(shift==="Ca sáng"){
      return (typeof fixedShiftPortion==="function"
        &&fixedShiftPortion(person,"S"))||"08:30–12:00";
    }
    if(shift==="Ca tối"){
      return (typeof fixedShiftPortion==="function"
        &&fixedShiftPortion(person,"C"))||"13:30–18:00";
    }
    if(form==="Parttime"&&shift!=="Theo mặc định"){
      return person.workHours||person.workTime
        ||"08:30–12:00";
    }
    /* Theo mặc định: hiện đúng các đoạn giờ đã cài, không
       rút thành một khoảng và không tạo giờ đăng ký riêng. */
    return (typeof fixedShiftOf==="function"
      &&fixedShiftOf(person))
      ||person.workHours||person.workTime
      ||"08:30–18:00";
  }
  function fillSelect(el,options,fallback){
    if(!el)return fallback;
    var current=el.value;
    el.innerHTML=options.map(function(x){
      return '<option value="'+x+'">'+x+"</option>";
    }).join("");
    el.value=options.indexOf(current)>=0?current:fallback;
    return el.value;
  }
  function paint(name,force){
    var form=document.getElementById("f_form");
    var shift=document.getElementById("f_shift");
    var hours=document.getElementById("f_hours");
    var wrap=document.querySelector('[data-field="hours"]');
    if(!form||!shift||!hours)return;
    var person=personOf(name);
    fillSelect(form,WORK_FORMS,formOf(person));
    fillSelect(shift,SHIFTS,"Theo mặc định");
    var hide=noHours(form.value,shift.value);
    if(wrap)wrap.style.display=hide?"none":"";
    hours.disabled=hide;
    hours.required=false;
    var byDefault=shift.value==="Theo mặc định"
      &&form.value!=="Parttime";
    hours.readOnly=byDefault;
    hours.title=byDefault?"Giờ mặc định đã cài":"";
    if(hide){hours.value="";return;}
    if(byDefault||force||!hours.value)
      hours.value=hoursFor(form.value,shift.value,person);
  }
  if(typeof openForm==="function"){
    var origOpenForm=openForm;
    openForm=function(name,arg){
      var out=origOpenForm(name,arg);
      if(name==="schedule-edit"){
        paint(arg,false);
        ["f_form","f_shift"].forEach(function(id){
          var el=document.getElementById(id);
          if(el&&!el.dataset.shiftHoursBound){
            el.dataset.shiftHoursBound="1";
            el.addEventListener("change",function(){
              paint(arg,true);
            });
          }
        });
        setTimeout(function(){paint(arg,false);},0);
      }
      return out;
    };
    window.openForm=openForm;
  }
  window.vitotWorkForms=WORK_FORMS.slice();
  window.vitotScheduleShifts=SHIFTS.slice();
  window.vitotScheduleShiftHours=hoursFor;
})();
