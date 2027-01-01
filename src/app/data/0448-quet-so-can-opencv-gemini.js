"use strict";
/* v2.201226.78 June chốt camera quét trực tiếp như mã vạch: đưa ô TRỌNG LƯỢNG vào khung, số ổn định mới mở nút Chụp, ấn Chụp là xong; KHÔNG nhập tay: 7 đoạn trên điện thoại
   -> Gemini nhiều model/tự quét lại -> chưa được thì chụp lại. Chỉ quét TRỌNG LƯỢNG kg, không đơn giá/thành
   tiền. Ô kg khóa chỉ đọc, máy điền số quét, Kho kiểm tra rồi mới Lưu;
   không tự lưu, máy chủ cũng chặn lưu số không phải máy quét.
   Kiểm chứng 21/12/2026 trên 3 ảnh thật VICHITA V600-30KG
   (0,890 / 1,765 / 0,435 kg): OpenCV 7 đoạn đơn độc đọc sai
   chữ số thứ 3 dù điểm cao (loang LED tạo nét giả 3->9, 6->8,
   9->8) nên cổng nhận OpenCV cực chặt (điểm + nét bật/tắt rõ
   + cách biệt ứng viên thứ hai); không qua cổng thì Gemini
   quyết định (đã đọc đúng 0,890 và 0,435, conf 0,99/0,95;
   ảnh 1,765 Gemini 503/timeout lúc thử). OpenCV.js gốc 10,4MB
   nên nạp lười từ CDN chính thức khi chụp ảnh cân, trình duyệt
   cache; nạp lỗi/quá lâu thì bỏ qua sang Gemini, không chặn
   chụp/lưu ảnh Drive. */
