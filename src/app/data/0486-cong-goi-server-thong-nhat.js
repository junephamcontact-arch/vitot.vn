"use strict";
/* ============================================================
   CỔNG GỌI SERVER THỐNG NHẤT (June chốt 01/01/2027)
   Mọi fetch same-origin /api đi qua một hàng đợi duy nhất:
   tối đa 4 lượt đồng thời/máy, ghi/auth ưu tiên trước đọc nền,
   GET trùng đang bay dùng chung, timeout rõ ràng, retry 1 lần
   chỉ GET/HEAD hoặc ghi có khóa chống trùng. Không thêm
   polling/đường truyền; SSE/EventSource giữ nguyên đường riêng.
   Backend đóng gói sau bản này: xem
   docs/dong-goi-phong-ban/CONG-GOI-SERVER-BACKEND-DONG-BANG-2027-01-01.md
   ============================================================ */
(function(){
  if(window.__vitotServerGateInstalled)return;
  window.__vitotServerGateInstalled=true;
  var nativeFetch=window.fetch.bind(window);
  var MAX=4, active=0, seq=0, queue=[], inFlightGet={};
  var stats={sent:0,queued:0,deduped:0,retried:0,timedOut:0,maxQueue:0};
  window.vitotServerGateStats=function(){
    return Object.assign({active:active,waiting:queue.length,max:MAX},stats);
  };
  function urlOf(input){
    try{return new URL(typeof input==="string"?input:input.url,location.href);}
    catch(e){return null;}
  }
  function methodOf(input,init){
    return String((init&&init.method)||(input&&input.method)||"GET").toUpperCase();
  }
  function headerOf(input,init,name){
    try{
      var h=new Headers((init&&init.headers)||(input&&input.headers)||{});
      return h.get(name)||"";
    }catch(e){return "";}
  }
  function priority(url,method){
    if(method!=="GET"&&method!=="HEAD")return 0;
    if(/\/api\/(auth|version)(\/|$|\?)/.test(url.pathname))return 0;
    if(/notifications|activity|realtime|delta|poll|heartbeat|online/.test(url.pathname))return 2;
    return 1;
  }
  function idempotentWrite(input,init,method){
    if(method==="GET"||method==="HEAD"||method==="PUT"||method==="DELETE")return true;
    if(headerOf(input,init,"idempotency-key"))return true;
    var body=init&&init.body;
    if(typeof body!=="string")return false;
    try{
      var j=JSON.parse(body);
      return !!(j&&(j.clientOpId||j.client_op_id||j.idempotencyKey||j.idempotency_key));
    }catch(e){return false;}
  }
  function timeoutMs(url,method){
    if(/read-scale|upload|import|export|scan/.test(url.pathname))return 60000;
    return method==="GET"||method==="HEAD"?25000:30000;
  }
  function pump(){
    queue.sort(function(a,b){return a.pri-b.pri||a.seq-b.seq;});
    while(active<MAX&&queue.length){
      var job=queue.shift(); active++;
      job.run().then(job.resolve,job.reject).then(function(){
        active--; pump();
      });
    }
    stats.maxQueue=Math.max(stats.maxQueue,queue.length);
  }
  function enqueue(pri,run){
    return new Promise(function(resolve,reject){
      queue.push({pri:pri,seq:++seq,run:run,resolve:resolve,reject:reject});
      stats.queued++; pump();
    });
  }
  function once(input,init,url,method){
    var ctl=(typeof AbortController!=="undefined")?new AbortController():null;
    var userSignal=(init&&init.signal)||(input&&input.signal)||null;
    var timedOut=false,timer=null,onAbort=null;
    if(ctl){
      timer=setTimeout(function(){timedOut=true;stats.timedOut++;ctl.abort();},
        timeoutMs(url,method));
      if(userSignal){
        if(userSignal.aborted)ctl.abort();
        else{
          onAbort=function(){ctl.abort();};
          userSignal.addEventListener("abort",onAbort,{once:true});
        }
      }
    }
    var nextInit=Object.assign({},init||{});
    if(ctl)nextInit.signal=ctl.signal;
    /* Header nội bộ đánh dấu lớp đã tự retry: gỡ trước khi gửi. */
    try{
      var h=new Headers(nextInit.headers||(input&&input.headers)||{});
      h.delete("x-vitot-gateway-retry");
      nextInit.headers=h;
    }catch(e){}
    stats.sent++;
    return nativeFetch(input,nextInit).catch(function(e){
      if(timedOut){
        var t=new Error("Máy chủ trả lời quá chậm, đã dừng chờ.");
        t.code="VT_GATE_TIMEOUT"; throw t;
      }
      throw e;
    }).then(function(r){
      if(timer)clearTimeout(timer);
      if(userSignal&&onAbort)userSignal.removeEventListener("abort",onAbort);
      return r;
    },function(e){
      if(timer)clearTimeout(timer);
      if(userSignal&&onAbort)userSignal.removeEventListener("abort",onAbort);
      throw e;
    });
  }
  function gated(input,init,url,method){
    var callerRetries=headerOf(input,init,"x-vitot-gateway-retry")==="0";
    var canRetry=!callerRetries&&idempotentWrite(input,init,method);
    return enqueue(priority(url,method),function(){
      return once(input,init,url,method).then(function(r){
        if(canRetry&&(r.status===502||r.status===503||r.status===504)){
          stats.retried++;
          return new Promise(function(res){setTimeout(res,500);})
            .then(function(){return once(input,init,url,method);});
        }
        return r;
      },function(e){
        var aborted=e&&e.name==="AbortError"&&e.code!=="VT_GATE_TIMEOUT";
        if(canRetry&&!aborted){
          stats.retried++;
          return new Promise(function(res){setTimeout(res,500);})
            .then(function(){return once(input,init,url,method);});
        }
        throw e;
      });
    });
  }
  window.fetch=function(input,init){
    var url=urlOf(input);
    if(!url||url.origin!==location.origin||url.pathname.indexOf("/api/")!==0)
      return nativeFetch(input,init);
    var method=methodOf(input,init);
    if(method==="GET"||method==="HEAD"){
      var key=method+" "+url.href;
      if(inFlightGet[key]){
        stats.deduped++;
        return inFlightGet[key].then(function(r){return r.clone();});
      }
      var job=gated(input,init,url,method);
      inFlightGet[key]=job;
      var clear=function(){if(inFlightGet[key]===job)delete inFlightGet[key];};
      job.then(clear,clear);
      return job.then(function(r){return r.clone();});
    }
    return gated(input,init,url,method);
  };
})();
