/* v84: Lưu Cài đặt phải ghi kho bền máy chủ rồi mới báo đã lưu.
   Trước đây Vận hành/Phân quyền chỉ đổi state + snapshot dùng chung;
   tải lại dữ liệu máy chủ không nạp business nên thay đổi mất.
   Lớp này chặn settings-save trước handler cũ, gửi đúng section,
   chờ /api/settings ghi bền + đọc lại khớp mới chốt giao diện. */
(function(){
  "use strict";
  var MAP={"bao-mat":"security","phan-quyen":"permissions",
    "van-hanh":"business"};
  var saving={};
  function clone(v){return JSON.parse(JSON.stringify(v));}
  function valuesFor(block){
    var d=settingsDraft(),out={};
    (SET_BLOCKS[block].keys||[]).forEach(function(k){
      if(d[k]!==undefined)out[k]=clone(d[k]);
    });
    if(block==="phan-quyen")return {levels:clone(d.permLevels||{})};
    return out;
  }
  function applySaved(block,settings){
    if(!settings)return;
    var sec=settings[MAP[block]]||{};
    var d=settingsDraft();
    if(block==="phan-quyen"){
      state.settings.permLevels=clone(sec.levels||{});
      d.permLevels=clone(sec.levels||{});
    }else{
      (SET_BLOCKS[block].keys||[]).forEach(function(k){
        if(sec[k]!==undefined){
          state.settings[k]=clone(sec[k]); d[k]=clone(sec[k]);
        }
      });
    }
    if(typeof clearSettingsTouched==="function")clearSettingsTouched(block);
  }
  var prev=handleAct;
  handleAct=function(kind,arg,label,el){
    if(kind!=="settings-save"||!MAP[arg]||!SET_BLOCKS[arg])
      return prev(kind,arg,label,el);
    if(saving[arg])return;
    saving[arg]=true;
    var btn=el&&el.closest?el.closest('[data-act="settings-save"]'):null;
    var oldHtml=btn?btn.innerHTML:"";
    if(btn){btn.disabled=true;btn.innerHTML="Đang lưu…";}
    var sent=valuesFor(arg);
    window.vitotApiFetch("/api/settings",{section:MAP[arg],values:sent})
      .then(function(j){
        if(!j||!j.ok||!j.settings)
          throw new Error("Máy chủ chưa xác nhận đã lưu");
        /* Đọc lại khớp từng giá trị đã gửi, tránh báo thành công giả
           khi server bỏ qua khóa lạ hoặc ghi không bền. */
        var sec=j.settings[MAP[arg]]||{};
        Object.keys(sent).forEach(function(k){
          if(JSON.stringify(sec[k])!==JSON.stringify(sent[k]))
            throw new Error("Máy chủ chưa giữ giá trị "+k);
        });
        applySaved(arg,j.settings);
        if(typeof pushActivity==="function")
          pushActivity(MY_ADMIN,"Lưu cài đặt mục "+SET_BLOCKS[arg].label,
            (j.changed||[]).length+" mục đã thay đổi");
        toast("ok","Đã lưu mục "+SET_BLOCKS[arg].label);
        renderScreen({preserve:true});
      }).catch(function(e){
        toast("err","Chưa lưu được mục "+SET_BLOCKS[arg].label+": "
          +(e&&e.message?e.message:e));
        if(btn){btn.disabled=false;btn.innerHTML=oldHtml;}
      }).finally(function(){saving[arg]=false;});
  };
  window.handleAct=handleAct;
})();
