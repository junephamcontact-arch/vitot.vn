"use strict";
/* v2.201226.14: Cài đặt thi hành thật phía client.
   - Nạp /api/runtime-policy cho mọi tài khoản: tự đăng xuất khi
     không dùng (cảnh báo 60 giây, nút Tiếp tục), cập nhật ngay
     (0387 đọc window.__vtRuntimePolicy), loa cân (0404 đọc).
   - Giao diện sáng/tối nhớ theo máy (localStorage).
   - Bảo mật thật: mở Cài đặt nạp yêu cầu quên PIN, thiết bị,
     người đang online và IP hiện tại từ máy chủ; các nút duyệt
     PIN/thiết bị/đăng xuất/IP/kiểm tra đọc số gọi API thật,
     chặn handler demo cũ bằng cách bọc handleAct/formSaveHook
     trước mọi lớp cũ.
   - Công đoạn/định mức thêm xong lưu business stages/norms.
   - Bỏ tùy chỉnh giao diện/đổi tên menu thừa (v2.201226.15). */
(function(){
  function auth(){return window.VITOT_AUTH_USER||null;}
  function authed(){
    return document.body.classList.contains("authed")&&!!auth();
  }
  function trueAdmin(){
    var u=auth(); if(!u)return false;
    return !!u.admin||u.dept==="admin"
      ||(u.dept==="quantri"&&/\badmin\b/i.test(String(u.role||"")));
  }
  function userKey(){
    var u=auth(); if(!u)return "";
    return u.id?("id:"+u.id):("nd:"+(u.name||"")+"|"+(u.dept||""));
  }
  function errToast(prefix,e){
    toast("err",prefix+((e&&e.message)||e||"lỗi kết nối"));
  }
  function renderKeep(){
    if(typeof renderPreservingScroll==="function")
      renderPreservingScroll();
    else if(typeof renderScreen==="function")
      renderScreen({preserve:true});
  }

  /* ---------- Giao diện sáng/tối nhớ theo máy ---------- */
  var THEME_KEY="vt-theme", chosenTheme=null;
  function storedTheme(){
    try{return localStorage.getItem(THEME_KEY);}catch(e){return null;}
  }
  function applyStoredTheme(){
    var t=chosenTheme||storedTheme();
    if(t!=="dark"&&t!=="light")return;
    document.documentElement.setAttribute("data-theme",t);
    document.querySelectorAll("#setTheme").forEach(function(s){
      s.checked=t==="dark";
    });
    document.querySelectorAll("[data-theme-state]").forEach(function(s){
      s.textContent=t==="dark"?"Bật":"Tắt";
      s.classList.toggle("on",t==="dark");
    });
  }
  applyStoredTheme();
  if(typeof setTheme==="function"){
    var origSetTheme=setTheme;
    setTheme=function(dark){
      chosenTheme=dark?"dark":"light";
      try{localStorage.setItem(THEME_KEY,chosenTheme);}
      catch(e){}
      return origSetTheme(dark);
    };
    window.setTheme=setTheme;
  }

  /* ---------- Runtime policy + tự đăng xuất ---------- */
  var policyAt=0,policyLoading=false,lastActivity=Date.now(),
    idleWarnEl=null,idleWarnShown=false,seenUserKey=null;
  function loadPolicy(force){
    if(!authed()||!window.vitotApiFetch||policyLoading)
      return Promise.resolve();
    /* v40: TTL 60s -> 300s; tab ẩn/ngoài 08:00-21:00 dừng
       (đã có policy thì giữ dùng, hiện tab/trong giờ nạp bù
       theo TTL). Lần đầu chưa có policy vẫn nạp. */
    if(window.__vtRuntimePolicy&&(document.hidden
        ||(window.vitotInOperatingWindow
          &&!window.vitotInOperatingWindow())))
      return Promise.resolve();
    if(!force&&Date.now()-policyAt<300000)return Promise.resolve();
    if(force&&window.__vtRuntimePolicy
        &&Date.now()-policyAt<300000
        &&(document.hidden||(window.vitotInOperatingWindow
          &&!window.vitotInOperatingWindow())))
      return Promise.resolve();
    policyLoading=true;
    var reqKey=userKey();
    return window.vitotApiFetch("/api/runtime-policy").then(function(j){
      if(userKey()!==reqKey)return;
      policyAt=Date.now();
      if(j&&j.ok!==false)window.__vtRuntimePolicy=j;
    }).catch(function(){
      policyAt=Date.now()-270000; /* lỗi thì thử lại sau 30 giây trong TTL 300s */
    }).then(function(){policyLoading=false;});
  }
  window.vitotReloadRuntimePolicy=function(){return loadPolicy(true);};
  function hideIdleWarn(){
    idleWarnShown=false;
    if(idleWarnEl){idleWarnEl.remove();idleWarnEl=null;}
  }
  function showIdleWarn(leftSec){
    if(!idleWarnEl){
      idleWarnEl=document.createElement("div");
      idleWarnEl.className="overlay on";
      idleWarnEl.id="vtIdleWarn";
      idleWarnEl.setAttribute("role","alertdialog");
      idleWarnEl.setAttribute("aria-modal","true");
      idleWarnEl.innerHTML='<div class="overlay-card">'
        +'<h2>Sắp tự đăng xuất</h2>'
        +'<p class="ov-sub">Bạn không thao tác một lúc rồi. '
        +'App sẽ tự đăng xuất sau <b id="vtIdleLeft">'
        +leftSec+'</b> giây để bảo vệ tài khoản.</p>'
        +'<button type="button" class="btn primary" '
        +'id="vtIdleContinue"><span class="btn-label">'
        +'Tiếp tục sử dụng</span></button></div>';
      document.body.appendChild(idleWarnEl);
      idleWarnEl.querySelector("#vtIdleContinue")
        .addEventListener("click",function(){
          lastActivity=Date.now();
          hideIdleWarn();
          loadPolicy(false);
        });
      setTimeout(function(){
        var b=document.getElementById("vtIdleContinue");
        if(b)b.focus({preventScroll:true});
      },60);
    }
    idleWarnShown=true;
    var left=document.getElementById("vtIdleLeft");
    if(left)left.textContent=String(Math.max(0,leftSec));
  }
  ["pointerdown","pointermove","keydown","touchstart","wheel"].forEach(function(ev){
    document.addEventListener(ev,function(){
      if(!idleWarnShown)lastActivity=Date.now();
    },{passive:true});
  });
  function idleTick(){
    var key=authed()?userKey():"";
    if(seenUserKey===null)seenUserKey=key;
    if(key!==seenUserKey){
      seenUserKey=key;
      lastActivity=Date.now();
      hideIdleWarn();
      policyAt=0;
      if(!key)window.__vtRuntimePolicy=null;
      clearSecurityState();
      if(key){loadPolicy(true);maybeLoadSecurity(true);}
      return;
    }
    if(!key)return;
    loadPolicy(false);
    var pol=window.__vtRuntimePolicy;
    if(!pol||pol.autoLogout===false){hideIdleWarn();return;}
    var mins=Number(pol.autoLogoutMins);
    if(!isFinite(mins)||mins<=0){hideIdleWarn();return;}
    var totalMs=mins*60000;
    var idleMs=Date.now()-lastActivity;
    if(idleMs>=totalMs){
      hideIdleWarn();
      lastActivity=Date.now();
      if(typeof window.vitotLogout==="function")window.vitotLogout();
      else if(typeof window.openLogin==="function")
        window.openLogin("Đã tự đăng xuất do không sử dụng — "
          +"vui lòng đăng nhập lại.");
      return;
    }
    var warnMs=Math.max(0,totalMs-60000);
    if(idleMs>=warnMs)
      showIdleWarn(Math.ceil((totalMs-idleMs)/1000));
    else if(idleWarnShown)hideIdleWarn();
  }

  /* ---------- Bảo mật thật: nạp dữ liệu máy chủ ---------- */
  function clearSecurityState(){
    state.pinRequests=[];
    state.pinStorage=null;
    state.pinHealth=null;
    state.devices={};
    state.onlineUsers=[];
    secSig=""; secAt=0;
  }
  var secAt=0,secLoading=false,secSig="";
  function isSettingsScreen(){
    return /^cai-dat/.test(String(state.screen||""));
  }
  function ago(ts){
    var sec=Math.max(0,Math.round((Date.now()-Number(ts||0))/1000));
    if(!ts)return "vừa xong";
    if(sec<8)return "vừa xong";
    if(sec<60)return sec+" giây trước";
    return Math.round(sec/60)+" phút trước";
  }
  function mapPinRequests(j){
    return ((j&&j.requests)||[])
      .filter(function(r){return r&&r.status==="pending";})
      .map(function(r){
        return {id:r.id||"",staffId:r.staffId||"",
          name:r.name||"",dept:r.boPhan||r.dept||"",
          time:r.requestedAt||"",status:"Chờ duyệt"};
      });
  }
  function mapDevices(j){
    var out={};
    ((j&&j.rows)||[]).forEach(function(row){
      (row.devices||[]).forEach(function(dev){
        var kind=dev.kind==="pc"?"Máy tính"
          :dev.kind==="mobile"?"Điện thoại":"Thiết bị";
        if(!out[row.name])out[row.name]=[];
        out[row.name].push({
          name:kind,by:row.name,
          time:dev.lastSeen||dev.firstSeen||"",
          status:"Đang dùng",
          staffId:row.staffId||"",deviceId:dev.deviceId||"",
          kind:dev.kind||"",rawStatus:dev.status||"",
          ip:dev.lastIp||"",ua:dev.ua||""});
      });
    });
    return out;
  }
  function mapPresence(j){
    var me=auth()||{};
    return ((j&&j.users)||[]).map(function(u){
      return {id:u.id||"",name:u.name||"Nhân viên",
        dept:u.deptLabel||u.dept||"",deptKey:u.dept||"",
        doing:u.doing||u.screen||"Đang dùng app",
        device:(u.sessions||1)>1?(u.sessions+" phiên"):"1 phiên",
        sessions:u.sessions||1,last:ago(u.lastSeenAt),
        lastSeenAt:u.lastSeenAt||0,
        isMe:!!((me.id&&String(u.id||"")===String(me.id))
          ||(u.name===me.name&&u.dept===me.dept))};
    });
  }
  function applySettingsPayload(j){
    if(!j)return;
    if(j.myIp)window.__vtSettingsMyIp=String(j.myIp);
    if(!j.settings||!state.settings)return;
    ["security","business","permissions"].forEach(function(sec){
      var vals=j.settings[sec]||{};
      Object.keys(vals).forEach(function(k){
        if(sec==="permissions"&&k==="levels")
          state.settings.permLevels=JSON.parse(
            JSON.stringify(vals[k]||{}));
        else if(k!=="devicePolicyUpdatedAt"
            &&!/UpdatedAt$|UpdatedBy$/.test(k))
          state.settings[k]=JSON.parse(JSON.stringify(vals[k]));
      });
    });
    var sec0=j.settings.security||{},biz0=j.settings.business||{};
    if(Array.isArray(sec0.ipAllowlist))
      state.ipAllowlist=JSON.parse(JSON.stringify(sec0.ipAllowlist));
    state.khoSettings=state.khoSettings||{};
    if(Array.isArray(biz0.stages))
      state.khoSettings.stages=JSON.parse(JSON.stringify(biz0.stages));
    if(Array.isArray(biz0.norms))
      state.khoSettings.norms=JSON.parse(JSON.stringify(biz0.norms));
    if(typeof syncSettingsDraftFromSaved==="function")
      syncSettingsDraftFromSaved();
  }
  function loadSecurity(force){
    if(!authed()||!trueAdmin()||!window.vitotApiFetch)return;
    if(secLoading)return;
    if(!force&&Date.now()-secAt<60000 /* v39 */)return;
    secLoading=true;
    var reqKey=userKey();
    var jobs=[
      window.vitotApiFetch("/api/legacy/staff/pin-reset-requests")
        .catch(function(){return null;}),
      window.vitotApiFetch("/api/legacy/att/devices")
        .catch(function(){return null;}),
      window.vitotApiFetch("/api/auth/presence")
        .catch(function(){return null;}),
      window.vitotApiFetch("/api/settings")
        .catch(function(){return null;})
    ];
    Promise.all(jobs).then(function(res){
      secLoading=false;
      if(userKey()!==reqKey)return;
      secAt=Date.now();
      if(res[0]&&Array.isArray(res[0].requests))
        state.pinRequests=mapPinRequests(res[0]);
      if(res[0]&&res[0].pinStorage)
        state.pinStorage=res[0].pinStorage;
      if(res[0]&&res[0].pinHealth)
        state.pinHealth=res[0].pinHealth;
      if(res[1]&&Array.isArray(res[1].rows))
        state.devices=mapDevices(res[1]);
      /* v56: lượt nạp Cài đặt về muộn không ghi đè danh sách
         online tươi hơn của màn Nhân viên đang làm. */
      if(res[2]&&Array.isArray(res[2].users)&&isSettingsScreen())
        state.onlineUsers=mapPresence(res[2]);
      if(res[3])applySettingsPayload(res[3]);
      var sig=JSON.stringify([state.pinRequests,state.pinStorage||null,
        state.pinHealth||null,state.devices,
        state.onlineUsers.map(function(o){
          return [o.id,o.name,o.doing,o.sessions];}),
        window.__vtSettingsMyIp||""]);
      if(sig!==secSig){
        secSig=sig;
        if(isSettingsScreen())renderKeep();
      }
    }).catch(function(){secLoading=false;});
  }
  function maybeLoadSecurity(force){
    if(isSettingsScreen())loadSecurity(!!force);
  }
  window.vitotLoadSettingsSecurity=loadSecurity;
  /* Bỏ dữ liệu mẫu Bảo mật ngay từ đầu; số thật nạp khi mở
     Cài đặt, chưa nạp được thì hiện trống chứ không hiện mẫu. */
  clearSecurityState();

  /* ---------- Hành động Bảo mật thật ---------- */
  function showTempPin(name,pin,expiresAt){
    var exp=expiresAt
      ?new Date(Number(expiresAt)).toLocaleTimeString("vi-VN",
          {hour:"2-digit",minute:"2-digit"})
      :"";
    openModal("PIN tạm của "+name,
      "Dùng một lần, hết hạn 30 phút · Admin xem/copy lại được trong hạn"
        +(exp?" (tới "+exp+")":"")
        +" · không gửi PIN qua Facebook",
      '<div class="photo-box done"><div>'
        +'<div style="font-size:30px;font-weight:800;'
        +'letter-spacing:.18em">'+esc(pin)+'</div>'
        +'<div>PIN cũ và mọi phiên của '+esc(name)
        +' đã mất hiệu lực</div>'
        +'<button type="button" class="btn tinted sm" '
        +'id="vtTempPinCopy" style="margin-top:10px">'
        +'<span class="btn-label">Sao chép PIN</span></button>'
        +'</div></div>',
      "Đã ghi nhận",function(){
        closeModal();loadSecurity(true);renderKeep();
      });
    var copy=document.getElementById("vtTempPinCopy");
    if(copy)copy.addEventListener("click",function(){
      if(navigator.clipboard&&navigator.clipboard.writeText)
        navigator.clipboard.writeText(String(pin)).then(function(){
          toast("ok","Đã sao chép PIN tạm");
        }).catch(function(){toast("err","Chưa sao chép được PIN");});
    });
  }
  function issueTempPinById(id,name){
    return window.vitotApiFetch("/api/legacy/staff/temp-pin",{id:id})
      .then(function(j){
        if(!j||!j.pin)throw new Error("Máy chủ chưa trả PIN tạm");
        showTempPin(j.name||name,j.pin,j.expiresAt);
      });
  }
  function openTempPinForm(){
    var roster=(state.ktRoster||[]).filter(function(p){
      return (p.sourceId||p.legacyId||p.id)
        &&!/nghỉ việc|đã xóa/i.test(String(p.employmentStatus
          ||p.status||""));
    });
    if(!roster.length){
      toast("err","Chưa tải được danh sách nhân sự, thử lại sau ít giây");
      if(typeof window.vitotReloadData==="function")
        window.vitotReloadData("people");
      return;
    }
    /* Dựng select riêng để value là mã nhân sự thật,
       nhãn là tên + bộ phận. */
    var body='<div class="field"><label for="vtTempPinWho">'
      +'Nhân viên</label><select id="vtTempPinWho">'
      +roster.map(function(p){
        var id=String(p.sourceId||p.legacyId||p.id);
        var deptLbl=p.dept
          ?(typeof hrDeptLabel==="function"
            ?hrDeptLabel(p.dept):p.dept):"";
        return '<option value="'+esc(id)+'">'
          +esc(p.name+(deptLbl?" · "+deptLbl:""))+'</option>';
      }).join("")+'</select></div>'
      +'<p class="set-note">PIN tạm dùng một lần, hết hạn '
      +'30 phút, đăng nhập xong đổi PIN mới ngay · PIN cũ và '
      +'mọi phiên của nhân viên mất hiệu lực.</p>';
    openModal("Cấp PIN tạm quên PIN",
      "Cấp trực tiếp cho nhân viên đã chọn",body,"Cấp PIN tạm",
      function(){
        var sel=document.getElementById("vtTempPinWho");
        var id=sel?sel.value:"";
        var person=roster.filter(function(p){
          return String(p.sourceId||p.legacyId||p.id)===id;
        })[0];
        if(!id){toast("err","Chưa chọn nhân viên");return;}
        issueTempPinById(id,person?person.name:"")
          .catch(function(e){errToast("Chưa cấp được PIN tạm: ",e);});
      });
  }
  function pinRequestOf(arg){
    return (state.pinRequests||[]).filter(function(r){
      return r.id===arg||r.name===arg;
    })[0]||null;
  }
  function deviceOf(arg){
    var parts=String(arg||"").split("|");
    var name=parts.slice(0,-1).join("|"),idx=Number(parts[parts.length-1]);
    var dev=((state.devices||{})[name]||[])[idx];
    return dev?{name:name,dev:dev}:null;
  }
  function draftIpList(){
    var d=settingsDraft();
    if(!Array.isArray(d.ipAllowlist))
      d.ipAllowlist=(state.ipAllowlist||[]).slice();
    return d;
  }
  function touchIpDraft(){
    if(typeof markSettingsTouched==="function")
      markSettingsTouched("ipAllowlist");
    renderKeep();
  }
  function addIpToDraft(ip){
    ip=String(ip||"").trim();
    if(!ip){toast("err","Chưa lấy được IP hiện tại từ máy chủ");return;}
    var d=draftIpList();
    if(d.ipAllowlist.indexOf(ip)>=0){
      toast("err","IP "+ip+" đã có trong danh sách rồi");return;
    }
    d.ipAllowlist=d.ipAllowlist.concat([ip]);
    toast("ok","Đã thêm IP "+ip
      +" vào nháp · bấm Lưu bảo mật để áp dụng");
    touchIpDraft();
  }
  function geminiCheck(el){
    var btn=el&&el.closest
      ?el.closest('[data-act="settings-gemini-check"]'):null;
    if(btn)btn.disabled=true;
    var ctl=(typeof AbortController!=="undefined")
      ?new AbortController():null;
    var timer=ctl?setTimeout(function(){ctl.abort();},60000):null;
    fetch("/api/legacy/weigh/read-scale/test",{
      method:"POST",credentials:"same-origin",
      headers:Object.assign({"Content-Type":"application/json",
        "x-vitot-request":"1"},window.vitotActivityHeaders?window.vitotActivityHeaders():{}),
      body:"{}",signal:ctl?ctl.signal:undefined
    }).then(function(r){
      return r.json().catch(function(){return {};})
        .then(function(j){return {status:r.status,j:j};});
    }).then(function(out){
      if(timer)clearTimeout(timer);
      if(btn)btn.disabled=false;
      var j=out.j||{};
      if(out.status<300&&j.ok)
        toast("ok",j.message
          ||("Máy đọc kg sẵn sàng"+(j.model?" · "+j.model:"")));
      else
        toast("err",j.message||j.error
          ||"Máy đọc kg chưa sẵn sàng, báo Admin kiểm tra khóa/hạn mức");
    }).catch(function(e){
      if(timer)clearTimeout(timer);
      if(btn)btn.disabled=false;
      toast("err","Chưa kiểm tra được máy đọc kg: "
        +((e&&e.name==="AbortError")
          ?"máy chủ trả lời quá chậm":((e&&e.message)||e)));
    });
  }

  /* v93 June muốn thấy số lượt Gemini ngay ở hàng Kiểm tra
     đọc số cân, ví dụ 50 / 500. */
  function geminiCount(){
    var btn=document.querySelector('[data-act="settings-gemini-log"]');
    if(!btn||btn.dataset.vtCountLoaded)return;
    btn.dataset.vtCountLoaded="1";
    fetch("/api/legacy/weigh/scan-count",{credentials:"same-origin",
      headers:Object.assign({"x-vitot-request":"1"},window.vitotActivityHeaders?window.vitotActivityHeaders():{})})
    .then(function(r){return r.json();}).then(function(j){
      if(!j.ok)return;
      var row=btn.closest(".set-row")||btn.parentElement;
      var old=row.querySelector(".vt-gemini-count");
      if(old)old.remove();
      var span=document.createElement("span");
      span.className="vt-gemini-count";
      span.style.cssText="font-weight:700;margin-right:8px;white-space:nowrap";
      span.textContent=j.used+" / "+j.limit+" lượt";
      span.title="Lượt quét Gemini từ 15:00 hôm qua, reset 15:00 giờ Việt Nam";
      btn.parentElement.insertBefore(span,btn);
    }).catch(function(){});
  }
  new MutationObserver(function(){geminiCount();})
    .observe(document.body,{childList:true,subtree:true});
  geminiCount();

  var REAL_KINDS={
    "pin-approve":1,"pin-reject":1,
    "device-revoke":1,"force-logout":1,"settings-add-my-ip":1,
    "settings-del-ip":1,"settings-gemini-check":1,"settings-gemini-log":1,
    "form:temp-pin":1
  };
  var prevHandleAct=handleAct;
  handleAct=function(kind,arg,label,el){
    if(!REAL_KINDS[kind])return prevHandleAct(kind,arg,label,el);
    if(!trueAdmin()){
      toast("err","Mục Cài đặt này chỉ Admin thực hiện được");
      return;
    }
    if(kind==="form:temp-pin"){openTempPinForm();return;}
    if(kind==="settings-gemini-check"){geminiCheck(el);return;}
    if(kind==="settings-gemini-log"){
      fetch("/api/legacy/weigh/scan-log",{credentials:"same-origin",
        headers:Object.assign({"x-vitot-request":"1"},window.vitotActivityHeaders?window.vitotActivityHeaders():{})})
      .then(function(r){return r.json();}).then(function(j){
        if(!j.ok){toast("err",j.error||"Chưa xuất được nhật ký quét");return;}
        function csv(rows){return rows.map(function(r){
          return r.map(function(c){return '"'+String(c==null?"":c)
            .replace(/"/g,'""')+'"';}).join(",");}).join("\n");}
        var out="NHAT KY QUET CAN GEMINI\n"
          +csv([["Thời gian","Người quét","Thao tác","Chi tiết"]].concat(
            (j.scans||[]).map(function(r){
              return [r.time||r.at||r.at_text||"",r.account||"",r.action||"",r.detail||""];})))
          +"\n\nDONG CAN DA LUU\n"
          +csv([["Phiếu","Dòng","Sản phẩm","Kg lưu","Kg máy quét","Độ tin cậy","Nguồn","Người cân","Thời gian cân","Ảnh fileId","Ảnh link","Trạng thái"]].concat(
            (j.lines||[]).map(function(l){
              return [l.code,l.line_no,l.product_name,l.qty,l.machine_qty,
                l.machine_conf,l.machine_source,l.weighed_by,
                l.weighed_at_text,l.photo_file_id,l.photo_url,l.status];})));
        var a=document.createElement("a");
        a.href=URL.createObjectURL(new Blob(["\ufeff"+out],
          {type:"text/csv;charset=utf-8"}));
        a.download="nhat-ky-quet-can-gemini.csv";a.click();
        setTimeout(function(){URL.revokeObjectURL(a.href);},4000);
        toast("ok","Đã tải nhật ký quét cân · "
          +(j.scans||[]).length+" lượt quét · "
          +(j.lines||[]).length+" dòng đã lưu");
      }).catch(function(e){toast("err","Chưa xuất được nhật ký quét");});
      return;
    }
    if(kind==="settings-add-my-ip"){
      if(window.__vtSettingsMyIp){
        addIpToDraft(window.__vtSettingsMyIp);return;
      }
      window.vitotApiFetch("/api/settings").then(function(j){
        applySettingsPayload(j);
        addIpToDraft(window.__vtSettingsMyIp);
      }).catch(function(e){
        errToast("Chưa lấy được IP hiện tại: ",e);
      });
      return;
    }
    if(kind==="settings-del-ip"){
      var d=draftIpList();
      d.ipAllowlist=d.ipAllowlist.filter(function(ip){
        return ip!==arg;
      });
      toast("ok","Đã xóa IP "+arg
        +" khỏi nháp · bấm Lưu bảo mật để áp dụng");
      touchIpDraft();
      return;
    }
    if(kind==="pin-approve"){
      var req=pinRequestOf(arg);
      if(!req||!req.id){
        toast("err","Yêu cầu không còn chờ duyệt, tải lại danh sách");
        loadSecurity(true);return;
      }
      window.vitotApiFetch(
        "/api/legacy/staff/pin-reset-requests/approve",{id:req.id})
        .then(function(j){
          if(!j||!j.pin)throw new Error("Máy chủ chưa trả PIN tạm");
          state.pinRequests=(state.pinRequests||[]).filter(
            function(r){return r.id!==req.id;});
          showTempPin(j.name||req.name,j.pin,j.expiresAt);
        }).catch(function(e){
          errToast("Chưa cấp được PIN tạm: ",e);
          loadSecurity(true);
        });
      return;
    }
    if(kind==="pin-reject"){
      var req2=pinRequestOf(arg);
      if(!req2||!req2.id){
        toast("err","Yêu cầu không còn chờ duyệt, tải lại danh sách");
        loadSecurity(true);return;
      }
      var fields=[["reason","Lý do từ chối","textarea","","Nhập lý do cụ thể",1]];
      openModal("Từ chối cấp PIN tạm cho "+req2.name,
        "Ghi lý do, nhân viên nhận thông báo ngay",
        fields.map(fieldHTML).join(""),"Từ chối",function(){
          var v=readForm(fields);
          if(!v){toast("err","Chưa nhập lý do từ chối");return;}
          window.vitotApiFetch(
            "/api/legacy/staff/pin-reset-requests/reject",
            {id:req2.id,reason:v.reason})
            .then(function(){
              closeModal();
              state.pinRequests=(state.pinRequests||[]).filter(
                function(r){return r.id!==req2.id;});
              toast("ok","Đã từ chối cấp PIN tạm cho "+req2.name);
              loadSecurity(true);renderKeep();
            }).catch(function(e){
              errToast("Chưa từ chối được: ",e);
            });
        });
      return;
    }
    if(kind==="device-revoke"){
      var found=deviceOf(arg);
      if(!found||!found.dev.staffId||!found.dev.deviceId){
        toast("err","Chưa có mã thiết bị thật, tải lại danh sách");
        loadSecurity(true);return;
      }
      var approve=false;
      openModal(approve
          ?"Đổi thiết bị chính của "+found.name
          :"Thu hồi thiết bị chính của "+found.name,
        approve
          ?"Thiết bị đang bị chặn sẽ thành thiết bị chính, "
            +"máy cũ bị chặn và mọi phiên của nhân viên đăng xuất"
          :"Gỡ thiết bị chính hiện tại, mọi phiên của nhân viên "
            +"đăng xuất; thiết bị đầu tiên đăng nhập tiếp theo "
            +"sẽ tự thành thiết bị chính",
        "",approve?"Đổi sang thiết bị này":"Thu hồi thiết bị",
        function(){
          window.vitotApiFetch("/api/legacy/att/devices/decide",{
            action:"revoke",
            staffId:found.dev.staffId,
            deviceId:found.dev.deviceId
          }).then(function(){
            closeModal();
            toast("ok",approve
              ?"Đã đổi thiết bị chính của "+found.name
              :"Đã thu hồi thiết bị chính của "+found.name);
            loadSecurity(true);renderKeep();
          }).catch(function(e){
            errToast("Chưa xử lí được thiết bị: ",e);
            loadSecurity(true);
          });
        });
      return;
    }
    if(kind==="force-logout"){
      var ou=(state.onlineUsers||[]).filter(function(o){
        return o.id===arg||o.name===arg;
      })[0];
      var name=ou?ou.name:String(arg||"");
      openModal("Đăng xuất phiên của "+name,
        "Hủy mọi phiên đang mở của tài khoản này trên mọi thiết bị",
        "","Đăng xuất",function(){
          window.vitotApiFetch("/api/legacy/staff/force-logout",
            {id:ou?ou.id:"",name:name})
            .then(function(j){
              closeModal();
              state.onlineUsers=(state.onlineUsers||[]).filter(
                function(o){return o.name!==name;});
              toast("ok","Đã đăng xuất phiên của "+name
                +(j&&j.killed!=null?" · hủy "+j.killed+" phiên":""));
              loadSecurity(true);renderKeep();
            }).catch(function(e){
              errToast("Chưa đăng xuất được phiên: ",e);
            });
        });
      return;
    }
  };
  window.handleAct=handleAct;

  /* ---------- Form thật: IP / công đoạn / định mức ---------- */
  function saveBusiness(values){
    return window.vitotApiFetch("/api/settings",
      {section:"business",values:values}).then(function(j){
      if(!j||!j.ok||!j.settings)
        throw new Error("Máy chủ chưa xác nhận đã lưu");
      var biz=j.settings.business||{};
      Object.keys(values).forEach(function(k){
        if(JSON.stringify(biz[k])!==JSON.stringify(values[k]))
          throw new Error("Máy chủ chưa giữ giá trị "+k);
      });
      return biz;
    });
  }
  if(typeof formSaveHook==="function"){
    var prevHook=formSaveHook;
    formSaveHook=function(name,arg,v,photoState){
      if(name==="ip-add"){
        if(!trueAdmin()){
          toast("err","Chỉ Admin thêm IP nội bộ được");
          return "stop";
        }
        var ip=String((v&&v.ip)||"").trim();
        if(!/^(\d{1,3}\.){3}\d{1,3}(\/\d{1,2})?$/.test(ip)
            &&!/^[0-9a-fA-F:]+(\/\d{1,3})?$/.test(ip)){
          toast("err","IP chưa đúng dạng, kiểm tra lại");
          return "stop";
        }
        var d=draftIpList();
        if(d.ipAllowlist.indexOf(ip)>=0){
          toast("err","IP "+ip+" đã có trong danh sách rồi");
          return "stop";
        }
        d.ipAllowlist=d.ipAllowlist.concat([ip]);
        closeModal();
        toast("ok","Đã thêm IP "+ip
          +" vào nháp · bấm Lưu bảo mật để áp dụng");
        touchIpDraft();
        return "stop";
      }
      if(name==="kho-stage"||name==="kho-norm"){
        if(!trueAdmin()){
          toast("err","Chỉ Admin sửa Cài đặt Kho được");
          return "stop";
        }
        state.khoSettings=state.khoSettings||{};
        if(name==="kho-stage"){
          var stage=String((v&&v.name)||"").trim()
            .replace(/\s+/g," ");
          var stages=(state.khoSettings.stages||[]).slice();
          if(!stage){toast("err","Nhập tên công đoạn");return "stop";}
          if(stages.some(function(x){
            return normText(x)===normText(stage);
          })){toast("err","Công đoạn này đã có rồi");return "stop";}
          var nextStages=stages.concat([stage]);
          saveBusiness({stages:nextStages}).then(function(biz){
            state.khoSettings.stages=biz.stages.slice();
            if(state.settings)state.settings.stages=biz.stages.slice();
            closeModal();
            toast("ok","Đã thêm công đoạn "+stage);
            renderKeep();
          }).catch(function(e){
            errToast("Chưa lưu được công đoạn: ",e);
          });
          return "stop";
        }
        var ratio=String((v&&v.ratio)||"").trim().replace(",",".");
        if(!v||!String(v.prod||"").trim()||!v.from||!v.to
            ||!(Number(ratio)>0)){
          toast("err","Định mức chưa đủ sản phẩm, đơn vị và hệ số");
          return "stop";
        }
        var norms=(state.khoSettings.norms||[]).slice();
        var norm={prod:String(v.prod).trim(),from:String(v.from),
          to:String(v.to),ratio:String(v.ratio).trim(),
          by:(auth()&&auth().name)||""};
        var nextNorms=norms.concat([norm]);
        saveBusiness({norms:nextNorms}).then(function(biz){
          state.khoSettings.norms=JSON.parse(
            JSON.stringify(biz.norms||[]));
          if(state.settings)
            state.settings.norms=JSON.parse(
              JSON.stringify(biz.norms||[]));
          closeModal();
          toast("ok","Đã thêm định mức quy đổi cho "+norm.prod);
          renderKeep();
        }).catch(function(e){
          errToast("Chưa lưu được định mức: ",e);
        });
        return "stop";
      }
      if(name==="temp-pin"){
        if(!trueAdmin()){
          toast("err","Chỉ Admin cấp PIN tạm được");
          return "stop";
        }
        var who=String((v&&v.who)||"");
        var person=(state.ktRoster||[]).filter(function(p){
          return p.name===who
            ||String(p.sourceId||p.legacyId||p.id)===who;
        })[0];
        if(!person){
          toast("err","Chưa xác định đúng nhân viên cấp PIN tạm");
          return "stop";
        }
        issueTempPinById(
          String(person.sourceId||person.legacyId||person.id),
          person.name)
          .catch(function(e){
            errToast("Chưa cấp được PIN tạm: ",e);
          });
        return "stop";
      }
      return prevHook(name,arg,v,photoState);
    };
    window.formSaveHook=formSaveHook;
  }

  /* ---------- Bỏ đổi tên menu thừa ---------- */
  if(typeof openNavMenu==="function"){
    openNavMenu=function(){
      if(typeof closeNavMenu==="function")closeNavMenu();
    };
    window.openNavMenu=openNavMenu;
  }
  if(typeof openNavRename==="function"){
    openNavRename=function(){
      if(typeof closeNavMenu==="function")closeNavMenu();
    };
    window.openNavRename=openNavRename;
  }
  /* Chuột phải/giữ lâu trên mục menu không mở đổi tên nữa. */
  document.addEventListener("contextmenu",function(e){
    var t=e.target&&e.target.closest
      &&e.target.closest("[data-rename]");
    if(t)e.stopPropagation();
  },true);

  /* ---------- Kích hoạt nạp dữ liệu ---------- */
  if(typeof renderScreen==="function"){
    var origRenderScreen=renderScreen;
    renderScreen=function(opts){
      var out=origRenderScreen(opts);
      applyStoredTheme();
      if(authed()){
        loadPolicy(false);
        maybeLoadSecurity(false);
      }
      return out;
    };
    window.renderScreen=renderScreen;
  }
  if(window.vitotWhenAuthed)window.vitotWhenAuthed(function(){
    lastActivity=Date.now();
    loadPolicy(true);
    maybeLoadSecurity(true);
  });
  document.addEventListener("visibilitychange",function(){
    if(document.hidden)return;
    loadPolicy(false);
    maybeLoadSecurity(false);
  });
  setInterval(function(){
    idleTick();
    if(!document.hidden&&isSettingsScreen()&&(!window.vitotInOperatingWindow||window.vitotInOperatingWindow()))loadSecurity(false); /* v39 tab ẩn dừng */
  },1000);

  /* ---------- v40 Hoạt động nhân viên (Admin, trong Cài đặt) ----------
     Panel theo mẫu set-panel sẵn có, gắn cuối .set-main, không
     đổi bố cục chung. Chỉ nạp khi Admin mở màn Cài đặt; đổi
     ngày mới gọi lại. Số từ GET /api/admin/activity?day= (máy
     chủ tổng hợp header x-vh-* + nhật ký thao tác), xuất CSV
     qua /api/admin/activity/export.csv. */
  var actDay="",actRows=null,actLoading=false,actError="",
    actLoadedDay="";
  function actToday(){
    try{return new Intl.DateTimeFormat("en-CA",{
      timeZone:"Asia/Bangkok",year:"numeric",month:"2-digit",
      day:"2-digit"}).format(new Date());}
    catch(e){var d=new Date();return d.getFullYear()+"-"
      +String(d.getMonth()+1).padStart(2,"0")+"-"
      +String(d.getDate()).padStart(2,"0");}
  }
  function actPick(r,keys){
    for(var i=0;i<keys.length;i++)
      if(r&&r[keys[i]]!=null&&r[keys[i]]!=="")return r[keys[i]];
    return "";
  }
  function actNum(v){
    var n=Number(v);return isFinite(n)?n:0;
  }
  function actRowsOf(j){
    if(!j)return [];
    var list=j.rows||j.items||j.activity||j.data||j.summary;
    return Array.isArray(list)?list:[];
  }
  function actTableHTML(){
    if(actLoading&&!actRows)
      return '<div class="empty short"><b>Đang tải hoạt động…</b></div>';
    if(actError&&!actRows)
      return '<div class="empty short"><b>Chưa tải được hoạt động</b>'
        +'<p>'+esc(actError)+'</p></div>';
    var rows=actRows||[];
    if(!rows.length)
      return '<div class="empty short"><b>Chưa có hoạt động ngày này</b></div>';
    var shown=rows.slice(0,500);
    var h='<div style="overflow-x:auto"><table class="dt-table">'
      +'<thead><tr><th>Giờ</th><th>Bộ phận</th><th>Nhân viên</th>'
      +'<th>Màn</th><th>Thao tác</th><th>OK</th><th>Fail</th>'
      +'<th>p50</th><th>p95</th><th>Lỗi</th></tr></thead><tbody>';
    h+=shown.map(function(r){
      var p50=actPick(r,["p50Ms","p50","medianMs"]);
      var p95=actPick(r,["p95Ms","p95"]);
      return '<tr><td>'+esc(actPick(r,["hour","gio","time","bucket"])||"—")
        +'</td><td>'+esc(actPick(r,["dept","boPhan","department","deptLabel"])||"—")
        +'</td><td>'+esc(actPick(r,["name","user","employee","staff","userName"])||"—")
        +'</td><td>'+esc(actPick(r,["screen","man","screenKey"])||"—")
        +'</td><td>'+esc(actPick(r,["action","thaoTac","op","endpoint","route"])||"—")
        +'</td><td>'+actNum(actPick(r,["ok","success","okCount"]))
        +'</td><td>'+actNum(actPick(r,["fail","failed","errorCount","failCount"]))
        +'</td><td>'+(p50===""?"—":esc(p50)+"ms")
        +'</td><td>'+(p95===""?"—":esc(p95)+"ms")
        +'</td><td>'+esc(actPick(r,["error","lastError","loi","errorSample"])||"")
        +'</td></tr>';
    }).join("");
    h+='</tbody></table></div>';
    if(rows.length>shown.length)
      h+='<p class="set-note">Hiện '+shown.length+'/'+rows.length
        +' dòng tổng hợp · xuất CSV để xem đủ.</p>';
    return h;
  }
  function actPanelHTML(){
    if(!actDay)actDay=actToday();
    return '<div class="set-head"><span class="chip blue">'
      +(typeof ic==="function"?ic("chart"):"")+'</span>'
      +'<div class="set-head-txt"><h3>Hoạt động nhân viên</h3>'
      +'<p class="set-sum">Tổng hợp theo giờ · bộ phận · nhân viên'
      +' · màn · thao tác</p></div></div>'
      +'<div class="set-body">'
      +'<div class="set-actions set-item" style="display:flex;'
      +'gap:8px;flex-wrap:wrap;align-items:center">'
      +'<input type="date" id="vtActDay" value="'+esc(actDay)+'"'
      +' aria-label="Ngày xem hoạt động">'
      +'<button type="button" class="btn tinted sm" id="vtActReload">'
      +'<span class="btn-label">Xem</span></button>'
      +'<button type="button" class="btn gray sm" id="vtActCsv">'
      +'<span class="btn-label">Xuất CSV</span></button></div>'
      +'<div id="vtActBody">'+actTableHTML()+'</div></div>';
  }
  function actPaint(){
    var el=document.getElementById("vtAdminActivity40");
    if(el)el.innerHTML=actPanelHTML();
  }
  function loadActivity(force){
    if(!trueAdmin()||!isSettingsScreen()||actLoading)return;
    if(!actDay)actDay=actToday();
    if(!force&&actLoadedDay===actDay&&actRows)return;
    actLoading=true;actError="";
    window.vitotApiFetch("/api/admin/activity?day="
      +encodeURIComponent(actDay))
      .then(function(j){
        actRows=actRowsOf(j);actLoadedDay=actDay;
      })
      .catch(function(e){
        actError=(e&&e.message)||"Chưa tải được hoạt động";
        if(actLoadedDay!==actDay)actRows=null;
      })
      .then(function(){actLoading=false;actPaint();});
  }
  function exportActivityCsv(){
    if(!trueAdmin())return;
    if(!actDay)actDay=actToday();
    fetch("/api/admin/activity/export.csv?day="
      +encodeURIComponent(actDay),{credentials:"same-origin",
      headers:Object.assign({"x-vitot-request":"1"},
        window.vitotActivityHeaders?window.vitotActivityHeaders():{})})
      .then(function(r){
        if(!r.ok)throw new Error("Máy chủ trả lỗi "+r.status);
        return r.blob();
      })
      .then(function(blob){
        var a=document.createElement("a");
        a.href=URL.createObjectURL(blob);
        a.download="hoat-dong-nhan-vien-"+actDay+".csv";
        document.body.appendChild(a);a.click();a.remove();
        setTimeout(function(){URL.revokeObjectURL(a.href);},4000);
      })
      .catch(function(e){
        if(typeof toast==="function")
          toast("err","Chưa xuất được CSV: "+((e&&e.message)||e));
      });
  }
  function decorateActivity(){
    if(!trueAdmin()||!isSettingsScreen()){
      var old=document.getElementById("vtAdminActivity40");
      if(old)old.remove();
      return;
    }
    var main=document.querySelector(".set-main");
    if(!main)return;
    if(!document.getElementById("vtAdminActivity40")){
      var sec=document.createElement("section");
      sec.className="panel set-panel";
      sec.id="vtAdminActivity40";
      sec.innerHTML=actPanelHTML();
      main.appendChild(sec);
    }
    loadActivity(false);
  }
  document.addEventListener("click",function(e){
    if(!e.target||!e.target.closest)return;
    if(e.target.closest("#vtActReload")){
      var inp=document.getElementById("vtActDay");
      if(inp&&inp.value)actDay=inp.value;
      loadActivity(true);actPaint();return;
    }
    if(e.target.closest("#vtActCsv")){
      var inp2=document.getElementById("vtActDay");
      if(inp2&&inp2.value)actDay=inp2.value;
      exportActivityCsv();return;
    }
    setTimeout(decorateActivity,60);
  },true);
  document.addEventListener("change",function(e){
    if(e.target&&e.target.id==="vtActDay"&&e.target.value){
      actDay=e.target.value;loadActivity(true);
    }
  },true);
  var actDecoTimer=0;
  new MutationObserver(function(){
    clearTimeout(actDecoTimer);
    actDecoTimer=setTimeout(decorateActivity,80);
  }).observe(document.documentElement,{childList:true,subtree:true});
  window.vitotLoadAdminActivity=loadActivity;
  applyStoredTheme();
  loadPolicy(true);
  maybeLoadSecurity(true);
})();
