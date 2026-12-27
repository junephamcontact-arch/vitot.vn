"use strict";
/* June 27/12/2026: auto mở đăng kí lịch đúng một thứ trong tuần
   do Admin/HCNS/Giám đốc chọn; tắt auto đăng kí tự do. Máy chủ
   là chốt cuối, client chỉ sơn trạng thái + gửi cấu hình. */
(function(){
  var DOW=["","Thứ 2","Thứ 3","Thứ 4","Thứ 5","Thứ 6","Thứ 7","Chủ nhật"];
  function privileged(){
    var u=window.VITOT_AUTH_USER||{};
    return state.dept==="admin"||state.dept==="hcns"||state.dept==="giamdoc"
      ||u.dept==="admin"||u.dept==="hcns"||u.dept==="giamdoc"
      ||(typeof isAdminLike==="function"&&isAdminLike());
  }
  window.vitotSchedulePrivileged=privileged;
  function applyPolicy(policy){
    if(!policy)return;
    state.schedPolicy=policy;
    state.schedAuto=policy.auto===true;
    state.schedAutoWeekday=Number(policy.weekday)||6;
    state.schedOpen=policy.open===true||privileged();
    paintScheduleControls();
  }
  window.vitotApplySchedulePolicy=applyPolicy;
  function paintScheduleButtons(){
    document.querySelectorAll('button[data-label="Đăng kí lịch tháng"]')
    .forEach(function(btn){
      btn.disabled=!state.schedOpen;
      btn.classList.toggle("vt-btn-disabled",!state.schedOpen);
      if(state.schedOpen){btn.removeAttribute("aria-disabled");btn.removeAttribute("title");}
      else{btn.setAttribute("aria-disabled","true");btn.title="Đăng kí lịch chưa mở";}
    });
  }
  window.vitotPaintScheduleButtons=paintScheduleButtons;
  var SEL='[data-work-form],[data-sale-shift],[data-sale-shift-custom],[data-act="reg-bulk"],[data-act="common-att-tomorrow"],#shiftFrom,#shiftTo';
  function paintScheduleControls(){
    paintScheduleButtons();
    document.body.classList.toggle("sched-locked",!state.schedOpen);
    document.querySelectorAll(SEL).forEach(function(el){
      if(!state.schedOpen&&!el.disabled){
        el.setAttribute("data-sched-was-enabled","1");el.disabled=true;
        el.classList.add("vt-btn-disabled");el.setAttribute("aria-disabled","true");
        el.title="Đăng kí lịch chưa mở";
      }else if(state.schedOpen&&el.getAttribute("data-sched-was-enabled")==="1"){
        el.disabled=false;el.classList.remove("vt-btn-disabled");
        el.removeAttribute("aria-disabled");el.removeAttribute("title");
        el.removeAttribute("data-sched-was-enabled");
      }
    });
  }
  window.vitotPaintScheduleControls=paintScheduleControls;
  var loading=null;
  window.vitotLoadSchedulePolicy=function(force){
    if(!window.vitotApiFetch)return Promise.resolve(state.schedPolicy);
    if(loading&&!force)return loading;
    loading=window.vitotApiFetch("/api/schedule-policy").then(function(j){
      applyPolicy(j&&j.schedulePolicy);return state.schedPolicy;
    }).catch(function(){return state.schedPolicy;})
    .finally(function(){loading=null;});
    return loading;
  };
  schedBannerHTML=function(){
    var p=state.schedPolicy||{auto:false,open:true,weekday:6};
    var status=!p.auto?"Đăng kí lịch tự do"
      :p.open?"Đang mở đăng kí lịch hôm nay ("+DOW[p.weekday]+")"
      :"Đăng kí lịch chỉ mở vào "+DOW[p.weekday];
    var controls="";
    if(privileged()){
      controls='<label style="display:flex;gap:6px;align-items:center">'
        +'<input type="checkbox" id="schedAutoToggle" '+(p.auto?"checked":"")+'> Auto mở</label>'
        +'<select id="schedAutoWeekday" aria-label="Thứ tự mở đăng kí lịch">'
        +[1,2,3,4,5,6,7].map(function(d){
          return '<option value="'+d+'"'+(Number(p.weekday)===d?" selected":"")+'>'+DOW[d]+'</option>';
        }).join("")+'</select>'
        +'<button type="button" class="btn primary sm" data-act="sched-policy-save">Lưu</button>';
    }
    return '<div class="panel sched-banner"><div class="panel-head" style="margin-bottom:0">'
      +'<span class="chip green">'+ic("cal")+'</span><h3>'+esc(status)+'</h3>'
      +'<div class="ws-tools" style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">'+controls+'</div>'
      +'</div></div>';
  };
  var origHandleAct=handleAct;
  handleAct=function(kind,arg,label,el){
    if(kind==="sched-policy-save"){
      if(!privileged()){toast("err","Chỉ Admin, HCNS hoặc Giám đốc cấu hình lịch");return;}
      var auto=!!document.getElementById("schedAutoToggle")?.checked;
      var weekday=Number(document.getElementById("schedAutoWeekday")?.value)||6;
      window.vitotApiFetch("/api/schedule-policy",{auto:auto,weekday:weekday})
      .then(function(j){applyPolicy(j.schedulePolicy);
        toast("ok",auto?"Đã bật auto mở đăng kí lịch "+DOW[weekday]:"Đã tắt auto, đăng kí lịch tự do");
        renderPreservingScroll();
      }).catch(function(e){toast("err",(e&&e.message)||"Chưa lưu được cấu hình lịch");});
      return;
    }
    return origHandleAct(kind,arg,label,el);
  };
  window.handleAct=handleAct;
  var origRenderScreen=renderScreen;
  renderScreen=function(opts){
    var out=origRenderScreen(opts);paintScheduleControls();
    if(!state.schedPolicy)window.vitotLoadSchedulePolicy();
    return out;
  };
  window.renderScreen=renderScreen;
  if(window.vitotWhenAuthed)window.vitotWhenAuthed(function(){window.vitotLoadSchedulePolicy();});
})();