(function(){
  var SEG={0:"abcdef",1:"bc",2:"abged",3:"abgcd",4:"fgbc",
    5:"afgcd",6:"afgedc",7:"abc",8:"abcdefg",9:"abfgcd"};
  var scanSeq=0,opencvPromise=null,lastMachineFill="";

  function segOcc(m,w,h){
    function occ(y0,y1,x0,x1){
      var ya=Math.floor(h*y0),yb=Math.max(ya+1,Math.floor(h*y1));
      var xa=Math.floor(w*x0),xb=Math.max(xa+1,Math.floor(w*x1));
      var sum=0,n=0;
      for(var y=ya;y<yb;y++)for(var x=xa;x<xb;x++){
        sum+=m[y*w+x]?1:0;n++;}
      return n?sum/n:0;
    }
    return {a:occ(0,.14,.3,.7),g:occ(.44,.56,.3,.7),
      d:occ(.86,1,.3,.7),f:occ(.16,.38,0,.24),
      b:occ(.16,.38,.76,1),e:occ(.62,.84,0,.24),
      c:occ(.62,.84,.76,1)};
  }
  function decodeDigit(m,w,h){
    var seg=segOcc(m,w,h),best=null;
    Object.keys(SEG).forEach(function(ds){
      var d=Number(ds),on=SEG[d],score=0,minOn=1,maxOff=0;
      "abcdefg".split("").forEach(function(k){
        if(on.indexOf(k)>=0){score+=Math.min(1,seg[k]/0.5);
          if(seg[k]<minOn)minOn=seg[k];}
        else{score+=1-Math.min(1,seg[k]/0.5);
          if(seg[k]>maxOff)maxOff=seg[k];}
      });
      score/=7;
      if(!best||score>best.score)
        best={digit:d,score:score,minOn:minOn,maxOff:maxOff};
    });
    return best;
  }
  /* Lưới 4 ô x.xxx trên mặt nạ LED đã cắt khung số; tìm lệch
     ngang + xiên italic, chấm điểm 7 đoạn từng ô. */
  function decodeGrid(mask,w,h){
    var results=[];
    for(var shear=-0.1;shear<=0.201;shear+=0.05){
      var sheared=new Uint8Array(w*h);
      for(var y=0;y<h;y++){
        var shift=Math.round(shear*(y-h/2));
        for(var x=0;x<w;x++){
          var sx=x+shift;
          if(sx>=0&&sx<w)sheared[y*w+x]=mask[y*w+sx];
        }
      }
      for(var start=0;start<=0.301;start+=0.025){
        for(var cellw=0.15;cellw<=0.271;cellw+=0.01){
          var total=start+4*cellw;
          if(total<0.82||total>1.02)continue;
          var digits=[],score=0,minOn=1,maxOff=0;
          var ya=0,yb=h; /* khung nhóm = đỉnh/đáy chữ số, không cắt nét a/d */
          for(var i=0;i<4;i++){
            var xa=Math.floor(w*(start+i*cellw));
            var xb=Math.max(xa+2,Math.floor(w*(start+(i+1)*cellw)));
            var cell=new Uint8Array((xb-xa)*(yb-ya));
            for(var yy=ya;yy<yb;yy++)
              for(var xx=xa;xx<xb;xx++)
                cell[(yy-ya)*(xb-xa)+(xx-xa)]=sheared[yy*w+xx];
            var dec=decodeDigit(cell,xb-xa,yb-ya);
            digits.push(dec.digit);score+=dec.score;
            if(dec.minOn<minOn)minOn=dec.minOn;
            if(dec.maxOff>maxOff)maxOff=dec.maxOff;
          }
          results.push({digits:digits,score:score/4,
            minOn:minOn,maxOff:maxOff});
        }
      }
    }
    results.sort(function(a,b){return b.score-a.score;});
    if(!results.length)return null;
    var top=results[0],second=null;
    for(var i=1;i<results.length;i++){
      if(results[i].digits.join("")!==top.digits.join("")){
        second=results[i];break;}
    }
    var value=top.digits[0]+top.digits[1]/10
      +top.digits[2]/100+top.digits[3]/1000;
    return {qty:Math.round(value*1000)/1000,score:top.score,
      minOn:top.minOn,maxOff:top.maxOff,
      margin:second?top.score-second.score:1,digits:top.digits};
  }
  /* v76: không nạp OpenCV.js CDN 10,4MB rồi mới gọi Gemini nữa
     (lần đầu trên điện thoại chờ tới 15 giây, cổng 7 đoạn lại
     từ chối gần như mọi ảnh thật vì loang LED). Định vị LED đỏ
     thuần JS trên canvas: nhanh, không mạng; khung tìm được vừa
     giải mã 7 đoạn cổng chặt, vừa cắt phóng to gửi Gemini. */
  function redMask(canvas,live){
    var ctx=canvas.getContext("2d",{willReadFrequently:true});
    var img=ctx.getImageData(0,0,canvas.width,canvas.height);
    var d=img.data,W=canvas.width,H=canvas.height;
    var raw=new Uint8Array(W*H);
    for(var y=live?0:Math.floor(H*0.45);y<H;y++){
      for(var x=0;x<W;x++){
        var i=(y*W+x)*4,r=d[i],g=d[i+1],b=d[i+2];
        var mx=Math.max(r,g,b),mn=Math.min(r,g,b);
        var sat=mx?((mx-mn)*255/mx):0;
        if(r===mx&&r-g>42&&r-b>32&&sat>88&&mx>68)
          raw[y*W+x]=1;
      }
    }
    var mask=new Uint8Array(W*H);
    for(var yy=1;yy<H-1;yy++)for(var xx=1;xx<W-1;xx++){
      var j=yy*W+xx;
      if(raw[j]&&raw[j-1]&&raw[j+1]&&raw[j-W]&&raw[j+W]
        &&raw[j-W-1]&&raw[j-W+1]&&raw[j+W-1]&&raw[j+W+1])
        mask[j]=1;
    }
    return {mask:mask,w:W,h:H};
  }
  function ledCandidates(canvas,live){
    var rm=redMask(canvas,live),mask=rm.mask,W=rm.w,H=rm.h;
    var seen=new Uint8Array(W*H),boxes=[];
    for(var start=0;start<W*H;start++){
      if(!mask[start]||seen[start])continue;
      var stack=[start];seen[start]=1;
      var minx=W,maxx=0,miny=H,maxy=0,area=0;
      while(stack.length){
        var cur=stack.pop(),cy=(cur/W)|0,cx=cur-cy*W;
        area++;
        if(cx<minx)minx=cx;if(cx>maxx)maxx=cx;
        if(cy<miny)miny=cy;if(cy>maxy)maxy=cy;
        for(var dy=-1;dy<=1;dy++)for(var dx=-1;dx<=1;dx++){
          var nx=cx+dx,ny=cy+dy;
          if(nx<0||ny<0||nx>=W||ny>=H)continue;
          var ni=ny*W+nx;
          if(mask[ni]&&!seen[ni]){seen[ni]=1;stack.push(ni);}
        }
      }
      if(area>32&&maxy-miny+1>10)
        boxes.push([minx,miny,maxx+1,maxy+1]);
    }
    boxes.sort(function(a,b){return a[1]-b[1]||a[0]-b[0];});
    var groups=[];
    boxes.forEach(function(b){
      var placed=false;
      for(var gi=0;gi<groups.length&&!placed;gi++){
        var g=groups[gi];
        var yov=Math.min(g[3],b[3])-Math.max(g[1],b[1]);
        var xgap=Math.max(b[0]-g[2],g[0]-b[2]);
        if(yov>0.4*Math.min(g[3]-g[1],b[3]-b[1])
          &&xgap<0.7*(g[3]-g[1])){
          g[0]=Math.min(g[0],b[0]);g[1]=Math.min(g[1],b[1]);
          g[2]=Math.max(g[2],b[2]);g[3]=Math.max(g[3],b[3]);
          placed=true;
        }
      }
      if(!placed)groups.push(b.slice());
    });
    var cands=[];
    groups.forEach(function(g){
      var gw=g[2]-g[0],gh=g[3]-g[1],ratio=gw/gh;
      if(live?(gh<H*0.03||gh>H*0.35||ratio<1.2||ratio>4.6)
        :(g[0]>=W*0.38||gh<H*0.018||gh>H*0.09
        ||ratio<1.2||ratio>4.6||g[3]<H*0.55||g[3]>H*0.97))return;
      var pad=Math.round(gh*0.18);
      var x0=Math.max(0,g[0]-pad),y0=Math.max(0,g[1]-pad);
      var x1=Math.min(W,g[2]+pad),y1=Math.min(H,g[3]+pad);
      var cw=x1-x0,ch=y1-y0,sub=new Uint8Array(cw*ch),lit=0;
      for(var yy=0;yy<ch;yy++)for(var xx=0;xx<cw;xx++){
        var v=mask[(y0+yy)*W+(x0+xx)]?1:0;
        sub[yy*cw+xx]=v;lit+=v;
      }
      var dec=decodeGrid(sub,cw,ch);
      var density=lit/(cw*ch);
      var rank=(dec?dec.score:0)
        +(g[3]/H)*0.08
        -Math.abs(ratio-2.4)*0.025
        -Math.max(0,density-0.42)*0.5;
      cands.push({box:g,dec:dec,rank:rank,density:density});
    });
    cands.sort(function(a,b){return b.rank-a.rank;});
    return cands.slice(0,2);
  }
  function localRead(cands){
    if(!cands.length||!cands[0].dec)return null;
    var dec=cands[0].dec;
    if(dec.score<0.88||dec.minOn<0.30||dec.maxOff>0.18
      ||dec.margin<0.02||!(dec.qty>0)||dec.qty>30)return null;
    return {qty:dec.qty,conf:Math.round(dec.score*100)/100,
      source:"opencv"};
  }
  function cropDataUrl(img,iw,ih,canvas,cand){
    var sx=iw/canvas.width,sy=ih/canvas.height;
    var g=cand.box,gh=g[3]-g[1];
    var x0=Math.max(0,(g[0]-gh*1.1)*sx);
    var y0=Math.max(0,(g[1]-gh*0.9)*sy);
    var x1=Math.min(iw,(g[2]+gh*1.1)*sx);
    var y1=Math.min(ih,(g[3]+gh*0.9)*sy);
    var c=document.createElement("canvas");
    c.width=900;c.height=Math.max(180,
      Math.round(900*(y1-y0)/Math.max(1,x1-x0)));
    var ctx=c.getContext("2d");
    ctx.fillStyle="#fff";ctx.fillRect(0,0,c.width,c.height);
    ctx.drawImage(img,x0,y0,x1-x0,y1-y0,0,0,c.width,c.height);
    return c.toDataURL("image/jpeg",0.9);
  }
  function geminiReadOnce(dataUrls,opts){
    opts=opts||{};
    var ctl=(typeof AbortController!=="undefined")
      ?new AbortController():null;
    var timer=ctl?setTimeout(function(){ctl.abort();},
      opts.timeoutMs||40000):null;
    return fetch("/api/legacy/weigh/read-scale",{
      method:"POST",credentials:"same-origin",
      headers:Object.assign({"Content-Type":"application/json",
        "x-vitot-request":"1"},window.vitotActivityHeaders?window.vitotActivityHeaders():{}),
      body:JSON.stringify({dataUrls:dataUrls,live:!!opts.live,
        ctx:window.__vtWeighCtx||null,
        dataUrl:dataUrls[dataUrls.length-1]}),
      signal:ctl?ctl.signal:undefined
    }).then(function(r){
      if(timer)clearTimeout(timer);
      return r.json().catch(function(){return {};})
        .then(function(j){j.__http=r.status;return j;});
    }).then(function(j){
      window.__vtWeighScanLast={at:Date.now(),ok:!!(j&&j.ok),
        reason:(j&&j.reason)||"",model:(j&&j.model)||"",
        confidence:(j&&j.confidence)||0,http:j&&j.__http};
      if(j&&j.ok&&Number(j.qtyKg)>0&&Number(j.qtyKg)<=30
        &&Number(j.confidence)>=0.7)
        return {qty:Math.round(Number(j.qtyKg)*1000)/1000,
          conf:Number(j.confidence),source:"gemini"};
      return null;
    }).catch(function(e){
      if(timer)clearTimeout(timer);
      window.__vtWeighScanLast={at:Date.now(),ok:false,
        reason:(e&&e.name==="AbortError")?"client_timeout":"network"};
      return null;});
  }
  function geminiRead(dataUrls,onRetry){
    var attempt=0;
    function go(){
      attempt++;
      return geminiReadOnce(dataUrls).then(function(hit){
        if(hit||attempt>=3)return hit;
        var reason=(window.__vtWeighScanLast||{}).reason||"";
        if(["invalid_key","not_configured"].indexOf(reason)>=0)
          return null;
        if(onRetry)onRetry(attempt+1);
        return new Promise(function(resolve){
          setTimeout(resolve,attempt===1?1200:3000);
        }).then(go);
      });
    }
    return go();
  }
  function lockKg(kgInput){
    if(!kgInput)return kgInput;
    kgInput.readOnly=true;
    kgInput.setAttribute("readonly","readonly");
    kgInput.setAttribute("inputmode","none");
    kgInput.placeholder="Chụp ảnh cân để quét số kg";
    kgInput.title="Số kg do máy quét từ ảnh cân";
    return kgInput;
  }
  function statusEl(kgInput){
    var el=document.getElementById("vtWeighScanStatus");
    if(el&&el.isConnected)return el;
    el=document.createElement("div");
    el.id="vtWeighScanStatus";
    el.style.cssText="font-size:12px;margin-top:4px;"
      +"color:var(--muted,#5b6b5b)";
    var wrap=kgInput.closest("[data-field]")
      ||kgInput.parentElement;
    if(wrap&&wrap.parentNode)
      wrap.parentNode.insertBefore(el,wrap.nextSibling);
    return el;
  }
  function scanFileHit(file){
    function bitmap(){
      if(window.createImageBitmap)return createImageBitmap(file,{imageOrientation:"from-image"}).catch(function(){return createImageBitmap(file);});
      return new Promise(function(resolve,reject){
        var url=URL.createObjectURL(file),img=new Image();
        img.onload=function(){URL.revokeObjectURL(url);resolve(img);};
        img.onerror=function(){URL.revokeObjectURL(url);reject(new Error("bad-image"));};
        img.src=url;
      });
    }
    return bitmap().then(function(img){
      var iw=img.naturalWidth||img.width,ih=img.naturalHeight||img.height;
      function makeCanvas(maxEdge){
        var scale=Math.min(1,maxEdge/Math.max(iw,ih));
        var c=document.createElement("canvas");
        c.width=Math.max(1,Math.round(iw*scale));
        c.height=Math.max(1,Math.round(ih*scale));
        c.getContext("2d").drawImage(img,0,0,c.width,c.height);
        return c;
      }
      var cvCanvas=makeCanvas(960),gemCanvas=makeCanvas(1024),cands=[];
      try{cands=ledCandidates(cvCanvas);}catch(e){}
      var localHit=null;try{localHit=localRead(cands);}catch(e){}
      if(localHit){if(img.close)img.close();return localHit;}
      var dataUrls=cands.map(function(cand){return cropDataUrl(img,iw,ih,cvCanvas,cand);});
      dataUrls.push(gemCanvas.toDataURL("image/jpeg",0.82));
      return geminiRead(dataUrls).then(function(hit){if(img.close)img.close();return hit;});
    }).catch(function(){return null;});
  }
  function fallbackCapture(kgInput,onDone){
    var inp=document.createElement("input");
    inp.type="file";inp.accept="image/*";inp.setAttribute("capture","environment");
    inp.style.display="none";document.body.appendChild(inp);
    inp.addEventListener("change",function(){
      var file=inp.files&&inp.files[0];inp.remove();
      if(!file)return;
      if(typeof toast==="function")toast("info","Đang quét số cân từ ảnh…");
      scanFileHit(file).then(function(hit){
        if(!hit){
          if(typeof toast==="function")toast("err","Chưa quét được số cân. Chụp thẳng màn hình cân gần hơn rồi chụp lại.");
          return;
        }
        if(onDone){onDone(file,hit);return;}
        if(kgInput){
          fillKg(hit,kgInput);
          var input=document.getElementById("photoCaptureInput");
          if(input&&window.DataTransfer){
            suppressScan=true;
            var dt=new DataTransfer();dt.items.add(file);
            input.files=dt.files;
            input.dispatchEvent(new Event("change",{bubbles:true}));
            setTimeout(function(){suppressScan=false;},300);
          }
        }
      });
    });
    inp.click();
  }
  function scan(file,kgInput){
    var seq=++scanSeq;
    lockKg(kgInput);
    kgInput.value="";lastMachineFill="";
    window.__vtWeighMachine=null;
    var st=statusEl(kgInput);
    st.textContent="Đang quét số cân…";
    function bitmap(){
      if(window.createImageBitmap)return createImageBitmap(file,{imageOrientation:"from-image"}).catch(function(){return createImageBitmap(file);});
      return new Promise(function(resolve,reject){
        var url=URL.createObjectURL(file),img=new Image();
        img.onload=function(){URL.revokeObjectURL(url);
          resolve(img);};
        img.onerror=function(){URL.revokeObjectURL(url);
          reject(new Error("bad-image"));};
        img.src=url;
      });
    }
    bitmap().then(function(img){
      var iw=img.naturalWidth||img.width,
        ih=img.naturalHeight||img.height;
      function makeCanvas(maxEdge){
        var scale=Math.min(1,maxEdge/Math.max(iw,ih));
        var c=document.createElement("canvas");
        c.width=Math.max(1,Math.round(iw*scale));
        c.height=Math.max(1,Math.round(ih*scale));
        c.getContext("2d").drawImage(img,0,0,c.width,c.height);
        return c;
      }
      var cvCanvas=makeCanvas(960),gemCanvas=makeCanvas(1024);
      var cands=[];
      try{cands=ledCandidates(cvCanvas);}catch(e){cands=[];}
      var localHit=null;
      try{localHit=localRead(cands);}catch(e){localHit=null;}
      var dataUrls=cands.map(function(cand){
        return cropDataUrl(img,iw,ih,cvCanvas,cand);});
      dataUrls.push(gemCanvas.toDataURL("image/jpeg",0.82));
      window.__vtWeighScanLast={at:Date.now(),stage:"local",
        candidates:cands.length,
        localScore:cands[0]&&cands[0].dec
          ?Math.round(cands[0].dec.score*100)/100:0};
      return (localHit?Promise.resolve(localHit)
          :geminiRead(dataUrls,function(n){
              if(seq===scanSeq)st.textContent=
                "Đang quét lại lần "+n+"/3…";}))
        .then(function(hit){
          if(!kgInput.isConnected)
            kgInput=document.getElementById("f_kg")||kgInput;
          st=statusEl(kgInput);
          if(img.close)img.close();
          if(seq!==scanSeq||!kgInput.isConnected)return;
          if(!hit){
            st.textContent=(window.__vtWeighScanLast
              &&["invalid_key","not_configured"].indexOf(
                window.__vtWeighScanLast.reason)>=0)
              ?"Máy quét chưa sẵn sàng, báo Admin kiểm tra khóa/hạn mức."
              :"Chưa quét được cân. Chụp thẳng màn hình cân gần hơn rồi chụp lại.";
            return;
          }
          window.__vtWeighMachine={qty:hit.qty,conf:hit.conf,
            source:hit.source,at:Date.now()};
          lockKg(kgInput);
          kgInput.value=String(hit.qty);
          lastMachineFill=String(hit.qty);
          kgInput.dispatchEvent(new Event("input",
            {bubbles:true}));
          kgInput.dispatchEvent(new Event("change",
            {bubbles:true}));
          st.textContent="Đã quét "
            +String(hit.qty).replace(".",",")
            +" kg · kiểm tra rồi Lưu.";
        });
    }).catch(function(){
      if(seq===scanSeq&&kgInput.isConnected)
        st.textContent=(window.__vtWeighScanLast
              &&["invalid_key","not_configured"].indexOf(
                window.__vtWeighScanLast.reason)>=0)
              ?"Máy quét chưa sẵn sàng, báo Admin kiểm tra khóa/hạn mức."
              :"Chưa quét được cân. Chụp thẳng màn hình cân gần hơn rồi chụp lại.";
    });
  }

  /* v78 camera quét trực tiếp: số phải ổn định mới cho Chụp.
     Ổn định = 2 lượt đọc cùng số, hoặc 1 lượt Gemini conf>=0,97
     và khung LED đứng yên 3 khung hình liên tiếp. */
  function stableNext(st,hit,boxStable){
    if(!hit||!(hit.qty>0))return {qty:null,count:0,ready:false};
    var same=st&&st.qty!=null&&Math.abs(st.qty-hit.qty)<=0.001;
    var count=same?st.count+1:1;
    /* v93 June chốt: bắt được số đầu tiên là tự chụp/lưu luôn,
       không quét đi quét lại chờ ổn định. */
    return {qty:hit.qty,count:count,hit:hit,ready:true};
  }
  /* v81: LED đỏ lóa/mờ khiến ledCandidates rỗng thì camera cũ
     không bao giờ gọi Gemini (đứng im "Chưa thấy số cân", không
     audit). Dự phòng: cắt đúng vùng khung ngắm giữa màn hình gửi
     Gemini đọc trực tiếp như mắt người. */
  function centerCropDataUrl(c){
    /* v87 bỏ khung: không định vị được LED thì gửi toàn khung
       hình, Gemini tự tìm ô TRỌNG LƯỢNG ở bất kỳ vị trí nào. */
    var out=document.createElement("canvas");
    out.width=900;out.height=Math.max(200,
      Math.round(900*c.height/Math.max(1,c.width)));
    out.getContext("2d").drawImage(c,0,0,out.width,out.height);
    return out.toDataURL("image/jpeg",0.88);
  }
  var liveCam=null,suppressScan=false;
  function stopLive(){
    if(!liveCam)return;
    clearInterval(liveCam.timer);
    if(liveCam.stream)liveCam.stream.getTracks()
      .forEach(function(t){t.stop();});
    if(liveCam.el)liveCam.el.remove();
    liveCam=null;
  }
  function fillKg(hit,kgInput){
    window.__vtWeighMachine={qty:hit.qty,conf:hit.conf,
      source:hit.source,at:Date.now()};
    lockKg(kgInput);
    kgInput.value=String(hit.qty);lastMachineFill=String(hit.qty);
    kgInput.dispatchEvent(new Event("input",{bubbles:true}));
    kgInput.dispatchEvent(new Event("change",{bubbles:true}));
    statusEl(kgInput).textContent="Đã quét "
      +String(hit.qty).replace(".",",")+" kg · kiểm tra rồi Lưu.";
  }
  function openLive(kgInput,onDone,label){
    stopLive();
    if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia
      ||!window.isSecureContext){
      fallbackCapture(kgInput,onDone);
      return;
    }
    var el=document.createElement("div");
    el.id="vtWeighLive";
    el.style.cssText="position:fixed;inset:0;z-index:9999;background:#0b120c;"
      +"display:flex;flex-direction:column;color:#fff";
    el.innerHTML='<div style="position:relative;flex:1;overflow:hidden">'
      +'<video autoplay muted playsinline style="width:100%;height:100%;object-fit:cover"></video>'
      +'</div>' /* v87 June chốt bỏ khung ngắm: đưa cân vào màn hình là app tự nhận diện toàn khung hình */
      +'<div style="padding:14px 16px calc(14px + env(safe-area-inset-bottom));text-align:center">'
      +'<div id="vtLiveQty" style="font-size:44px;font-weight:800;line-height:1">--,--- kg</div>'
      +'<div id="vtLiveStatus" role="status" style="min-height:22px;margin:8px 0 12px;font-size:14px">Đang mở camera…</div>'
      +'<div style="display:flex;gap:10px;justify-content:center">'
      +'<button type="button" id="vtLiveClose" style="height:48px;padding:0 22px;border-radius:10px;border:1px solid #ffffff66;background:transparent;color:#fff;font-size:16px">Đóng</button>'
      +'<button type="button" id="vtLiveShot" style="height:48px;padding:0 34px;border-radius:10px;border:0;background:#9db8a2;color:#102014;font-size:17px;font-weight:700">Chụp ảnh</button>'
      +'</div></div>';
    document.body.appendChild(el);
    var video=el.querySelector("video"),qtyEl=el.querySelector("#vtLiveQty"),
      stEl=el.querySelector("#vtLiveStatus"),shot=el.querySelector("#vtLiveShot"),
      frame={style:{}};
    var cam={el:el,stream:null,timer:null,busy:false,reads:0,
      stable:{qty:null,count:0,ready:false},lastBox:null,boxStable:0,
      lastReadAt:0,hit:null,frameCanvas:null,boxSince:0,cooldownUntil:0};
    liveCam=cam;
    el.querySelector("#vtLiveClose").addEventListener("click",stopLive);
    shot.addEventListener("click",function(){
      if(!cam.stable.ready||!cam.frameCanvas){
        if(!video.videoWidth||cam.busy)return;
        cam.busy=true;shot.disabled=true;stEl.textContent="Đang quét số cân từ ảnh chụp…";
        var mc=document.createElement("canvas");
        mc.width=video.videoWidth;mc.height=video.videoHeight;
        mc.getContext("2d").drawImage(video,0,0);
        mc.toBlob(function(blob){
          if(!blob){cam.busy=false;shot.disabled=false;return;}
          var file=new File([blob],"anh-can.jpg",{type:"image/jpeg"});
          scanFileHit(file).then(function(hit){
            cam.busy=false;shot.disabled=false;
            if(liveCam!==cam)return;
            if(!hit){stEl.textContent="Chưa quét được số cân. Đưa gần ô TRỌNG LƯỢNG hơn, tránh lóa rồi Chụp ảnh lại.";return;}
            cam.frameCanvas=mc;cam.hit=hit;
            cam.stable={qty:hit.qty,count:2,ready:true};
            qtyEl.textContent=String(hit.qty).replace(".",",")+" kg";
            stEl.textContent="Đã có số cân. Đang tự chụp…";
            shot.click();
          });
        },"image/jpeg",0.9);
        return;
      }
      shot.disabled=true;stEl.textContent="Đang lưu ảnh cân…";
      cam.frameCanvas.toBlob(function(blob){
        if(!blob){shot.disabled=false;cam.autoShot=false;return;}
        var file=new File([blob],"anh-can.jpg",{type:"image/jpeg"});
        if(onDone){var hit=cam.hit;stopLive();onDone(file,hit);return;}
        fillKg(cam.hit,kgInput);
        var input=document.getElementById("photoCaptureInput");
        stopLive();
        if(input&&window.DataTransfer){
          suppressScan=true;
          var dt=new DataTransfer();dt.items.add(file);
          input.files=dt.files;
          input.dispatchEvent(new Event("change",{bubbles:true}));
          setTimeout(function(){suppressScan=false;},300);
        }
        if(navigator.vibrate)navigator.vibrate(60);
      },"image/jpeg",0.9);
    });
    navigator.mediaDevices.getUserMedia({audio:false,video:{
      facingMode:{ideal:"environment"},
      width:{ideal:1920},height:{ideal:1080}}}).then(function(stream){
      if(liveCam!==cam){stream.getTracks().forEach(function(t){t.stop();});return;}
      cam.stream=stream;video.srcObject=stream;
      if(video.play)video.play().catch(function(){});
      stEl.textContent=(label?label+" · ":"")+"Hướng camera vào cân, giữ yên…";
      cam.timer=setInterval(function(){tickLive(cam,video,qtyEl,stEl,shot,frame);},650);
    }).catch(function(err){
      /* v81: quyền camera bị chặn/không có camera sau thì báo rõ
         ngay trên màn quét + nút chụp ảnh hệ thống, không đóng im
         lặng khiến Kho tưởng quét không hoạt động. */
      window.__vtWeighScanLast={at:Date.now(),ok:false,
        stage:"camera",reason:(err&&err.name)||"camera_error"};
      stEl.textContent="Chưa mở được camera (quyền camera bị chặn). Bấm Chụp ảnh để chụp cân, hoặc bật quyền camera cho app rồi thử lại.";
      shot.disabled=false;shot.style.display="";shot.textContent="Chụp ảnh";
      shot.style.background="#35d461";
      shot.onclick=function(){
        stopLive();
        fallbackCapture(kgInput,onDone);
      };
    });
  }
  /* v87: không thấy LED đỏ trong khung thì không gọi Gemini.
     Ảnh June chụp camera hướng vào laptop vẫn báo Đang quét và
     tốn lượt mỗi 1,6 giây dù không có cân trong khung. */
  function redLedInFrame(canvas){
    try{
      var ctx=canvas.getContext("2d",{willReadFrequently:true});
      var x0=0,x1=canvas.width,y0=0,y1=canvas.height;
      var img=ctx.getImageData(x0,y0,x1-x0,y1-y0),d=img.data,count=0;
      for(var i=0;i<d.length;i+=8){
        var r=d[i],g=d[i+1],b=d[i+2];
        var mx=Math.max(r,g,b),mn=Math.min(r,g,b);
        var sat=mx?((mx-mn)*255/mx):0;
        if(r===mx&&r-g>42&&r-b>32&&sat>88&&mx>68)count++;
      }
      return count;
    }catch(e){return 9999;}
  }
  function tickLive(cam,video,qtyEl,stEl,shot,frame){
    if(liveCam!==cam||video.readyState<2||cam.busy)return;
    var vw=video.videoWidth,vh=video.videoHeight;if(!vw||!vh)return;
    var scale=Math.min(1,960/Math.max(vw,vh));
    var c=document.createElement("canvas");
    c.width=Math.round(vw*scale);c.height=Math.round(vh*scale);
    c.getContext("2d").drawImage(video,0,0,c.width,c.height);
    var cands=[];try{cands=ledCandidates(c,true);}catch(e){}
    window.__vtWeighLiveDiag={at:Date.now(),candidates:cands.length,
      reads:cam.reads,stableQty:cam.stable.qty,
      ready:cam.stable.ready,boxStable:cam.boxStable};
    if(cands.length){
      var box=cands[0].box,cx=(box[0]+box[2])/2/c.width,cy=(box[1]+box[3])/2/c.height;
      if(cam.lastBox&&Math.abs(cx-cam.lastBox[0])<0.03&&Math.abs(cy-cam.lastBox[1])<0.03)
        cam.boxStable++;else{cam.boxStable=1;cam.boxSince=Date.now();}
      cam.lastBox=[cx,cy];
      if(cam.stable.ready&&cam.boxStable===1){
        cam.stable={qty:null,count:0,ready:false};
        shot.disabled=true;frame.style.borderColor="#fff";
        qtyEl.textContent="--,--- kg";
        stEl.textContent="Số cân vừa đổi. Giữ yên để quét lại…";
      }
      var localHit=null;try{localHit=localRead(cands);}catch(e){}
      if(localHit){acceptLive(cam,localHit,c,qtyEl,stEl,shot,frame);return;}
    }else{
      cam.boxStable=0;cam.lastBox=null;cam.boxSince=0;
    }
    if(cam.stable.ready)return;
    var now=Date.now();
    if(!cands.length&&redLedInFrame(c)<600){
      stEl.textContent="Chưa thấy số cân. Hướng camera vào cân, giữ yên…";
      return;
    }
    if((cam.totalReads||0)>=18){
      stEl.textContent="Chưa đọc được sau nhiều lượt quét. Đóng camera, đưa gần ô TRỌNG LƯỢNG hơn rồi mở quét lại.";
      return;
    }
    if(now<cam.cooldownUntil)return;
    if(cam.reads>=12){
      /* Bảo vệ hạn mức Gemini: nghỉ 15 giây rồi quét tiếp, báo rõ
         thay vì gọi liên tục tới hết quota rồi chết hẳn. */
      cam.reads=0;cam.cooldownUntil=now+15000;
      stEl.textContent="Chưa đọc được. Đưa camera gần ô TRỌNG LƯỢNG hơn, tránh lóa, giữ yên — app tự quét tiếp…";
      return;
    }
    if(now-cam.lastReadAt<1600)return;
    cam.busy=true;cam.reads++;cam.totalReads=(cam.totalReads||0)+1;cam.lastReadAt=now;
    stEl.textContent=cands.length?"Đang quét số cân… giữ yên"
      :"Đang quét số cân… giữ yên";
    /* v81: mỗi lượt live chỉ 1 ảnh (cắt LED nếu định vị được,
       không thì cắt khung ngắm) — nhẹ hạn mức, nhanh hơn 3 ảnh. */
    var urls=[cands.length
      ?cropDataUrl(c,c.width,c.height,c,cands[0])
      :centerCropDataUrl(c)];
    geminiReadOnce(urls,{live:true,timeoutMs:20000}).then(function(hit){
      cam.busy=false;
      if(liveCam!==cam)return;
      if(hit)acceptLive(cam,hit,c,qtyEl,stEl,shot,frame);
      else{
        var reason=(window.__vtWeighScanLast||{}).reason||"";
        stEl.textContent=(reason==="invalid_key"||reason==="not_configured")
          ?"Máy quét chưa sẵn sàng, báo Admin kiểm tra khóa/hạn mức."
          :(reason==="quota"
            ?"Máy quét đang hết hạn mức, app tự thử lại…"
            :"Đang quét số cân… đưa gần cân hơn, giữ yên");
      }
    });
  }
  function acceptLive(cam,hit,canvas,qtyEl,stEl,shot,frame){
    /* Khung đứng yên từ trước lúc gọi Gemini (>=1,2 giây) cũng là
       ổn định: conf cao chốt ngay 1 lượt, không chờ lượt 2. */
    var boxOk=cam.boxStable>=3
      ||(cam.boxSince&&Date.now()-cam.boxSince>=1200)?3:cam.boxStable;
    cam.stable=stableNext(cam.stable,hit,boxOk);
    cam.hit=hit;
    /* Giữ đúng khung hình đã đọc số làm ảnh bằng chứng. */
    var big=document.createElement("canvas");
    big.width=canvas.width;big.height=canvas.height;
    big.getContext("2d").drawImage(canvas,0,0);
    cam.frameCanvas=big;
    qtyEl.textContent=String(hit.qty).replace(".",",")+" kg";
    if(cam.stable.ready){
      shot.disabled=false;shot.style.background="#35d461";
      stEl.textContent="Đã có số cân. Đang tự chụp…";
      if(navigator.vibrate)navigator.vibrate(40);
      /* v88 June chốt: có kg ổn định là tự chụp, không chờ ấn
         nút. Chờ 350ms để Kho kịp thấy số, chụp đúng khung
         hình đã đọc số làm ảnh bằng chứng. */
      if(!cam.autoShot){
        cam.autoShot=true;
        setTimeout(function(){
          if(liveCam===cam&&cam.stable.ready)shot.click();
        },350);
      }
    }else stEl.textContent="Đang giữ yên để chốt số…";
  }
  ["click","focusin","touchstart"].forEach(function(ev){
    document.addEventListener(ev,function(){
      var title=(document.getElementById("modalTitle")||{})
        .textContent||"";
      if(/Cân hàng/.test(title))
        lockKg(document.getElementById("f_kg"));
    },true);
  });
  document.addEventListener("click",function(e){
    var t=e.target;
    /* v81 GỐC: nút Chụp ảnh chứa icon SVG, chạm vào icon thì
       e.target là svg/use không có id photoCapture — handler cũ
       bỏ qua, rơi về camera hệ thống, không quét trực tiếp. */
    var btn=t&&t.closest?t.closest("#photoCapture"):null;
    if(!btn)return;
    var title=(document.getElementById("modalTitle")||{}).textContent||"";
    if(!/Cân hàng/.test(title))return;
    var kgInput=document.getElementById("f_kg");if(!kgInput)return;
    e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();
    openLive(kgInput);
  },true);
  document.addEventListener("visibilitychange",function(){
    if(document.hidden)stopLive();});
  document.addEventListener("change",function(e){
    if(suppressScan)return;
    var input=e.target;
    if(!input||input.type!=="file"||!input.files
      ||!input.files[0])return;
    if(!/^image\//.test(input.files[0].type||""))return;
    var title=(document.getElementById("modalTitle")||{})
      .textContent||"";
    if(!/Cân hàng/.test(title))return;
    var kgInput=document.getElementById("f_kg");
    if(!kgInput)return;
    scan(input.files[0],kgInput);
  });
  /* v89 June chốt: phiếu đã có đủ thông tin, ấn Cân + chụp ảnh
     là mở camera quét luôn, không hiện form Cân hàng nữa. Có kg
     tự chụp rồi lưu thẳng đúng dòng chờ cân đầu tiên của phiếu,
     ảnh tải Drive nền và tự gắn như luồng cũ. Phiếu nhiều dòng:
     cân xong dòng này, ấn lại để cân dòng tiếp theo. */
  if(typeof openForm==="function"){
    var origOpenForm=openForm;
    openForm=function(name,arg){
      if(name!=="weigh-do"||!arg)return origOpenForm(name,arg);
      var t=((typeof state!=="undefined"&&state.weighTickets)||[])
        .filter(function(x){return x.id===String(arg).split("|")[0];})[0];
      var want=Number(String(arg).split("|")[1]);
      var idx=t&&t.lines[want]&&t.lines[want].st==="cho"?want:(t?(t.lines||[]).findIndex(function(l){
        return l.st==="cho"&&l.lineId;}):-1);
      if(!t||!t.requestId||idx<0)return origOpenForm(name,arg);
      var line=t.lines[idx];
      window.__vtWeighCtx={code:t.id,lineId:line.lineId,prod:line.prod};
      openLive(null,function(file,hit){
        window.__vtWeighMachine={qty:hit.qty,conf:hit.conf,
          source:hit.source,at:Date.now()};
        if(window.vitotDriveUpload)
          window.vitotDriveUpload(file,"weigh",t.id);
        var url="";try{url=URL.createObjectURL(file);}catch(e){}
        formSaveHook("weigh-do",t.id,
          {kg:String(hit.qty),line:"Dòng "+(idx+1)+" · "+line.prod},
          {done:true,url:url,fileId:"",photoUrl:""});
      },line.prod);
    };
  }
  window.__vtWeighScanTest={decodeGrid:decodeGrid,
    decodeDigit:decodeDigit,ledCandidates:ledCandidates,
    localRead:localRead,lockKg:lockKg,stableNext:stableNext,
    centerCropDataUrl:centerCropDataUrl};
})();
