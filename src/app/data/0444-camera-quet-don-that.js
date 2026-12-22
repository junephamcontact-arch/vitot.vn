"use strict";
/* v2.201226.48 (June 21/12/2026): camera quét đơn không hoạt động.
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
  var nativeStream=null,nativeRaf=0,nativeBusy=false,torchOn=false;

  function stopCamera(){
    if(controls){try{controls.stop();}catch(e){}controls=null;}
    if(nativeRaf){cancelAnimationFrame(nativeRaf);nativeRaf=0;}
    nativeBusy=false;torchOn=false;
    if(nativeStream){
      try{nativeStream.getTracks().forEach(function(t){t.stop();});}catch(e){}
      nativeStream=null;
    }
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
      s.src="/assets/vendor/zxing-browser.min.js?v=v2.201226.48";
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

  function startNative(dept,video){
    if(typeof window.BarcodeDetector!=="function")
      return Promise.resolve(false);
    var detector;
    try{
      detector=new window.BarcodeDetector({formats:[
        "qr_code","code_128","code_39","ean_13","ean_8"]});
    }catch(e){return Promise.resolve(false);}
    return navigator.mediaDevices.getUserMedia({audio:false,video:{
      facingMode:{ideal:"environment"},
      width:{ideal:1280},height:{ideal:720},frameRate:{ideal:30}}})
    .then(function(stream){
      if(done||!document.getElementById("vtScanVideo")){
        stream.getTracks().forEach(function(t){t.stop();});
        return false;
      }
      nativeStream=stream;
      video.srcObject=stream;
      var track=stream.getVideoTracks()[0];
      try{
        var caps=track.getCapabilities?track.getCapabilities():{};
        if(caps.focusMode&&caps.focusMode.indexOf("continuous")>=0)
          track.applyConstraints({advanced:[{focusMode:"continuous"}]})
            .catch(function(){});
        var torchBtn=document.getElementById("vtScanTorch");
        if(torchBtn&&caps.torch){
          torchBtn.style.display="";
          torchBtn.onclick=function(){
            torchOn=!torchOn;
            track.applyConstraints({advanced:[{torch:torchOn}]})
              .catch(function(){torchOn=false;});
            torchBtn.textContent=torchOn?"Tắt đèn":"Bật đèn";
          };
        }
      }catch(e){}
      var canvas=document.createElement("canvas");
      var ctx=canvas.getContext("2d",{willReadFrequently:true});
      var lastAt=0;
      var loop=function(now){
        if(done||!nativeStream)return;
        nativeRaf=requestAnimationFrame(loop);
        if(nativeBusy||now-lastAt<50)return;
        if(!video.videoWidth||video.readyState<2)return;
        lastAt=now;nativeBusy=true;
        /* Crop vùng giữa đúng khung trắng (inset 18% 8%): giảm
           pixel giải mã, mã ngoài khung không nhận nhầm. */
        var vw=video.videoWidth,vh=video.videoHeight;
        var sx=Math.round(vw*0.08),sy=Math.round(vh*0.18);
        var sw=Math.round(vw*0.84),sh=Math.round(vh*0.64);
        var scale=Math.min(1,960/sw);
        canvas.width=Math.round(sw*scale);
        canvas.height=Math.round(sh*scale);
        try{ctx.drawImage(video,sx,sy,sw,sh,0,0,canvas.width,canvas.height);}
        catch(e){nativeBusy=false;return;}
        detector.detect(canvas).then(function(codes){
          nativeBusy=false;
          if(done||!codes||!codes.length)return;
          accept(codes[0].rawValue,dept);
        }).catch(function(){nativeBusy=false;});
      };
      nativeRaf=requestAnimationFrame(loop);
      return true;
    }).catch(function(e){
      /* Quyền/camera lỗi thật thì báo như cũ, không rơi ZXing
         xin quyền lần hai. Lỗi khác mới fallback. */
      var name=e&&e.name||"";
      if(name==="NotAllowedError"||name==="SecurityError"
        ||name==="NotFoundError"||name==="NotReadableError")throw e;
      return false;
    });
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
    /* v21 (June 22/12/2026): quét nhanh hơn. Gốc chậm: ZXing mặc
       định chờ 500ms giữa hai lần giải mã (tối đa 2 lần/giây) và
       giải mã mọi định dạng trên toàn khung. Nay ưu tiên
       BarcodeDetector gốc trình duyệt (Chrome Android): crop vùng
       giữa khung, nhịp ~50ms không giải mã chồng. Không có thì
       ZXing giới hạn định dạng đơn + chờ 50ms. */
    startNative(dept,video).then(function(ok){
      if(ok)return "native";
      return loadLib().then(function(){
        if(done||!document.getElementById("vtScanVideo"))return null;
        var hints=null;
        try{
          var ZX=window.ZXingBrowser;
          if(ZX.DecodeHintType&&ZX.BarcodeFormat){
            hints=new Map();
            hints.set(ZX.DecodeHintType.POSSIBLE_FORMATS,[
              ZX.BarcodeFormat.QR_CODE,ZX.BarcodeFormat.CODE_128,
              ZX.BarcodeFormat.CODE_39,ZX.BarcodeFormat.EAN_13,
              ZX.BarcodeFormat.EAN_8]);
          }
        }catch(e){hints=null;}
        var reader=new window.ZXingBrowser.BrowserMultiFormatReader(
          hints,{delayBetweenScanAttempts:50,delayBetweenScanSuccess:50});
        return reader.decodeFromConstraints(
          {audio:false,video:{facingMode:{ideal:"environment"},
            width:{ideal:1280},height:{ideal:720},
            frameRate:{ideal:30}}},
          video,
          function(result){
            if(result)accept(result.getText?result.getText():String(result),dept);
          });
      });
    }).then(function(c){
      starting=false;
      if(!c)return;
      if(c==="native"){
        if(done||!document.getElementById("vtScanVideo")){stopCamera();return;}
        setStatus("Đưa mã QR/mã vạch vào khung. Đọc được mã app tự nhận đơn.",false);
        return;
      }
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
      +'<button type="button" class="btn gray sm" id="vtScanTorch" style="display:none">Bật đèn</button>'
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
