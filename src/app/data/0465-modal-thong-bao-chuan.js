"use strict";
/* Modal/thông báo dùng chung: chuẩn hoá hiển thị, không đổi nghiệp vụ.
   Loading chỉ hiện khi thao tác chủ động gọi; cập nhật app nền im lặng. */
(function(){
  if(window.__vtModalSystem)return;
  window.__vtModalSystem=true;
  var rawOpenModal=typeof openModal==="function"?openModal:null;
  var rawCloseModal=typeof closeModal==="function"?closeModal:null;
  var rawToast=typeof toast==="function"?toast:null;
  if(!rawOpenModal||!rawCloseModal)return;

  function cleanMessage(value){
    var t=String(value==null?"":value).replace(/\s+/g," ").trim();
    t=t.replace(/\s*https?:\/\/\S+/gi,"");
    t=t.replace(/\[[A-Za-z0-9_.:-]+\]\s*/g,"");
    t=t.replace(/\b(?:HTTP|status|code|error code|mã lỗi)\s*[:#]?\s*\d{3,}\b/gi,"");
    t=t.replace(/\b(?:TypeError|ReferenceError|SyntaxError|FetchError|AbortError)\b[:\s]*/gi,"");
    t=t.replace(/\s+([.,;:])/g,"$1").trim();
    if(t.length>220)t=t.slice(0,217).trim()+"…";
    return t||"Chưa thực hiện được, đã báo Admin";
  }
  function classify(title,sub,body,okLabel){
    var text=(title+" "+sub+" "+okLabel).toLowerCase();
    if(/<input|<select|<textarea|photo-box|data-field/i.test(body))return "form";
    if(okLabel&&/xóa|xoá|hủy|huỷ|khóa|khoá|đóng kỳ|chốt|duyệt|từ chối|xác nhận|lưu|gửi|báo cáo/.test(text))return "confirm";
    if(/không|chưa|lỗi|thất bại|bị chặn|hết hạn|quá hạn/.test(text)&&!okLabel)return "error";
    if(/đã |thành công|hoàn tất|xong/.test(text)&&!okLabel)return "success";
    if(body.length>700||/<table|<img|d-row/i.test(body))return "detail";
    return "info";
  }
  function iconName(type){
    return type==="error"?"x":type==="confirm"?"alert":type==="info"?"bell":"check";
  }
  function decorate(type){
    var modal=document.querySelector(".modal");
    var title=document.getElementById("modalTitle");
    var sub=document.getElementById("modalSub");
    var foot=document.getElementById("modalFoot");
    if(!modal||!title||!sub)return;
    modal.dataset.vtModalType=type;
    var head=modal.querySelector(".vt-modal-head");
    if(!head){
      head=document.createElement("div");head.className="vt-modal-head";
      var icon=document.createElement("span");icon.className="vt-modal-icon";icon.setAttribute("aria-hidden","true");
      var heading=document.createElement("div");heading.className="vt-modal-heading";
      var close=document.createElement("button");close.type="button";close.className="vt-modal-close";
      close.setAttribute("aria-label","Đóng");close.innerHTML=typeof ic==="function"?ic("x","sm"):"×";
      close.addEventListener("click",function(){closeModal();});
      modal.insertBefore(head,modal.firstChild);
      head.appendChild(icon);head.appendChild(heading);head.appendChild(close);
      heading.appendChild(title);heading.appendChild(sub);
    }
    var iconEl=head.querySelector(".vt-modal-icon");
    if(iconEl)iconEl.innerHTML=typeof ic==="function"?ic(iconName(type),"sm"):"";
    /* Chuẩn header modal: bóng đèn hướng dẫn nằm ngay cạnh
       tiêu đề/tên, không bị bỏ lại ở hàng cũ phía trái/dưới.
       Nội dung hướng dẫn mở gọn ngay dưới dòng phụ. */
    var heading=head.querySelector(".vt-modal-heading");
    if(heading){
      var titleLine=heading.querySelector(".vt-modal-title-line");
      if(!titleLine){
        titleLine=document.createElement("div");
        titleLine.className="vt-modal-title-line";
        heading.insertBefore(titleLine,heading.firstChild);
      }
      titleLine.appendChild(title);
      Array.prototype.forEach.call(
        modal.querySelectorAll(".modal-info-bulb"),
        function(btn){titleLine.appendChild(btn);});
      heading.appendChild(sub);
      Array.prototype.forEach.call(
        modal.querySelectorAll(".modal-info-box"),
        function(box){heading.appendChild(box);});
      Array.prototype.forEach.call(
        modal.querySelectorAll(".modal-title-row"),
        function(row){if(!row.children.length)row.remove();});
    }
    if(foot){
      Array.prototype.forEach.call(foot.querySelectorAll(".btn"),function(btn){
        btn.style.borderRadius="10px";
        if(/xóa|xoá|hủy|huỷ|từ chối/i.test(btn.textContent)&&btn.id==="modalOk")
          btn.classList.add("danger");
      });
    }
  }
  openModal=function(title,sub,bodyHTML,okLabel,onOk){
    var type=classify(String(title||""),String(sub||""),String(bodyHTML||""),String(okLabel||""));
    var out=rawOpenModal(title,sub,bodyHTML,okLabel,onOk);
    decorate(type);
    return out;
  };
  window.openModal=openModal;
  closeModal=function(){
    var modal=document.querySelector(".modal");
    if(modal)delete modal.dataset.vtModalType;
    return rawCloseModal();
  };
  window.closeModal=closeModal;
  if(rawToast){
    var lastToast={key:"",at:0};
    function loginVisible(){
      var o=document.getElementById("loginOverlay");
      return !!((o&&o.classList.contains("on"))
        ||!document.body.classList.contains("authed"));
    }
    function clearToasts(){
      var box=document.getElementById("toasts");
      if(box)box.innerHTML="";
      lastToast={key:"",at:0};
    }
    /* Toast của phiên/thao tác trước không được sống sang màn
       đăng nhập: xóa ngay khi overlay đăng nhập mở hoặc body
       mất trạng thái authed (đăng xuất/hết phiên). */
    if(window.MutationObserver){
      var authObserver=new MutationObserver(function(){
        if(loginVisible())clearToasts();
      });
      authObserver.observe(document.body,
        {attributes:true,attributeFilter:["class"]});
      var loginOverlay=document.getElementById("loginOverlay");
      if(loginOverlay)authObserver.observe(loginOverlay,
        {attributes:true,attributeFilter:["class"]});
    }
    toast=function(kind,msg){
      var k=kind==="success"?"ok":kind==="error"?"err":kind;
      if(["ok","err","warn","info"].indexOf(k)<0){msg=kind+" "+(msg||"");k="info";}
      var text=cleanMessage(msg);
      /* Chưa đăng nhập: lỗi đăng nhập hiện inline trong form,
         mọi toast nền/thành công cũ đều bị chặn. */
      if(loginVisible())return null;
      /* Loại phải khớp nội dung: câu phủ định không hiện xanh. */
      if(k==="ok"&&/^(chưa|không|lỗi|thất bại|bị chặn|hết hạn|quá hạn)\b/i.test(text))k="err";
      if(k==="info"&&/^(chưa|không|lỗi|thất bại)\b/i.test(text))k="err";
      /* Chống lặp cùng loại+nội dung trong 8 giây, kể cả khi
         toast trước đã tự tắt hoặc bị đóng tay. */
      var key=k+"|"+text,now=Date.now();
      if(lastToast.key===key&&now-lastToast.at<8000)return null;
      lastToast={key:key,at:now};
      return rawToast(k,text);
    };
    window.toast=toast;
  }

  var loadingEl=null,loadingState=null;
  function ensureLoading(){
    if(loadingEl)return loadingEl;
    loadingEl=document.createElement("div");
    loadingEl.className="vt-loading";loadingEl.setAttribute("role","dialog");
    loadingEl.setAttribute("aria-modal","true");loadingEl.setAttribute("aria-labelledby","vtLoadingTitle");
    loadingEl.innerHTML='<div class="vt-loading-card">'
      +'<div class="vt-loading-ring"><svg viewBox="0 0 132 132" aria-hidden="true">'
      +'<circle class="vt-loading-track" cx="66" cy="66" r="56"></circle>'
      +'<circle class="vt-loading-progress" cx="66" cy="66" r="56"></circle></svg>'
      +'<div class="vt-loading-pct" id="vtLoadingPct">0%</div></div>'
      +'<h3 class="vt-loading-title" id="vtLoadingTitle">Đang xử lí</h3>'
      +'<p class="vt-loading-step" id="vtLoadingStep" role="status" aria-live="polite"></p>'
      +'<div class="vt-loading-bar" role="progressbar" aria-label="Tiến trình xử lí" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" id="vtLoadingBar"><div class="vt-loading-fill" id="vtLoadingFill"></div></div>'
      +'<div class="vt-loading-count" id="vtLoadingCount"></div>'
      +'<div class="vt-loading-actions" id="vtLoadingActions"></div></div>';
    document.body.appendChild(loadingEl);
    return loadingEl;
  }
  function paintLoading(){
    if(!loadingState)return;
    var el=ensureLoading(),s=loadingState;
    var total=Math.max(1,s.steps.length);
    var elapsedMs=Math.max(0,Date.now()-(s.startedAt||Date.now()));
    var elapsedSec=Math.floor(elapsedMs/1000);
    var pct=s.done?100:Math.max(0,Math.min(99,Math.round(s.completed/total*100)));
    if(s.percent!=null&&!s.done)pct=Math.max(0,Math.min(99,Math.round(s.percent)));
    else if(s.indeterminate&&!s.done){
      /* Tác vụ không trả tiến độ thật: % là phần thời gian chờ dự kiến
         đã trôi qua, trần 99; chỉ 100 khi kết quả thật hoàn tất. */
      var budget=Math.max(1000,s.timeoutMs||30000);
      pct=Math.max(1,Math.min(99,Math.floor(elapsedMs/budget*99)));
    }
    var circumference=2*Math.PI*56;
    var ring=el.querySelector(".vt-loading-progress");
    ring.style.strokeDasharray=String(circumference);
    ring.style.strokeDashoffset=String(circumference*(1-pct/100));
    el.classList.toggle("indeterminate",!!s.indeterminate&&!s.done&&!s.error);
    el.classList.toggle("error",!!s.error);
    el.querySelector("#vtLoadingPct").textContent=s.error?"!":pct+"%";
    el.querySelector("#vtLoadingTitle").textContent=s.title;
    el.querySelector("#vtLoadingStep").textContent=s.error?s.error:(s.steps[s.current]||s.step||"Đang xử lí…");
    el.querySelector("#vtLoadingFill").style.width=pct+"%";
    el.querySelector("#vtLoadingBar").setAttribute("aria-valuenow",String(pct));
    el.querySelector("#vtLoadingCount").textContent=s.done
      ?"Đã xong"
      :(s.indeterminate
        ?("Đã chờ "+elapsedSec+" giây")
        :("Bước "+Math.min(total,s.current+1)+"/"+total+" · đã chờ "+elapsedSec+" giây"));
  }
  function closeLoading(){
    if(loadingState&&loadingState.timer)clearTimeout(loadingState.timer);
    if(loadingState&&loadingState.ticker)clearInterval(loadingState.ticker);
    loadingState=null;
    if(loadingEl)loadingEl.classList.remove("on","error","indeterminate");
  }
  function showLoading(options){
    options=options||{};
    closeLoading();
    var steps=Array.isArray(options.steps)&&options.steps.length?options.steps.slice():[];
    loadingState={title:options.title||"Đang xử lí",steps:steps,current:0,completed:0,
      step:options.step||steps[0]||"Đang xử lí…",percent:null,done:false,error:"",
      indeterminate:!steps.length,timer:0,ticker:0,startedAt:Date.now(),
      retry:options.retry||null,timeoutMs:options.timeoutMs||30000};
    var el=ensureLoading();
    el.querySelector("#vtLoadingActions").innerHTML="";
    el.classList.add("on");paintLoading();
    loadingState.ticker=setInterval(function(){
      if(loadingState&&!loadingState.done&&!loadingState.error)paintLoading();
    },250);
    if(loadingState.timeoutMs>0){
      loadingState.timer=setTimeout(function(){
        failLoading("Chưa nhận được kết quả. Kiểm tra kết nối rồi thử lại.");
      },loadingState.timeoutMs);
    }
    return loadingHandle();
  }
  function failLoading(message){
    if(!loadingState)return;
    if(loadingState.timer)clearTimeout(loadingState.timer);
    if(loadingState.ticker)clearInterval(loadingState.ticker);
    loadingState.error=cleanMessage(message);
    loadingState.title="Chưa xử lí được";
    paintLoading();
    var actions=ensureLoading().querySelector("#vtLoadingActions");
    actions.innerHTML="";
    if(loadingState.retry){
      var retry=document.createElement("button");retry.type="button";retry.className="btn primary";retry.textContent="Thử lại";
      retry.addEventListener("click",function(){var fn=loadingState.retry;closeLoading();fn();});
      actions.appendChild(retry);
    }
    var close=document.createElement("button");close.type="button";close.className="btn gray";close.textContent="Đóng";
    close.addEventListener("click",closeLoading);actions.appendChild(close);
    close.focus();
  }
  function loadingHandle(){
    return {
      step:function(index,label){
        if(!loadingState)return;
        if(label&&loadingState.steps[index]!=null)loadingState.steps[index]=label;
        loadingState.current=Math.max(0,Math.min(loadingState.steps.length-1,index));
        loadingState.completed=Math.max(loadingState.completed,loadingState.current);
        loadingState.step=label||loadingState.steps[loadingState.current];
        loadingState.indeterminate=false;paintLoading();
      },
      completeStep:function(index){
        if(!loadingState)return;
        loadingState.completed=Math.max(loadingState.completed,index+1);
        loadingState.current=Math.min(loadingState.steps.length-1,index+1);
        paintLoading();
      },
      progress:function(percent,label){
        if(!loadingState)return;
        loadingState.percent=percent;loadingState.indeterminate=false;
        if(label)loadingState.step=label;
        paintLoading();
      },
      done:function(message){
        if(!loadingState)return;
        if(loadingState.timer)clearTimeout(loadingState.timer);
        if(loadingState.ticker)clearInterval(loadingState.ticker);
        loadingState.done=true;loadingState.completed=loadingState.steps.length;
        loadingState.step=message||"Đã xong";paintLoading();
        setTimeout(closeLoading,450);
      },
      error:failLoading,
      close:closeLoading
    };
  }
  function runLoading(options,task){
    options=options||{};
    if(!options.retry)options.retry=function(){return runLoading(options,task);};
    var handle=showLoading(options);
    var timedOut=false;
    var timeoutMs=(options&&options.timeoutMs)||30000;
    var timer=setTimeout(function(){timedOut=true;},timeoutMs);
    return Promise.resolve().then(function(){return task(handle);}).then(function(result){
      clearTimeout(timer);
      if(!timedOut)handle.done(options&&options.doneMessage);
      return result;
    },function(error){
      clearTimeout(timer);
      if(!timedOut)handle.error(error&&error.message?error.message:"Chưa xử lí được. Thử lại sau.");
      throw error;
    });
  }
  function messageModal(type,title,message,okLabel,onOk){
    openModal(title,"",'<p>'+esc(cleanMessage(message))+'</p>',okLabel||"",onOk||null);
    decorate(type);
  }
  window.vitotModal={
    success:function(title,message){messageModal("success",title||"Đã xong",message||"Đã thực hiện xong.");},
    error:function(title,message,retry){
      messageModal("error",title||"Chưa thực hiện được",message||"Đã báo Admin.",retry?"Thử lại":"",retry?function(){closeModal();retry();}:null);
    },
    info:function(title,message){messageModal("info",title||"Thông tin",message||"");},
    confirm:function(title,message,okLabel,onOk){messageModal("confirm",title,message,okLabel||"Xác nhận",onOk);},
    form:function(title,sub,body,okLabel,onOk){openModal(title,sub,body,okLabel,onOk);decorate("form");},
    detail:function(title,sub,body){openModal(title,sub,body,"",null);decorate("detail");},
    toast:function(kind,message){toast(kind,message);},
    loading:showLoading,
    run:runLoading,
    close:closeModal
  };
  var previousLoading=window.vitotLoading||{};
  window.vitotLoading={
    show:function(status){return showLoading({title:status||"Đang xử lí",step:status||"Đang xử lí…"});},
    task:function(title,steps){return showLoading({title:title||"Đang xử lí",steps:steps||[]});},
    run:runLoading,
    error:function(status){if(loadingState)failLoading(status);else window.vitotModal.error("Chưa thực hiện được",status);},
    done:function(status){if(loadingState)loadingHandle().done(status);},
    close:closeLoading,
    checkUpdate:previousLoading.checkUpdate
  };
})();
