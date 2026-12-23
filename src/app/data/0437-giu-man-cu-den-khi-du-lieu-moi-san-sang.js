"use strict";
/* ============================================================
   v2.201226.27 — GIỮ MÀN CŨ ĐẾN KHI DỮ LIỆU MỚI SẴN SÀNG
   June 20/12/2026: mỗi lần load mất hết dữ liệu, phải chờ một
   lúc mới có lại.

   - Trong phiên: lớp 0394 chỉ thay dataset tải thành công và
     chỉ vẽ lại khi có phần mới; nguồn lỗi/thiếu giữ bản cũ.
   - v2.201226.43: ảnh chụp DOM màn đang xem lưu bền trên máy
     theo đúng tài khoản + bộ phận + màn (tối đa 7 ngày), chỉ
     khôi phục SAU khi máy chủ xác nhận đúng tài khoản/quyền.
     Đăng nhập lại/tải lại/đóng mở app đều có dữ liệu hiện ngay;
     dữ liệu mới nạp nền và thay khi sẵn sàng, không trắng/0.
   - Đăng xuất/hết phiên: không hiện dữ liệu nữa; tài khoản khác
     đăng nhập không khôi phục được ảnh của người trước.
   - Không lưu mật khẩu/PIN/khóa/token trong ô nhập; bỏ script,
     iframe và thuộc tính sự kiện khỏi ảnh chụp.
   ============================================================ */
