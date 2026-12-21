"use strict";
/* v2.201226.73 June chốt: quét số cân phiếu cân theo thứ tự
   OpenCV.js 7 đoạn ngay trên điện thoại -> Gemini dự phòng ->
   nhập tay cuối. Chỉ quét TRỌNG LƯỢNG kg, không đơn giá/thành
   tiền. Máy chỉ điền sẵn ô kg, Kho kiểm tra rồi mới Lưu; không
   tự lưu, không ghi đè số Kho đã gõ tay.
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
  function loadOpenCv(){
    if(window.cv&&window.cv.Mat)return Promise.resolve(window.cv);
    if(opencvPromise)return opencvPromise;
    opencvPromise=new Promise(function(resolve,reject){
      var done=false;
      var timer=setTimeout(function(){
        if(!done){done=true;reject(new Error("opencv-timeout"));}
      },15000);
      window.Module={onRuntimeInitialized:function(){
        if(!done){done=true;clearTimeout(timer);
          resolve(window.cv);}
      }};
      var s=document.createElement("script");
      s.src="https://docs.opencv.org/4.10.0/opencv.js";
      s.async=true;
      s.onerror=function(){
        if(!done){done=true;clearTimeout(timer);
          reject(new Error("opencv-load"));}};
      document.head.appendChild(s);
    }).catch(function(e){opencvPromise=null;throw e;});
    return opencvPromise;
  }
  function opencvRead(canvas){
    return loadOpenCv().then(function(cv){
      var src=cv.imread(canvas),hsv=new cv.Mat(),
        m1=new cv.Mat(),m2=new cv.Mat(),mask=new cv.Mat(),
        contours=new cv.MatVector(),hier=new cv.Mat();
      try{
        cv.cvtColor(src,hsv,cv.COLOR_RGBA2RGB);
        cv.cvtColor(hsv,hsv,cv.COLOR_RGB2HSV);
        cv.inRange(hsv,new cv.Mat(hsv.rows,hsv.cols,cv.CV_8UC3,
          [0,90,70,0]),new cv.Mat(hsv.rows,hsv.cols,cv.CV_8UC3,
          [10,255,255,0]),m1);
        cv.inRange(hsv,new cv.Mat(hsv.rows,hsv.cols,cv.CV_8UC3,
          [160,90,70,0]),new cv.Mat(hsv.rows,hsv.cols,cv.CV_8UC3,
          [180,255,255,0]),m2);
        cv.bitwise_or(m1,m2,mask);
        var H=mask.rows,W=mask.cols;
        for(var y=0;y<Math.floor(H*0.5);y++)
          for(var x=0;x<W;x++)mask.ucharPtr(y,x)[0]=0;
        var kernel=cv.Mat.ones(3,3,cv.CV_8U);
        cv.erode(mask,mask,kernel);kernel.delete();
        cv.findContours(mask,contours,hier,cv.RETR_EXTERNAL,
          cv.CHAIN_APPROX_SIMPLE);
        var boxes=[];
        for(var i=0;i<contours.size();i++){
          var c=contours.get(i),r=cv.boundingRect(c);
          if(cv.contourArea(c)>60&&r.height>14)
            boxes.push([r.x,r.y,r.x+r.width,r.y+r.height]);
          c.delete();
        }
        var groups=[];
        boxes.sort(function(a,b){return a[1]-b[1]||a[0]-b[0];});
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
        var cands=groups.filter(function(g){
          var gw=g[2]-g[0],gh=g[3]-g[1];
          return g[0]<W*0.35&&gh>H*0.022&&gh<H*0.085
            &&gw/gh>1.5&&gw/gh<3.4&&g[3]>H*0.58;
        });
        if(!cands.length)return null;
        cands.sort(function(a,b){return b[3]-a[3];});
        var g=cands[0],pad=Math.round((g[3]-g[1])*0.18);
        var x0=Math.max(0,g[0]-pad),y0=Math.max(0,g[1]-pad);
        var x1=Math.min(W,g[2]+pad),y1=Math.min(H,g[3]+pad);
        var cw=x1-x0,ch=y1-y0,sub=new Uint8Array(cw*ch);
        for(var yy=0;yy<ch;yy++)
          for(var xx=0;xx<cw;xx++)
            sub[yy*cw+xx]=mask.ucharPtr(y0+yy,x0+xx)[0]?1:0;
        var dec=decodeGrid(sub,cw,ch);
        if(!dec)return null;
        /* Cổng cực chặt: ảnh thật cho thấy điểm 0,85-0,89 vẫn
           sai chữ số vì loang LED; chỉ nhận khi nét bật/tắt
           tách rõ và ứng viên thứ hai thua xa. */
        if(dec.score<0.88||dec.minOn<0.30||dec.maxOff>0.18
          ||dec.margin<0.02||!(dec.qty>0)||dec.qty>30)return null;
        return {qty:dec.qty,conf:Math.round(dec.score*100)/100,
          source:"opencv"};
      }finally{
        src.delete();hsv.delete();m1.delete();m2.delete();
        mask.delete();contours.delete();hier.delete();
      }
    });
  }
  function geminiRead(canvas){
    var dataUrl=canvas.toDataURL("image/jpeg",0.82);
    var ctl=(typeof AbortController!=="undefined")
      ?new AbortController():null;
    var timer=ctl?setTimeout(function(){ctl.abort();},45000):null;
    return fetch("/api/legacy/weigh/read-scale",{
      method:"POST",credentials:"same-origin",
      headers:{"Content-Type":"application/json",
        "x-vitot-request":"1"},
      body:JSON.stringify({dataUrl:dataUrl}),
      signal:ctl?ctl.signal:undefined
    }).then(function(r){
      if(timer)clearTimeout(timer);
      return r.json().catch(function(){return {};});
    }).then(function(j){
      if(j&&j.ok&&Number(j.qtyKg)>0&&Number(j.qtyKg)<=30
        &&Number(j.confidence)>=0.7)
        return {qty:Math.round(Number(j.qtyKg)*1000)/1000,
          conf:Number(j.confidence),source:"gemini"};
      return null;
    }).catch(function(){
      if(timer)clearTimeout(timer);return null;});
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
  function scan(file,kgInput){
    var seq=++scanSeq;
    var st=statusEl(kgInput);
    st.textContent="Đang quét số cân…";
    var typedBefore=String(kgInput.value||"").trim();
    function bitmap(){
      if(window.createImageBitmap)return createImageBitmap(file);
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
      var cvCanvas=makeCanvas(1280),gemCanvas=makeCanvas(1024);
      return opencvRead(cvCanvas).catch(function(){return null;})
        .then(function(hit){
          return hit||geminiRead(gemCanvas);
        }).then(function(hit){
          if(img.close)img.close();
          if(seq!==scanSeq||!kgInput.isConnected)return;
          if(!hit){
            st.textContent="Chưa quét được cân, nhập tay.";
            return;
          }
          window.__vtWeighMachine={qty:hit.qty,conf:hit.conf,
            source:hit.source,at:Date.now()};
          var cur=String(kgInput.value||"").trim();
          if(!cur||cur===typedBefore&&!typedBefore
            ||cur===lastMachineFill){
            kgInput.value=String(hit.qty);
            lastMachineFill=String(hit.qty);
            kgInput.dispatchEvent(new Event("input",
              {bubbles:true}));
            kgInput.dispatchEvent(new Event("change",
              {bubbles:true}));
          }
          st.textContent="Đã quét "
            +String(hit.qty).replace(".",",")
            +" kg · kiểm tra rồi Lưu.";
        });
    }).catch(function(){
      if(seq===scanSeq&&kgInput.isConnected)
        st.textContent="Chưa quét được cân, nhập tay.";
    });
  }
  document.addEventListener("change",function(e){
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
  window.__vtWeighScanTest={decodeGrid:decodeGrid,
    decodeDigit:decodeDigit};
})();
