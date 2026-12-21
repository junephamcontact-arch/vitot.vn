"use strict";
/* v2.201226.45 (June 21/12/2026): camera quét đơn không hoạt động.
   Gốc: lớp hồ Ship ghi đè openScan thành khung ảnh giả + nhập tay;
   lớp quét cũ bấm Mở camera chỉ xin quyền rồi dừng stream ngay,
   không hiển thị video và không giải mã QR/mã vạch.
   Lớp này giữ nguyên luồng nhận đơn/đối soát + nhập tay dự phòng,
   chỉ thay khung giả bằng camera thật: tự mở camera sau, đọc QR/
   Code128/Code39/EAN bằng ZXing nạp lười khi bấm quét (441KB,
   không tải ở đăng nhập), đọc được mã thì điền đúng ô mã và bấm
   nút xác nhận của hộp quét hiện tại. Đóng hộp là dừng camera. */
(function(){
  if(typeof openScan!=="function"||window.__vtCameraScan44)return;
  window.__vtCameraScan44=true;
  var origOpenScan=openScan;
  var controls=null,starting=false,done=false,observer=null,libPromise=null;

  function stopCamera(){
    if(controls){try{controls.stop();}catch(e){}controls=null;}
    starting=false;
    var v=document.getElementById("vtScanVideo");
    if(v&&v.srcObject){
      try{v.srcObject.getTracks().forEach(function(t){t.stop();});}catch(e){}
      v.srcObject=null;
    }
    if(observer){observer.disconnect();observer=null;}
  }
  window.vitotStopScanCamera=stopCamera;

  function loadLib(){
    if(window.ZXingBrowser&&window.ZXingBrowser.BrowserMultiFormatReader)
      return Promise.resolve();
    if(libPromise)return libPromise;
    libPromise=new Promise(function(resolve,reject){
      var s=document.createElement("script");
      s.src="/assets/vendor/zxing-browser.min.js?v=v2.201226.45";
      s.async=true;
      s.onload=function(){
        if(window.ZXingBrowser)resolve();
        else reject(new Error("Chưa nạp được bộ đọc mã"));
      };
      s.onerror=function(){libPromise=null;reject(new Error("Chưa nạp được bộ đọc mã"));};
      document.head.appendChild(s);
    });
    return libPromise;
  }

  function codeOf(raw,dept){
    var text=String(raw||"").trim();
    if(dept==="ship"){
      var m=text.match(/(?:^|\D)(\d{6})(?:\D|$)/);
      return m?m[1]:"";
    }
    return text;
  }

  function setStatus(msg,isErr){
    var el=document.getElementById("vtScanStatus");
    if(!el)return;
    el.textContent=msg;
    el.style.color=isErr?"#b42318":"var(--muted,#5b6b5f)";
  }

  function accept(raw,dept){
    if(done)return;
    var code=codeOf(raw,dept);
    if(!code){
      setStatus("Mã vừa quét không phải mã đơn POS 6 số. Đưa đúng mã đơn vào khung hoặc nhập tay.",true);
      return;
    }
    done=true;
    stopCamera();
    if(navigator.vibrate)navigator.vibrate([60,40,60]);
    var input=document.getElementById("f_code");
    if(input){
      input.value=code;
      input.dispatchEvent(new Event("input",{bubbles:true}));
      input.dispatchEvent(new Event("change",{bubbles:true}));
    }
    var ok=document.getElementById("modalOk");
    if(ok)ok.click();
  }

  function startCamera(dept){
    if(starting||done)return;
    var video=document.getElementById("vtScanVideo");
    if(!video)return;
    if(!window.isSecureContext){
      setStatus("Camera chỉ mở trên kết nối bảo mật HTTPS. Nhập tay mã ở ô dưới.",true);
      return;
    }
    if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){
      setStatus("Máy/trình duyệt này chưa mở được camera trong app. Nhập tay mã ở ô dưới.",true);
      return;
    }
    starting=true;
    setStatus("Đang mở camera…",false);
    loadLib().then(function(){
      if(done||!document.getElementById("vtScanVideo")){starting=false;return null;}
      var reader=new window.ZXingBrowser.BrowserMultiFormatReader();
      return reader.decodeFromConstraints(
        {audio:false,video:{facingMode:{ideal:"environment"},
          width:{ideal:1280},height:{ideal:720}}},
        video,
        function(result){
          if(result)accept(result.getText?result.getText():String(result),dept);
        });
    }).then(function(c){
      starting=false;
      if(!c)return;
      if(done||!document.getElementById("vtScanVideo")){
        try{c.stop();}catch(e){}
        return;
      }
      controls=c;
      setStatus("Đưa mã QR/mã vạch vào khung. Đọc được mã app tự nhận đơn.",false);
    }).catch(function(e){
      starting=false;
      var name=e&&e.name||"";
      if(name==="NotAllowedError"||name==="SecurityError")
        setStatus("Chưa được cấp quyền camera. Bấm biểu tượng khóa/camera trên trình duyệt để cho phép, rồi bấm Mở lại camera. Hoặc nhập tay mã.",true);
      else if(name==="NotFoundError"||name==="OverconstrainedError")
        setStatus("Không thấy camera sau trên máy này. Bấm Mở lại camera hoặc nhập tay mã.",true);
      else if(name==="NotReadableError")
        setStatus("Camera đang bận ở ứng dụng khác. Đóng ứng dụng đó rồi bấm Mở lại camera, hoặc nhập tay mã.",true);
      else
        setStatus("Chưa mở được camera. Bấm Mở lại camera hoặc nhập tay mã ở ô dưới.",true);
    });
  }

  openScan=function(dept){
    stopCamera();
    done=false;
    var out=origOpenScan(dept);
    var body=document.getElementById("modalBody");
    if(!body)return out;
    var fake=body.querySelector(".photo-box,.scan-frame");
    var tools=body.querySelector(".scan-tools");
    if(tools)tools.style.display="none";
    var box=document.createElement("div");
    box.id="vtScanCamera";
    box.style.cssText="margin-bottom:10px";
    box.innerHTML=
      '<div style="position:relative;overflow:hidden;border-radius:10px;background:#101510;aspect-ratio:4/3;max-height:46vh">'
      +'<video id="vtScanVideo" autoplay muted playsinline '
      +'style="width:100%;height:100%;object-fit:cover;display:block"></video>'
      +'<div aria-hidden="true" style="position:absolute;inset:18% 8%;border:2px solid #fff;border-radius:10px;box-shadow:0 0 0 999px rgba(0,0,0,.18);pointer-events:none"></div>'
      +'</div>'
      +'<div style="display:flex;align-items:center;gap:8px;margin-top:8px">'
      +'<button type="button" class="btn gray sm" id="vtScanRetry">Mở lại camera</button>'
      +'<div id="vtScanStatus" role="status" style="font-size:13px;line-height:1.35">Đang mở camera…</div>'
      +'</div>';
    if(fake)fake.replaceWith(box);
    else body.insertBefore(box,body.firstChild);
    var retry=document.getElementById("vtScanRetry");
    if(retry)retry.addEventListener("click",function(){
      stopCamera();done=false;startCamera(dept);
    });
    var scrim=document.getElementById("scrim");
    if(scrim&&window.MutationObserver){
      observer=new MutationObserver(function(){
        if(!scrim.classList.contains("on"))stopCamera();
      });
      observer.observe(scrim,{attributes:true,attributeFilter:["class"]});
    }
    startCamera(dept);
    return out;
  };
  try{window.openScan=openScan;}catch(e){}

  document.addEventListener("click",function(e){
    var t=e.target;
    if(t&&(t.id==="modalCancel"||t.id==="scrim"))stopCamera();
  },true);
  document.addEventListener("visibilitychange",function(){
    if(document.hidden)stopCamera();
  });
})();