(function(){
  var KEY="vt-keep-screen-v2", OLD_KEY="vt-keep-screen-v1";
  var TTL=7*24*60*60*1000, MAX_TOTAL=3200000, MAX_ONE=950000;
  var stale=null, staleSince=0, dataReadySeen=false;
  var pendingGet=0, lastGetAt=0, releaseTimer=0, captureTimer=0;
  var lastCaptureSig="", releasing=false, lastUserKey="", lastCaptureAt=0;
  /* v75: người dùng đã bấm tab/điều hướng nhả ảnh cũ thì không
     khôi phục lại ảnh cũ trong cùng phiên cho màn đó. Trước đây
     render lượt bấm (0415) xong, restoreIfPossible chạy sau orig
     render khi data chưa ready, ghi đè DOM + state.shipTab về tab
     của ảnh cũ: bấm Đơn của tôi trông không chuyển. */
  var restoreSuppressed={};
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
      var raw=localStorage.getItem(KEY);
      if(!raw){
        /* Nhận ảnh chụp phiên cũ một lần để bản mới vẫn hiện ngay. */
        raw=sessionStorage.getItem(OLD_KEY);
        if(raw)localStorage.setItem(KEY,raw);
      }
      var obj=raw?JSON.parse(raw):null;
      return obj&&typeof obj==="object"?obj:{};
    }catch(e){return {};}
  }
  function writeStore(obj){
    try{
      var raw=JSON.stringify(obj);
      if(raw.length>MAX_TOTAL)return false;
      localStorage.setItem(KEY,raw);
      return true;
    }catch(e){
      /* Máy đầy bộ nhớ: bỏ dần ảnh cũ nhất rồi thử lại, giữ màn
         vừa dùng để lần đăng nhập sau vẫn có dữ liệu. */
      try{
        var keys=Object.keys(obj).sort(function(a,b){
          return Number(obj[a].at||0)-Number(obj[b].at||0);});
        while(keys.length>1){
          delete obj[keys.shift()];
          raw=JSON.stringify(obj);
          if(raw.length<=MAX_TOTAL){
            localStorage.setItem(KEY,raw);return true;}
        }
      }catch(e2){}
      return false;
    }
  }
  function storeKey(userKeyValue,dept,screen){
    return userKeyValue+"|"+(dept||"")+"|"+(screen||"");
  }
  function noteIdentity(){
    var key=userKey();
    if(key&&lastUserKey&&key!==lastUserKey){
      /* Đổi tài khoản trong cùng trang: mốc dữ liệu sẵn sàng của
         người trước không được chặn khôi phục của người mới. */
      dataReadySeen=false; restoreSuppressed={}; window.__vtDataReadyAt=0;
      if(typeof window.vtClearScreenDomCache==="function")
        window.vtClearScreenDomCache();
      window.__vtDataReadyOk=false; stale=null; diag.stale=false;
      window.__vtStaleScreenShown=false;
    }
    if(key)lastUserKey=key;
    return key;
  }
  function prune(obj){
    var t=now();
    Object.keys(obj).forEach(function(k){
      var x=obj[k];
      if(!x||!x.html||t-Number(x.at||0)>TTL)delete obj[k];
    });
    var keys=Object.keys(obj).sort(function(a,b){
      return Number(obj[b].at||0)-Number(obj[a].at||0);
    }).slice(0,24);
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
    try{localStorage.removeItem(KEY);}catch(e){}
    try{sessionStorage.removeItem(OLD_KEY);}catch(e){}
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
    var u=user(),key=noteIdentity();
    if(!key||typeof state==="undefined")return false;
    var html=sanitizedHtml();
    if(!meaningful(html)||html.length>MAX_ONE)return false;
    var path=pathKey();
    var slot=storeKey(key,state.dept||u.dept||"",state.screen||"");
    var sig=slot+"|"+html.length+"|"
      +html.slice(0,120)+"|"+html.slice(-120);
    if(!force&&sig===lastCaptureSig)return true;
    var content=document.getElementById("content");
    var store=prune(readStore());
    store[slot]={
      userKey:key,dept:state.dept||u.dept||"",
      screen:state.screen||"",shipTab:state.shipTab||"",path:path,html:html,at:now(),
      scrollY:window.scrollY||0,
      contentScroll:content?content.scrollTop||0:0
    };
    store=prune(store);
    if(writeStore(store)){
      lastCaptureSig=sig; lastCaptureAt=now(); diag.captured++;
      return true;
    }
    return false;
  }
  window.vitotCaptureKeptScreen=function(){return capture(true);};
  function scheduleCapture(){
    if(stale)return;
    /* v72: chụp màn hình là việc nền nặng (clone DOM + ghi
       localStorage), chỉ làm lúc trình duyệt rảnh và tối đa
       10 giây/lượt; pagehide vẫn chụp ngay. */
    if(now()-lastCaptureAt<10000)return;
    clearTimeout(captureTimer);
    captureTimer=setTimeout(function(){
      if(window.requestIdleCallback)
        requestIdleCallback(function(){capture(false);},{timeout:2000});
      else capture(false);
    },900);
  }

  function pendingSnapshot(){
    var store=prune(readStore());
    var key=noteIdentity();
    if(!key||typeof state==="undefined")return null;
    var slot=storeKey(key,state.dept||"",state.screen||"");
    var snap=store[slot]||null;
    if(!snap){
      /* Ảnh bản cũ khóa theo đường dẫn: chỉ nhận khi đúng người,
         đúng bộ phận và đúng màn đang mở. */
      var legacy=store[pathKey()]||null;
      if(legacy&&legacy.userKey===key
          &&legacy.dept===state.dept&&legacy.screen===state.screen)
        snap=legacy;
    }
    if(!snap||snap.userKey!==key||snap.dept!==state.dept
        ||snap.screen!==state.screen)return null;
    return snap;
  }
  function restoreIfPossible(){
    if(stale||window.__vtDataReadyAt)return false;
    if(typeof state!=="undefined"
        &&restoreSuppressed[(state.dept||"")+":"+(state.screen||"")])
      return false; /* v75 lượt bấm của người dùng thắng ảnh cũ */
    if(!document.body.classList.contains("authed"))return false;
    if(typeof state==="undefined")return false;
    var snap=pendingSnapshot();
    if(!snap)return false;
    if(snap.dept&&state.dept&&snap.dept!==state.dept)return false;
    if(snap.screen&&state.screen&&snap.screen!==state.screen)
      return false;
    var content=document.getElementById("content");
    if(!content)return false;
    if(["mine","dong","cho"].indexOf(snap.shipTab)>=0)
      state.shipTab=snap.shipTab; /* v74 ảnh cũ và state cùng tab */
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
  function releaseStale(userNav){
    if(userNav&&typeof state!=="undefined")
      restoreSuppressed[(state.dept||"")+":"+(state.screen||"")]=true;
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
  window.vitotReleaseKeptScreen=function(userNav){
    /* v75: nhả do bấm tab/điều hướng kể cả khi stale đã bị lượt
       capture trước nhả: vẫn ghi suppression để render sau đó
       không khôi phục ảnh cũ đè tab đích. */
    if(userNav&&typeof state!=="undefined")
      restoreSuppressed[(state.dept||"")+":"+(state.screen||"")]=true;
    if(!stale)return false; releaseStale(userNav); return true;};
  function scheduleReleaseCheck(){
    clearTimeout(releaseTimer);
    releaseTimer=setTimeout(function(){
      if(!stale)return;
      var waited=now()-staleSince;
      /* Dữ liệu chính đã về là thay ngay; workflow/cài đặt/nguồn
         phụ còn nạp thì áp tiếp phía sau, không giữ màn cũ chờ
         nguồn chậm nhất. Lượt chính lỗi thì giữ màn cũ chờ thử
         lại, không thay bằng trống. */
      if(dataReadySeen&&window.__vtDataReadyOk&&waited>=250){
        releaseStale(); return;
      }
      /* v58: dữ liệu chính lỗi/chưa về không được giữ ảnh màn cũ
         vô hạn. Sau 8 giây trả màn thật đang có để Ship bấm tab/
         bottom nav vẫn phản hồi, không đứng yên như treo app. */
      if(waited>=8000){releaseStale();return;}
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
        }else if(opts&&opts.user){
          /* v75: lượt vẽ do người dùng bấm tab cùng màn không bị
             ảnh cũ nuốt; nhả ảnh + cấm khôi phục lại, rồi vẽ tab
             đích từ state đang có. */
          releaseStale(true);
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

  /* v58 GỐC TAB SHIP KHÔNG PHẢN HỒI: ảnh màn cũ (stale) nuốt mọi
     renderScreen cùng màn, kể cả bấm Đang đóng/Chờ chuyển; nếu
     dữ liệu chính lỗi/chưa sẵn sàng thì vòng chờ không có hạn,
     tab trông như chết. Chạm điều hướng của người dùng phải nhả
     ảnh cũ ngay ở capture, trước handler tab/bottom nav, để lượt
     bấm đó vẽ màn/tab đích từ dữ liệu đang có. */
  document.addEventListener("click",function(e){
    if(!stale||releasing||!e.target||!e.target.closest)return;
    if(e.target.closest("[data-ship-tab],[data-go],[data-nav-toggle]"))
      releaseStale(true); /* v75 */
  },true);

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
      stale=null; diag.stale=false; dataReadySeen=false; restoreSuppressed={};
      lastUserKey=""; window.__vtDataReadyAt=0;
      if(typeof window.vtClearScreenDomCache==="function")
        window.vtClearScreenDomCache();
      window.__vtDataReadyOk=false;
      window.__vtStaleScreenShown=false;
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
      window.vitotFillScreenData&&window.vitotFillScreenData();
    }
  });
})();
