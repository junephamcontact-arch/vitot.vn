"use strict";
/* v98 KHẨN (June 20/12/2026): lịch nhân viên đăng kí xong,
   load lại về như cũ.
   Gốc: bấm ngày/ca trên lịch (0351/0292/0140) chỉ đổi state
   trình duyệt + toast, không đi qua handleAct nên snapshot
   0394 không hề được lưu; có lưu nhờ thao tác khác thì
   snapshot dùng chung một bản ghi toàn cục bị người/màn khác
   ghi đè, bị cắt khi quá trần, map lịch bị trần 300 ô.
   Sửa: sau mỗi đăng kí, ghi bản ghi riêng schedule-register
   (server chờ ghi bền Neon mới đáp) + lưu snapshot ngay.
   Server gộp khóa lịch từng ô, bản ghi riêng thắng snapshot
   khi tải lại (0394 applyWorkflow). */
(function(){
  function me(){
    var u=window.VITOT_AUTH_USER||{};
    var person=null;
    try{ person=typeof wsMe==="function"?wsMe():null; }catch(e){}
    return {
      name:u.name||(person&&person.name)||"",
      dept:u.dept||(person&&person.dept)||state.dept||""
    };
  }
  function entryFor(name,dept,iso){
    if(!name||!/^\d{4}-\d{2}-\d{2}$/.test(String(iso||"")))
      return null;
    var modeKey=(state.wsCalModes||{})[dept+"|"+name+"|"+iso]
      ||(state.calModes||{})[name+"|"+iso]||"";
    var code=(state.saleShiftCodes||{})[name+"|"+iso]||"";
    if(!modeKey&&!code)return null;
    var form=modeKey==="online"?"Online"
      :modeKey==="parttime"?"Parttime"
      :modeKey==="partner"?"Partner"
      :modeKey==="off"?(((state.workForms||{})[name]==="Đối tác")
        ?"Partner":(state.workForms||{})[name]||"Offline")
      :"Offline";
    var shiftLabel={S:"Ca sáng",C:"Ca tối",P:"Nghỉ phép",
      "Đ":"Nghỉ đột xuất","":"Theo mặc định"}[code]||code;
    return {name:name,dept:dept,date:iso,modeKey:modeKey||"cty",
      code:code,shift:shiftLabel,form:form,mode:form,
      /* Theo mặc định không lưu giờ riêng: giờ mặc định đổi
         ở Hình thức mặc định là lịch tự hiện theo. Parttime
         vẫn lưu giờ đăng ký từng ngày. */
      hours:(modeKey==="off"||modeKey==="partner"
          ||(!code&&modeKey!=="parttime"))?""
        :((state.shiftTimes||{})[name+"|"+iso]||"")};
  }
  var saveSeq=0;
  function saveEntries(entries,label){
    entries=(entries||[]).filter(Boolean);
    if(!entries.length)return;
    if(state.schedOpen===false
        &&!((typeof isAdminLike==="function"&&isAdminLike())||state.dept==="hcns"))
      return; /* khóa: handler gốc đã báo, server chặn nữa */
    var seq=++saveSeq;
    if(window.vitotPersistSnapshot)
      window.vitotPersistSnapshot("schedule-register",
        label||"Đăng kí lịch",{},true);
    if(!window.vitotApiFetch)return;
    window.vitotApiFetch("/api/workflow",
      {action:"schedule-register",entries:entries,slim:1})
    .then(function(j){
      if(seq!==saveSeq)return;
      if(j&&j.records){
        window.__vtScheduleSavedAt=Date.now();
        /* Ngày nghỉ đầu tuần được máy chủ tự ghi nhận thành bản
           ghi nghỉ/lương; nạp lại đúng scope people để Đơn từ,
           Nghỉ phép, chấm công và lương hiện ngay, không chờ F5. */
        var hasRest=entries.some(function(e){
          return e.modeKey==="off"||["P","Đ","OFF","NGHI"]
            .indexOf(String(e.code||"").toUpperCase())>=0;});
        if(hasRest&&window.vitotReloadData)
          window.vitotReloadData("people");
      }
    }).catch(function(e){
      if(typeof toast==="function")
        toast("err","Chưa lưu được lịch: "
          +((e&&e.message)||e)
          +" · đăng kí lại giúp tao");
    });
  }
  window.vitotSaveScheduleEntries=saveEntries;
  /* 27/12/2026 GỐC LỖI không sửa được ca: các đường trong file
     này gọi saveEntries nội bộ nên bypass wrapper 0427 ghi
     nguồn chuẩn chấm công — Admin sửa chỉ ghi workflow, lịch
     tuần bị nguồn chuẩn ghi đè lại, chấm công không đổi.
     Mọi đường lưu phải đi qua window.vitotSaveScheduleEntries
     (0427 bọc: canonical trước, workflow sau). */
  function saveViaCanonical(entries,label){
    var fn=window.vitotSaveScheduleEntries;
    if(typeof fn==="function"&&fn!==saveEntries)fn(entries,label);
    else saveEntries(entries,label);
  }
  function saveSelf(iso,label){
    var who=me();
    /* Handler gốc chạy trước (đăng kí ở capture document,
       lớp này nạp sau nên listener chạy sau) — state đã đổi.
       setTimeout 0 để chắc modal/handler phụ xong hẳn. */
    setTimeout(function(){
      saveViaCanonical([entryFor(who.name,who.dept,iso)],label);
    },0);
  }
  document.addEventListener("click",function(e){
    if(!e.target.closest)return;
    var shift=e.target.closest("[data-sale-shift]");
    var custom=e.target.closest("[data-sale-shift-custom]");
    var mode=e.target.closest("[data-ws-cal-mode]");
    var cal=e.target.closest("[data-cal-mode]");
    var form=e.target.closest("[data-work-form]");
    if(form){
      /* Đổi hình thức mặc định: lưu snapshot ngay (workForms),
         chưa tạo đăng kí ngày. */
      setTimeout(function(){
        if(window.vitotPersistSnapshot)
          window.vitotPersistSnapshot("work-form",
            "Đổi hình thức làm việc",{},true);
      },0);
      return;
    }
    if(shift)saveSelf(shift.getAttribute("data-sale-shift-date"),
      "Đăng kí lịch");
    else if(custom)saveSelf(custom.getAttribute("data-sale-shift-custom"),
      "Đăng kí giờ lịch");
    else if(mode)saveSelf(mode.getAttribute("data-ws-cal-date"),
      "Đăng kí lịch");
    else if(cal){
      var p=String(cal.getAttribute("data-cal-date")||"")
        .split("|").map(Number);
      if(p.length===3)saveSelf(p[0]+"-"
        +String(p[1]+1).padStart(2,"0")+"-"
        +String(p[2]).padStart(2,"0"),"Đăng kí lịch");
    }
  },true);
  /* Đăng kí nhanh cả tháng + hình thức ngày mai qua handleAct:
     handler gốc đổi state xong mới tới lượt lưu ở đây. */
  if(typeof handleAct==="function"){
    var origHandleAct=handleAct;
    handleAct=function(kind,arg,label,el){
      var out=origHandleAct(kind,arg,label,el);
      if(kind==="reg-bulk"){
        var who=me(),y=state.wsCalYear,m=state.wsCalMonth;
        var prefix=who.dept+"|"+who.name+"|"+y+"-"
          +String(m+1).padStart(2,"0")+"-";
        /* k = dept|name|yyyy-mm-dd: lấy 10 ký tự cuối làm ngày */
        var entries=Object.keys(state.wsCalModes||{})
          .filter(function(k){return k.indexOf(prefix)===0;})
          .map(function(k){
            return entryFor(who.name,who.dept,k.slice(-10));
          });
        setTimeout(function(){
          saveViaCanonical(entries,"Đăng kí lịch tháng");
        },0);
      }else if(kind==="common-att-tomorrow"){
        var t=new Date();t.setDate(t.getDate()+1);
        var iso=t.getFullYear()+"-"
          +String(t.getMonth()+1).padStart(2,"0")+"-"
          +String(t.getDate()).padStart(2,"0");
        saveSelf(iso,"Đăng kí lịch ngày mai");
      }
      return out;
    };
    window.handleAct=handleAct;
  }
  /* Admin sửa ô lịch (form schedule-edit): lưu bản ghi riêng
     cho đúng nhân sự/ngày sau khi logic gốc áp state. */
  if(typeof formSaveHook==="function"){
    var origHook=formSaveHook;
    formSaveHook=function(name,arg,v,photoState){
      var out=origHook(name,arg,v,photoState);
      if(name==="schedule-edit"&&out!=="stop"){
        var m=String(v&&v.day||"").match(/(\d{1,2})\/(\d{1,2})/);
        if(m){
          /* 28/12/2026: tuần chéo năm (28/12–03/01) không lấy
             năm của thứ Hai cho ngày tháng 1 — trước đây lưu
             2026-01-03 thay vì 2027-01-03 nên reload về cũ.
             Suy ngày thật từ thứ Hai của tuần đang xem + vị trí
             dd/mm khớp trong 7 ngày. */
          var input=document.getElementById("wsWeekDate");
          var iso="";
          if(input&&/^\d{4}-\d{2}-\d{2}$/.test(input.value)){
            var bp=input.value.split("-").map(Number);
            for(var di=0;di<7;di++){
              var dd=new Date(bp[0],bp[1]-1,bp[2]+di);
              if(dd.getDate()===Number(m[1])
                  &&dd.getMonth()+1===Number(m[2])){
                iso=dd.getFullYear()+"-"
                  +String(dd.getMonth()+1).padStart(2,"0")+"-"
                  +String(dd.getDate()).padStart(2,"0");
                break;
              }
            }
          }
          if(!iso){
            var nowY=new Date().getFullYear();
            var cand=new Date(nowY,Number(m[2])-1,Number(m[1]));
            if(cand<new Date(nowY,0,1))cand.setFullYear(nowY+1);
            iso=cand.getFullYear()+"-"
              +String(cand.getMonth()+1).padStart(2,"0")+"-"
              +String(cand.getDate()).padStart(2,"0");
          }
          var people=[];
          try{people=typeof wsPeople==="function"?wsPeople():[];}
          catch(e){}
          var person=people.filter(function(p){
            return p.name===arg;})[0]
            ||(state.ktRoster||[]).filter(function(p){
              return p.name===arg;})[0]
            ||{name:arg,dept:"sale"};
          setTimeout(function(){
            saveViaCanonical([entryFor(arg,person.dept||"sale",iso)],
              "Sửa đăng ký lịch của "+arg);
          },0);
        }
      }
      return out;
    };
    window.formSaveHook=formSaveHook;
  }
})();
