"use strict";
/* v93 (June 20/12/2026): form sửa lịch có Ca làm việc
   cố định để chọn; chọn ca tự điền giờ tương ứng. */
(function(){
  var SHIFTS=["Sáng","Chiều","Offline","Online",
    "Parttime","Off","Nghỉ phép"];
  function noHours(mode){
    return mode==="Off"||mode==="Nghỉ phép";
  }
  if(typeof FORMS!=="undefined"&&FORMS["schedule-edit"]){
    /* v95 dọn trùng: form lịch định nghĩa duy nhất tại đây;
       0417 không còn ghi đè form rồi bị file này ghi đè tiếp. */
    FORMS["schedule-edit"].t="Sửa đăng ký lịch";
    FORMS["schedule-edit"].sub="Chỉ Admin sửa tại bảng lịch";
    FORMS["schedule-edit"].done=function(v){
      return "Đã đổi đăng ký "+v.day+" thành "+v.mode
        +(noHours(v.mode)||!String(v.hours||"").trim()
          ?"":" · giờ làm "+String(v.hours).trim());
    };
    FORMS["schedule-edit"].fields=[
      ["day","Ngày","select",
        typeof WEEK_DAYS!=="undefined"?WEEK_DAYS:[]],
      ["mode","Ca làm việc","select",SHIFTS],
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
  function hoursFor(mode,person){
    if(noHours(mode))return "";
    if(mode==="Sáng"){
      return (typeof fixedShiftPortion==="function"
        &&fixedShiftPortion(person,"S"))
        ||"08:30–12:00";
    }
    if(mode==="Chiều"){
      return (typeof fixedShiftPortion==="function"
        &&fixedShiftPortion(person,"C"))
        ||"13:30–18:00";
    }
    if(mode==="Parttime"){
      return person.workHours||person.workTime
        ||"08:30–12:00";
    }
    return (typeof fixedShiftSpan==="function"
      &&fixedShiftSpan(person))
      ||person.workHours||person.workTime
      ||"08:30–18:00";
  }
  function paint(name,force){
    var mode=document.getElementById("f_mode");
    var hours=document.getElementById("f_hours");
    var wrap=document.querySelector('[data-field="hours"]');
    if(!mode||!hours)return;
    var label=document.querySelector(
      '[data-field="mode"] label');
    if(label)label.textContent="Ca làm việc";
    var current=mode.value;
    mode.innerHTML=SHIFTS.map(function(x){
      return '<option value="'+x+'">'+x+"</option>";
    }).join("");
    mode.value=SHIFTS.indexOf(current)>=0
      ?current:"Offline";
    var hide=noHours(mode.value);
    if(wrap)wrap.style.display=hide?"none":"";
    hours.disabled=hide;
    hours.required=false;
    if(hide){hours.value="";return;}
    var person=personOf(name);
    var expected=hoursFor(mode.value,person);
    var full=(typeof fixedShiftSpan==="function"
      &&fixedShiftSpan(person))||"";
    /* Mở từ ô lịch: giờ tùy chỉnh riêng được giữ; riêng
       Sáng/Chiều nếu đang bị điền giờ cả ngày thì sửa
       thành giờ của ca. Khi June tự đổi ca thì luôn
       tự điền giờ ca mới. */
    if(force||!hours.value
        ||((mode.value==="Sáng"||mode.value==="Chiều")
          &&hours.value===full))
      hours.value=expected;
  }
  if(typeof openForm==="function"){
    var origOpenForm=openForm;
    openForm=function(name,arg){
      var out=origOpenForm(name,arg);
      if(name==="schedule-edit"){
        paint(arg,false);
        var mode=document.getElementById("f_mode");
        if(mode&&!mode.dataset.shiftHoursBound){
          mode.dataset.shiftHoursBound="1";
          mode.addEventListener("change",function(){
            paint(arg,true);
          });
        }
        /* openCell đặt ngày/ca/giờ sau openForm; chạy lại
           ở cuối lượt để nhãn, danh sách ca và giờ đúng. */
        setTimeout(function(){paint(arg,false);},0);
      }
      return out;
    };
    window.openForm=openForm;
  }
  window.vitotScheduleShifts=SHIFTS.slice();
  window.vitotScheduleShiftHours=hoursFor;
})();
