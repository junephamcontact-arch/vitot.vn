"use strict";
/* ============================================================
   v2.201226.27 — GIỮ MÀN CŨ ĐẾN KHI DỮ LIỆU MỚI SẴN SÀNG
   June 20/12/2026: mỗi lần load mất hết dữ liệu, phải chờ một
   lúc mới có lại.

   - Trong phiên: lớp 0394 chỉ thay dataset tải thành công và
     chỉ vẽ lại khi có phần mới; nguồn lỗi/thiếu giữ bản cũ.
   - Tải lại trang/cập nhật bản mới: lưu ảnh chụp DOM của màn
     đang xem trong sessionStorage (chết khi đóng tab), chỉ
     khôi phục SAU khi máy chủ xác nhận đúng tài khoản + đúng
     đường dẫn. Màn cũ hiện nguyên trong lúc dữ liệu mới nạp;
     dữ liệu mới áp xong và các lượt đọc đầu yên mới thay một
     lần, không lộ màn trống/0 ở giữa.
   - Đăng xuất/hết phiên/đổi tài khoản: xóa ảnh chụp ngay.
   - Không lưu mật khẩu/PIN/khóa/token trong ô nhập; bỏ script,
     iframe và thuộc tính sự kiện khỏi ảnh chụp.
   ============================================================ */
