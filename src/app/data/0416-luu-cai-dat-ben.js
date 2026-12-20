/* v84 + v2.201226.14: Lưu Cài đặt ghi kho bền máy chủ rồi mới
   báo đã lưu. Chỉ gửi khóa Admin thật đã chạm trong mục đó:
   gửi cả khối sẽ ghi đè giá trị máy chủ bằng mặc định/nháp cũ
   của những khóa không ai sửa (wifi, tọa độ, IP…). Riêng Phân
   quyền: chạm permLevels thì gửi cả levels vì máy chủ lưu
   nguyên object mức quyền. */
(function(){
  "use strict";
  var MAP={"bao-mat":"security","phan-quyen":"permissions",
    "van-hanh":"business"};
  var saving={};
  function clone(v){return JSON.parse(JSON.stringify(v));}
  function touched(key){
    return typeof settingsTouchedKeys!=="undefined"
      &&!!settingsTouchedKeys[key];
  }
  function valuesFor(block){
    var d=settingsDraft(),out={};
    if(block==="phan-quyen")
      return touched("permLevels")?{levels:clone(d.permLevels||{})}:{};
    (SET_BLOCKS[block].keys||[]).forEach(function(k){
      if(!touched(k)||d[k]===undefined)return;
      var v=clone(d[k]);
      /* Ô số xóa trắng: gửi 0 thay vì "" để máy chủ giữ đúng
         giá trị và bước đọc lại khớp không báo lỗi giả. */
      if(typeof (state.settings||{})[k]==="number")
        v=(v===""||v==null)?0:Number(v);
      out[k]=v;
    });
    return out;
  }
  function applySaved(block,settings,sent){
    if(!settings)return;
    var sec=settings[MAP[block]]||{};
    var d=settingsDraft();
    if(block==="phan-quyen"){
      if(sent.levels!==undefined){
        state.settings.permLevels=clone(sec.levels||{});
        d.permLevels=clone(sec.levels||{});
      }
    }else{
      Object.keys(sent).forEach(function(k){
        if(sec[k]!==undefined){
          state.settings[k]=clone(sec[k]); d[k]=clone(sec[k]);
        }
      });
      /* Danh sách IP hiện ở state.ipAllowlist, nháp và bản đã
         lưu phải cùng một giá trị sau khi lưu Bảo mật. */
      if(sent.ipAllowlist!==undefined)
        state.ipAllowlist=clone(sec.ipAllowlist||[]);
    }
    /* Chỉ xóa dấu đã chạm của khóa vừa lưu; khóa khác đang sửa
       dở trong lúc chờ máy chủ vẫn giữ nguyên trạng thái nháp. */
    if(typeof settingsTouchedKeys!=="undefined"){
      Object.keys(sent).forEach(function(k){
        delete settingsTouchedKeys[k==="levels"?"permLevels":k];
      });
    }
  }
  var prev=handleAct;
  handleAct=function(kind,arg,label,el){
    if(kind!=="settings-save"||!MAP[arg]||!SET_BLOCKS[arg])
      return prev(kind,arg,label,el);
    if(saving[arg])return;
    var sent=valuesFor(arg);
    if(!Object.keys(sent).length){
      toast("info","Mục "+SET_BLOCKS[arg].label
        +" chưa có thay đổi nào để lưu");
      return;
    }
    saving[arg]=true;
    var btn=el&&el.closest?el.closest('[data-act="settings-save"]'):null;
    var oldHtml=btn?btn.innerHTML:"";
    if(btn){btn.disabled=true;btn.innerHTML="Đang lưu…";}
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
        applySaved(arg,j.settings,sent);
        if(j.myIp)window.__vtSettingsMyIp=String(j.myIp);
        if(typeof pushActivity==="function")
          pushActivity(MY_ADMIN,"Lưu cài đặt mục "+SET_BLOCKS[arg].label,
            (j.changed||[]).length+" mục đã thay đổi");
        toast("ok","Đã lưu mục "+SET_BLOCKS[arg].label);
        /* Tự đăng xuất / cập nhật ngay / loa cân áp ngay cho
           phiên Admin vừa lưu, không chờ tải lại trang. */
        if(typeof window.vitotReloadRuntimePolicy==="function")
          window.vitotReloadRuntimePolicy();
        renderScreen({preserve:true});
      }).catch(function(e){
        toast("err","Chưa lưu được mục "+SET_BLOCKS[arg].label+": "
          +(e&&e.message?e.message:e));
        if(btn){btn.disabled=false;btn.innerHTML=oldHtml;}
      }).finally(function(){saving[arg]=false;});
  };
  window.handleAct=handleAct;
})();