(function(){
  var KEY="vt-keep-screen-v1";
  var TTL=30*60*1000, MAX_TOTAL=1800000, MAX_ONE=950000;
  var stale=null, staleSince=0, dataReadySeen=false;
  var pendingGet=0, lastGetAt=0, releaseTimer=0, captureTimer=0;
  var lastCaptureSig="", releasing=false;
  var diag={captured:0,restored:0,released:0,pendingGet:0,
    stale:false,cleared:0};
  window.__vtKeepScreenDiag=diag;

  function now(){return Date.now();}
  function user(){
    return window.VITOT_AUTH_USER||null;
  }
  function userKey(u){
    u=u||user(); if(!u)return "";
    return [u.id||"",u.name||"",u.dept||"",
      u.admin?"admin":"",u.director?"director":""].join("|");
  }
  function pathKey(){
    return location.pathname+(location.search||"");
  }
  function readStore(){
    try{
      var raw=sessionStorage.getItem(KEY);
      var obj=raw?JSON.parse(raw):null;
      return obj&&typeof obj==="object"?obj:{};
    }catch(e){return {};}
  }
  function writeStore(obj){
    try{
      var raw=JSON.stringify(obj);
      if(raw.length>MAX_TOTAL)return false;
      sessionStorage.setItem(KEY,raw);
      return true;
    }catch(e){return false;}
  }
  function prune(obj){
    var t=now();
    Object.keys(obj).forEach(function(k){
      var x=obj[k];
      if(!x||!x.html||t-Number(x.at||0)>TTL)delete obj[k];
    });
    var keys=Object.keys(obj).sort(function(a,b){
      return Number(obj[b].at||0)-Number(obj[a].at||0);
    }).slice(0,8);
    var out={},total=0;
    keys.forEach(function(k){
      var size=String(obj[k].html||"").length;
      if(total+size>MAX_TOTAL)return;
      out[k]=obj[k]; total+=size;
    });
    return out;
  }
  function clearStore(){
    stale=null; diag.stale=false;
    window.__vtStaleScreenShown=false;
    try{sessionStorage.removeItem(KEY);}catch(e){}
    diag.cleared++;
  }
  window.vitotClearKeptScreen=clearStore;

  function sensitive(el){
    var sig=[el.id||"",el.name||"",
      el.getAttribute&&el.getAttribute("data-field")||"",
      el.getAttribute&&el.getAttribute("autocomplete")||""].join(" ");
    return /pin|password|passwd|secret|token|credential|api[-_ ]?key|pos[-_ ]?key/i
      .test(sig);
  }
  function sanitizedHtml(){
    var content=document.getElementById("content");
    if(!content)return "";
    var clone=content.cloneNode(true);
    var liveFields=content.querySelectorAll("input,select,textarea");
    var cloneFields=clone.querySelectorAll("input,select,textarea");
    liveFields.forEach(function(el,i){
      var c=cloneFields[i]; if(!c)return;
      var type=String(el.type||"").toLowerCase();
      if(type==="password"||type==="file"||type==="hidden"
          ||sensitive(el)){
        c.removeAttribute("value");
        if(c.tagName==="TEXTAREA")c.textContent="";
        return;
      }
      if(type==="checkbox"||type==="radio"){
        if(el.checked)c.setAttribute("checked","");
        else c.removeAttribute("checked");
      }else if(c.tagName==="TEXTAREA"){
        c.textContent=el.value||"";
      }else if(c.tagName==="SELECT"){
        Array.prototype.forEach.call(c.options,function(op,j){
          if(el.options[j]&&el.options[j].selected)
            op.setAttribute("selected","");
          else op.removeAttribute("selected");
        });
      }else{
        c.setAttribute("value",el.value||"");
      }
    });
    clone.querySelectorAll(
      "script,iframe,object,embed,link,meta,base").forEach(
      function(el){el.remove();});
    clone.querySelectorAll("*").forEach(function(el){
      Array.prototype.slice.call(el.attributes||[]).forEach(function(a){
        var name=a.name.toLowerCase(),value=String(a.value||"");
        if(name.indexOf("on")===0||name==="srcdoc"
            ||name==="formaction"
            ||((name==="href"||name==="xlink:href")
              &&/^\s*javascript:/i.test(value))
            ||(name==="style"&&/expression\s*\(|javascript:/i.test(value)))
          el.removeAttribute(a.name);
      });
      if(el.tagName==="FORM")el.removeAttribute("action");
      if(el.tagName==="IMG"
          &&/^(blob:|data:image\/)/i.test(el.getAttribute("src")||""))
        el.removeAttribute("src");
    });
    return clone.innerHTML||"";
  }
  function meaningful(html){
    if(!html||html.length<80)return false;
    var text=html.replace(/<[^>]*>/g," ").replace(/\s+/g," ").trim();
    if(text.length<20)return false;
    /* Không ghi đè màn cũ tốt bằng khung chưa kết nối thuần túy. */
    if(/Chưa kết nối dữ liệu/.test(text)
        &&!/\<tr[\s>]|ship-card|weigh-ticket|kpi/i.test(html))
      return false;
    return true;
  }
  function capture(force){
    if(stale||releasing)return false;
    if(!document.body.classList.contains("authed"))return false;
    if(!window.__vtDataReadyAt&&!force)return false;
    if(window.__vtDataReadyOk===false&&!force)return false;
    var u=user(),key=userKey(u);
    if(!key||typeof state==="undefined")return false;
    var html=sanitizedHtml();
    if(!meaningful(html)||html.length>MAX_ONE)return false;
    var path=pathKey();
    var sig=key+"|"+path+"|"+html.length+"|"
      +html.slice(0,120)+"|"+html.slice(-120);
    if(!force&&sig===lastCaptureSig)return true;
    var content=document.getElementById("content");
    var store=prune(readStore());
    store[path]={
      userKey:key,dept:state.dept||u.dept||"",
      screen:state.screen||"",html:html,at:now(),
      scrollY:window.scrollY||0,
      contentScroll:content?content.scrollTop||0:0
    };
    store=prune(store);
    if(writeStore(store)){
      lastCaptureSig=sig; diag.captured++;
      return true;
    }
    return false;
  }
  window.vitotCaptureKeptScreen=function(){return capture(true);};
  function scheduleCapture(){
    if(stale)return;
    clearTimeout(captureTimer);
    captureTimer=setTimeout(function(){capture(false);},900);
  }

  function pendingSnapshot(){
    var store=prune(readStore());
    var snap=store[pathKey()]||null;
    if(!snap)return null;
    if(snap.userKey!==userKey()){
      delete store[pathKey()]; writeStore(store);
      return null;
    }
    return snap;
  }
  function restoreIfPossible(){
    if(stale||window.__vtDataReadyAt)return false;
    if(!document.body.classList.contains("authed"))return false;
    if(typeof state==="undefined")return false;
    var snap=pendingSnapshot();
    if(!snap)return false;
    if(snap.dept&&state.dept&&snap.dept!==state.dept)return false;
    if(snap.screen&&state.screen&&snap.screen!==state.screen)
      return false;
    var content=document.getElementById("content");
    if(!content)return false;
    content.innerHTML=snap.html;
    content.setAttribute("aria-busy","true");
    stale=snap; staleSince=now(); diag.stale=true;
    window.__vtStaleScreenShown=true;
    diag.restored++;
    requestAnimationFrame(function(){
      content.scrollTop=Number(snap.contentScroll)||0;
      if(snap.scrollY)window.scrollTo(0,Number(snap.scrollY)||0);
    });
    scheduleReleaseCheck();
    return true;
  }
  function releaseStale(){
    if(!stale)return;
    var snap=stale;
    stale=null; diag.stale=false; diag.released++;
    window.__vtStaleScreenShown=false;
    var content=document.getElementById("content");
    if(content)content.removeAttribute("aria-busy");
    releasing=true;
    try{
      if(typeof renderNav==="function")renderNav();
      if(typeof origRenderScreen==="function")
        origRenderScreen({preserve:true});
    }catch(e){}
    releasing=false;
    requestAnimationFrame(function(){
      var c=document.getElementById("content");
      if(c)c.scrollTop=Number(snap.contentScroll)||0;
      if(snap.scrollY)window.scrollTo(0,Number(snap.scrollY)||0);
    });
    scheduleCapture();
  }
  function scheduleReleaseCheck(){
    clearTimeout(releaseTimer);
    releaseTimer=setTimeout(function(){
      if(!stale)return;
      var waited=now()-staleSince;
      var quiet=pendingGet===0&&now()-lastGetAt>=350;
      /* Dữ liệu chính đã về và các lượt đọc đầu đã yên: thay
         một lần. Nguồn phụ treo quá lâu không giữ màn cũ vô hạn
         khi dữ liệu chính đã sẵn sàng. Lượt chính lỗi thì giữ
         màn cũ chờ lượt thử lại, không thay bằng trống. */
      if(dataReadySeen&&window.__vtDataReadyOk
          &&(quiet||waited>=10000)){
        releaseStale(); return;
      }
      scheduleReleaseCheck();
    },350);
  }

  /* Đếm lượt đọc đầu để không thay màn cũ giữa chừng khi hồ
     Ship/phiếu cân/Cài đặt còn đang nạp riêng. */
  if(typeof window.vitotApiFetch==="function"
      &&!window.__vtKeepScreenFetchWrapped){
    window.__vtKeepScreenFetchWrapped=true;
    var origFetch=window.vitotApiFetch;
    window.vitotApiFetch=function(path,body,opts){
      var isGet=!body&&String(path||"").indexOf("/api/")===0;
      if(isGet){pendingGet++;diag.pendingGet=pendingGet;
        lastGetAt=now();}
      var out;
      try{out=origFetch(path,body,opts);}
      catch(e){
        if(isGet){pendingGet=Math.max(0,pendingGet-1);
          diag.pendingGet=pendingGet;lastGetAt=now();
          scheduleReleaseCheck();}
        throw e;
      }
      if(isGet&&out&&typeof out.then==="function"){
        out=out.then(function(v){
          pendingGet=Math.max(0,pendingGet-1);
          diag.pendingGet=pendingGet;lastGetAt=now();
          scheduleReleaseCheck();
          return v;
        },function(e){
          pendingGet=Math.max(0,pendingGet-1);
          diag.pendingGet=pendingGet;lastGetAt=now();
          scheduleReleaseCheck();
          throw e;
        });
      }
      return out;
    };
  }

  var origRenderScreen=(typeof renderScreen==="function")
    ?renderScreen:null;
  if(origRenderScreen){
    renderScreen=function(opts){
      if(stale&&!releasing){
        if(typeof state!=="undefined"
            &&(state.dept!==stale.dept||state.screen!==stale.screen)){
          /* Người dùng tự chuyển màn: bỏ giữ màn cũ, vẽ màn mới
             từ dữ liệu đang có như bình thường. */
          stale=null;diag.stale=false;
          window.__vtStaleScreenShown=false;
          var c=document.getElementById("content");
          if(c)c.removeAttribute("aria-busy");
        }else{
          /* Dữ liệu mới đang tích vào state phía sau; màn cũ
             đứng nguyên, không vẽ trung gian trống/0. */
          return undefined;
        }
      }
      var out=origRenderScreen(opts);
      if(!restoreIfPossible())scheduleCapture();
      return out;
    };
    window.renderScreen=renderScreen;
  }

  window.addEventListener("vitot:data-ready",function(e){
    dataReadySeen=true;
    scheduleReleaseCheck();
    if(!stale)setTimeout(function(){capture(false);},650);
  });
  window.addEventListener("vitot:data-loading",function(){
    /* Lượt nạp trong phiên không xóa màn đang hiện. */
    scheduleReleaseCheck();
  });

  /* Đăng xuất/hết phiên/đổi người: không để dữ liệu người trước
     còn trong tab dùng chung. */
  ["openLogin","vitotSessionExpired","vitotLogout"].forEach(function(name){
    var orig=window[name];
    if(typeof orig!=="function"||orig.__vtKeepScreenWrapped)return;
    var wrapped=function(){
      clearStore();
      return orig.apply(this,arguments);
    };
    wrapped.__vtKeepScreenWrapped=true;
    window[name]=wrapped;
  });

  function startObservers(){
    var content=document.getElementById("content");
    if(content&&window.MutationObserver){
      new MutationObserver(function(){
        if(!stale)scheduleCapture();
      }).observe(content,{childList:true,subtree:true});
    }
    if(document.body&&window.MutationObserver){
      new MutationObserver(function(){
        if(document.body.classList.contains("authed")){
          if(!restoreIfPossible())scheduleCapture();
        }
      }).observe(document.body,{attributes:true,
        attributeFilter:["class"]});
    }
  }
  if(document.readyState==="loading")
    document.addEventListener("DOMContentLoaded",startObservers);
  else startObservers();

  window.addEventListener("pagehide",function(){capture(true);});
  window.addEventListener("beforeunload",function(){capture(true);});
  document.addEventListener("visibilitychange",function(){
    if(document.hidden)capture(true);
  });
  window.addEventListener("pageshow",function(e){
    if(e.persisted&&document.body.classList.contains("authed")
        &&typeof window.vitotReloadData==="function"){
      /* Quay lại từ bộ nhớ trình duyệt: màn cũ còn nguyên,
         chỉ nạp lại nền để thay khi dữ liệu mới sẵn sàng. */
      window.vitotReloadData();
    }
  });
})();
