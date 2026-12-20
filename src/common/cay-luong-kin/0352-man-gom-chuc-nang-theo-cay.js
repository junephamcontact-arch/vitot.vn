"use strict";
(function(){
  var s=state.settings;
  if(s.wifiName===undefined) s.wifiName="VITOT-FOOD";
  if(s.wifiIp===undefined) s.wifiIp="113.160.10.25";
  if(s.wifiRequire===undefined) s.wifiRequire=true;
  if(s.companyLat===undefined) s.companyLat="21.028511";
  if(s.companyLng===undefined) s.companyLng="105.854167";
  ["wifiRequire","wifiName","wifiIp","otCapMonthHours","companyLat","companyLng"]
    .forEach(function(k){
      if(SET_BLOCKS["van-hanh"].keys.indexOf(k)<0)
        SET_BLOCKS["van-hanh"].keys.push(k);
    });
  if(!state.attGps) state.attGps={};
  if(!state.simNet) state.simNet={net:"company",gps:"company"};
  /* June chốt 14:33 18/12/2026 (A-C): Offline cần GPS trong
     bán kính + IP wifi công ty; IP modem đổi tự học khi 2
     nhân viên Offline đạt GPS từ IP mới trong ngày và báo
     Admin; wifi hỏng chấm GPS gắn cờ chờ HCNS/Admin xác
     nhận, chưa xác nhận chưa tính công. Chỉ demo cách ly. */
  if(!state.ipLearn) state.ipLearn={ip:"",day:"",people:[]};
  if(!state.attConfirm) state.attConfirm=[];
  if(state.settings.otCapMonthHours===undefined)
    state.settings.otCapMonthHours=40;
  function pendingConfirmOf(name,dept){
    return state.attConfirm.filter(function(x){
      return x.who===name&&x.dept===dept
        &&x.day===wsIso(WS_TODAY)
        &&(x.status==="Chờ xác nhận"
          ||x.status==="Từ chối"); });
  }

  function cfg(){
    var lat=parseFloat(state.settings.companyLat),
        lng=parseFloat(state.settings.companyLng);
    return {
      wifiName:String(state.settings.wifiName||"VITOT-FOOD"),
      wifiIp:String(state.settings.wifiIp||""),
      require:state.settings.wifiRequire!==false,
      lat:isNaN(lat)?21.028511:lat,
      lng:isNaN(lng)?105.854167:lng,
      radius:Number(state.settings.locRadiusM)||500
    };
  }
  function distM(lat1,lng1,lat2,lng2){
    var R=6371000, p=Math.PI/180;
    var dLa=(lat2-lat1)*p, dLn=(lng2-lng1)*p;
    var h=Math.sin(dLa/2)*Math.sin(dLa/2)
      +Math.cos(lat1*p)*Math.cos(lat2*p)
      *Math.sin(dLn/2)*Math.sin(dLn/2);
    return Math.round(2*R*Math.asin(Math.sqrt(h)));
  }
  function fmtDist(m){
    if(m<1000) return m+" m";
    return String(Math.round(m/100)/10).replace(".",",")+" km";
  }
  function offset(lat,lng,m,deg){
    var r=deg*Math.PI/180;
    return {
      lat:lat+(m*Math.cos(r))/111320,
      lng:lng+(m*Math.sin(r))
        /(111320*Math.cos(lat*Math.PI/180))
    };
  }
  function coordTxt(r){
    return r.lat.toFixed(6)+", "+r.lng.toFixed(6);
  }
  /* Bản ghi GPS của một người; người đã chấm vào từ snapshot
     được gieo tọa độ ổn định theo tên để giám sát thấy đủ
     tọa độ/khoảng cách/wifi ngay từ đầu. */
  function recOf(p,a,salt){
    var key=wsKey(p)+(salt?"|"+salt:"");
    var rec=state.attGps[key];
    if(!rec) rec=state.attGps[key]={};
    var c=cfg();
    function seed(time,extra){
      var seed=typeof seedFromText==="function"
        ?seedFromText(p.name+(salt||"")+extra):p.name.length;
      var m=a.mode==="Offline"?15+(seed%165)
        :900+(seed%5200);
      var pt=offset(c.lat,c.lng,m,seed%360);
      return {lat:pt.lat,lng:pt.lng,
        dist:distM(c.lat,c.lng,pt.lat,pt.lng),
        acc:8+(seed%25),time:time,mode:a.mode,
        wifi:a.mode==="Offline"?c.wifiName
          :(seed%2?"Wifi nhà":"4G/5G"),
        ip:a.mode==="Offline"?c.wifiIp
          :("14.177."+(seed%200)+"."+(10+seed%200)),
        wifiOk:a.mode==="Offline"};
    }
    if(a.in&&!rec.in) rec.in=seed(a.in,"in");
    if(a.out&&!rec.out) rec.out=seed(a.out,"out");
    return rec;
  }
  /* Cột Vị trí gọn: chỉ Vào/Ra cách công ty bao nhiêu.
     Mọi lỗi vị trí trả ở err để hiện cột Lỗi bên cạnh. */
  function locInfo(p,a,salt){
    var c=cfg(), rec=recOf(p,a,salt);
    if(a.mode==="Nghỉ"||a.mode==="Nghỉ phép")
      return {st:"Nghỉ",tone:"grey",lines:["—"],err:""};
    function blockedTxt(b){
      return "Chưa ghi được "+(b.afterIn?"ra ca":"chấm công")
        +" lúc "+b.time+" · "
        +(b.reason==="wifi"?"chưa dùng wifi công ty"
          :b.reason==="radius"
            ?"GPS ngoài bán kính công ty":"chưa có GPS");
    }
    if(!a.in){
      return {st:rec.blocked?"Chưa ghi được chấm công":"Chưa chấm vào",
        tone:rec.blocked?"red":"amber",
        lines:["Vào: —","Ra: —"],
        err:rec.blocked?blockedTxt(rec.blocked)
          +" · chưa ghi giờ vào ca":""};
    }
    var lines=[
      "Vào: cách "+(rec.in?fmtDist(rec.in.dist):"—"),
      "Ra: "+(a.out&&rec.out?"cách "+fmtDist(rec.out.dist):"—")];
    var errs=[];
    [["Vào",rec.in],["Ra",a.out?rec.out:null]]
      .forEach(function(x){
        var r=x[1]; if(!r||a.mode!=="Offline") return;
        if(r.broken) return;
        if(r.ipNew&&r.ip!==c.wifiIp)
          errs.push(x[0]+": IP wifi mới · chờ tự học");
        else if(!r.wifiOk)
          errs.push(x[0]+": sai wifi công ty");
        else if(r.dist>c.radius)
          errs.push(x[0]+": GPS lệch xa công ty");
      });
    if(rec.blocked&&rec.blocked.afterIn)
      errs.push(blockedTxt(rec.blocked));
    var st,tone;
    if(/Mất tín hiệu vị trí/.test(a.flag||"")){
      st="Mất tín hiệu GPS"; tone="amber";
      errs.push(a.flag);
    }else if(state.locAsk&&state.locAsk[p.name]
        &&a.mode==="Online"){
      st="Chờ xác nhận vị trí"; tone="amber";
      errs.push("Chờ xác nhận vị trí");
    }else if(a.mode==="Offline"
        &&pendingConfirmOf(p.name,p.dept).length){
      st="Chờ HCNS/Admin xác nhận"; tone="amber";
      errs.push("Wifi hỏng · chờ HCNS/Admin xác nhận"
        +" · chưa tính công");
    }else if(errs.length){ st=errs[0]; tone="red"; }
    else if(a.mode==="Offline"){ st="Đúng vị trí"; tone="green"; }
    else{ st="Vị trí đã xác nhận"; tone="green"; }
    return {st:st,tone:tone,lines:lines,err:errs.join(" · ")};
  }
  function locText(p,a,salt){
    return locInfo(p,a,salt).lines.join(" · ");
  }
  function locHTML(p,a,salt){
    return locInfo(p,a,salt).lines.map(function(l){
        return '<span class="loc-line">'+esc(l)+'</span>';
      }).join("");
  }

  /* Bảng Chấm công hôm nay (Chung) + chi tiết: cột Vị trí
     hiện GPS/tọa độ/khoảng cách/trạng thái đầy đủ. */
  var origWsAttOf=wsAttOf;
  wsAttOf=function(p){
    var a=origWsAttOf(p);
    a.loc=locText(p,a);
    a.gps=locInfo(p,a);
    if(a.gps.err){
      if(!a.err) a.err=a.gps.err;
      else if(a.gps.err.indexOf(a.err)===0) a.err=a.gps.err;
      else if(a.err.indexOf(a.gps.err)<0)
        a.err=a.err+" · "+a.gps.err;
    }
    var pend=pendingConfirmOf(p.name,p.dept);
    a.pendingConfirm=pend.length>0;
    if(a.pendingConfirm){
      a.minutesRaw=a.minutes; a.minutes=0;
      if(a.in){
        a.st=pend.some(function(x){
            return x.status==="Chờ xác nhận"; })
          ?"Chờ xác nhận":"Không tính công";
        a.tone="amber";
      }
    }
    return a;
  };

  /* Giám sát chấm công Sale: thêm cột Vị trí GPS. */
  CUSTOM.attendance=function(){
    var isToday=attViewDate==="2026-12-15";
    var data=isToday?state.attendanceToday:state.attendancePrev;
    var counts={all:0,"dang-lam":0,"chua-vao":0,
      "hoan-thanh":0,nghi:0};
    function mins(x){
      var q=x.split(":"); return Number(q[0])*60+Number(q[1]);
    }
    var rows=SALE9.map(function(n){
      var p=salePerson(n),
          a=data[n]||{mode:"",in:"",out:"",flag:""};
      var st=!isToday
        ?(a.mode==="Nghỉ phép"||a.mode==="Nghỉ"
            ?["Nghỉ","grey","nghi"]
          :a.in&&a.out?["Đã hoàn thành","blue","hoan-thanh"]
          :a.in?["Đang làm","green","dang-lam"]
          :["Chưa vào ca","amber","chua-vao"])
        :attStatus(n);
      counts.all++; counts[st[2]]++;
      var acts=[];
      if(isToday){
        acts.push(["Sửa hình thức của "+n,"form:att-mode",n,
          "tinted","edit","icon"]);
        if(a.mode==="Online"&&st[2]==="dang-lam"
            &&!state.locAsk[n])
          acts.push(["Hỏi vị trí","att-ask-loc",n,"gray","pin"]);
        if(state.locAsk[n])
          acts.push(["Chờ vị trí","detail",
            "Hỏi vị trí "+n+"|Người hỏi:"+state.locAsk[n].by
            +"|Lúc:"+state.locAsk[n].time
            +"|Trạng thái:Đang chờ Sale xác nhận",
            "gray","pin"]);
        if(a.in) acts.push(["Xóa lượt vào ca của "+n,
          "att-del-in",n,"danger-tinted","trash"]);
        if(a.out) acts.push(["Xóa lượt ra ca của "+n,
          "att-del-out",n,"danger-tinted","trash"]);
      }
      var pendSale=pendingConfirmOf(n,"sale").length>0;
      var hoursMin=a.in&&a.out&&!pendSale
        ?Math.max(0,mins(a.out)-mins(a.in)):0;
      var person={name:n,dept:"sale"};
      var locErr=locInfo(person,a,isToday?"":"prev").err;
      var note=a.flag||"";
      if(locErr&&note.indexOf(locErr)<0)
        note=(note&&locErr.indexOf(note)===0)?locErr
          :(note?note+" · "+locErr:locErr);
      return '<tr data-cat="'+st[2]+'" data-search="'
        +esc(n+" "+a.mode+" "+st[0])+'" data-hours="'
        +hoursMin+'">'
        +dtNameCell("Sale",n,"Mặc định "+p.mode
          +" · giờ làm "+p.workHours)
        +dtCell("Hình thức",a.mode?pill(a.mode,
            a.mode==="Online"?"blue"
            :a.mode==="Offline"?"green":"grey"):"—","dt-center")
        +dtCell("Vào ca",a.in?esc(a.in):"—",
          "dt-time"+(a.in?"":" muted"))
        +dtCell("Ra ca",a.out?esc(a.out):"—",
          "dt-time"+(a.out?"":" muted"))
        +dtCell("Tổng giờ",pendSale?"Chưa tính công"
            :a.in&&a.out?esc(attHours(a)):"—",
          "dt-num")
        +dtCell("Trạng thái",pill(st[0],st[1]),"dt-center")
        +dtCell("Vị trí",locHTML(person,a,
            isToday?"":"prev"),"dt-left dt-wrap loc-cell")
        +dtCell("Ghi chú",note?esc(note):"—",
          "dt-left dt-wrap")
        +dtActsCell(acts)+'</tr>';
    }).join("");
    var totalHours=SALE9.reduce(function(t,n){
      var a=data[n]||{};
      return t+(a.in&&a.out
          &&!pendingConfirmOf(n,"sale").length
        ?Math.max(0,mins(a.out)-mins(a.in)):0);
    },0);
    var h='<div class="filter-row" role="group" '
      +'aria-label="Lọc chấm công">'
      +[["all","Tất cả ("+counts.all+")"],
        ["dang-lam","Đang làm ("+counts["dang-lam"]+")"],
        ["chua-vao","Chưa vào ca ("+counts["chua-vao"]+")"],
        ["hoan-thanh","Đã hoàn thành ("
          +counts["hoan-thanh"]+")"],
        ["nghi","Nghỉ ("+counts.nghi+")"]]
        .map(function(f,i){
          return '<button type="button" class="fchip" '
            +'data-filter="'+f[0]+'" aria-pressed="'
            +(i===0)+'">'+f[1]+'</button>';
        }).join("")+'</div>';
    h+=dtPanel("users","teal",
      "Chấm công Sale · "+(isToday?"15/12/2026":"14/12/2026"),
      pill(counts["dang-lam"]+" đang làm","green")
      +'<div class="row-actions att-date-tools">'
      +'<button type="button" class="btn '
      +(isToday?"gray":"tinted")
      +' sm" data-act="att-date" data-arg="2026-12-14">'
      +'14/12</button>'
      +'<button type="button" class="btn '
      +(isToday?"tinted":"gray")
      +' sm" data-act="att-date" data-arg="2026-12-15">'
      +'Hôm nay</button></div>',
      listSearchHTML("Tìm Sale…")
      +dtPagedWrap(dtTable("Bảng giám sát chấm công Sale",
        [["Sale","dt-left"],["Hình thức","dt-center"],
         ["Vào ca"],["Ra ca"],["Tổng giờ"],
         ["Trạng thái","dt-center"],["Vị trí","dt-left"],
         ["Ghi chú","dt-left"],["Thao tác"]],
        rows,
        '<tr>'+dtTotalName("Sale",counts.all,
          "Cộng các dòng đang hiện")
        +dtCell("Hình thức","—","dt-center")
        +dtCell("Vào ca","—","dt-time muted")
        +dtCell("Ra ca","—","dt-time muted")
        +'<td class="dt-rev" data-label="Tổng giờ" '
        +'data-total="hours" data-total-format="hours">'
        +fmtDtTotal(totalHours,"hours")+'</td>'
        +dtCell("Trạng thái","—","dt-center")
        +dtCell("Vị trí","—","dt-left")
        +dtCell("Ghi chú","—","dt-left")
        +dtCell("Thao tác","","dt-actions")+'</tr>'),
        "Chưa có ai"));
    return h;
  };

  /* Màn Chấm công của tôi: mô phỏng mạng/GPS của máy này
     + thông báo ngắn cho nhân viên. */
  function simPanelHTML(){
    var me=wsMe(), a=wsAttOf(me), c=cfg(), sim=state.simNet;
    var notice, tone;
    if(a.mode==="Offline"&&c.require){
      if(sim.gps==="off"){
        notice="Chưa có vị trí GPS · bật vị trí rồi chấm";
        tone="red";
      }else if(sim.gps==="far"){
        notice="GPS ngoài bán kính "+c.radius
          +" m · chưa chấm công được";
        tone="red";
      }else if(sim.net==="broken"){
        notice="Wifi hỏng · chấm bằng GPS, gắn cờ chờ "
          +"HCNS/Admin xác nhận, chưa tính công";
        tone="amber";
      }else if(sim.net==="newip"){
        notice="IP wifi mới · GPS trong bán kính thì ghi "
          +"nhận, đủ 2 nhân viên trong ngày hệ thống tự "
          +"học IP và báo Admin";
        tone="amber";
      }else if(sim.net!=="company"){
        notice="Chưa dùng wifi công ty · chưa chấm công được";
        tone="red";
      }else{
        notice="GPS trong bán kính · wifi công ty · "
          +"chấm công được";
        tone="green";
      }
    }else if(sim.gps==="off"){
      notice="Chưa có vị trí GPS · bật vị trí rồi chấm";
      tone="red";
    }else{
      notice="Vị trí GPS sẵn sàng · chấm công ghi vị trí";
      tone="green";
    }
    function chips(act,opts,cur){
      return opts.map(function(o){
        return '<button type="button" class="fchip" '
          +'data-act="'+act+'" data-arg="'+o[0]
          +'" aria-pressed="'+(cur===o[0])+'">'
          +esc(o[1])+'</button>';
      }).join("");
    }
    return '<div class="panel ws-panel gps-sim">'
      +'<div class="panel-head"><span class="chip blue">'
      +ic("pin")+'</span><h3>Mạng &amp; vị trí máy này</h3>'
      +pill("Mô phỏng","grey")+pill(notice,tone)+'</div>'
      +'<div class="sim-row"><b>Mạng</b>'
      +chips("sim-net",
          [["company","Wifi công ty · "+c.wifiName],
           ["newip","Wifi công ty · IP modem mới"],
           ["broken","Wifi công ty hỏng"],
           ["other","Wifi khác"],["mobile","4G/5G"]],
          sim.net)
      +'</div><div class="sim-row"><b>GPS</b>'
      +chips("sim-gps",
          [["company","Tại công ty"],["far","Xa công ty"],
           ["off","Tắt GPS"]],
          sim.gps)
      +'</div></div>';
  }
  function confirmPanelHTML(){
    if(state.dept!=="hcns"&&state.dept!=="admin") return "";
    var list=state.attConfirm.filter(function(x){
      return x.status==="Chờ xác nhận"; });
    if(!list.length) return "";
    var rows=list.map(function(x){
      return '<tr>'+dtNameCell("Nhân viên",x.who,
          WS_DEPT_LBL[x.dept]||x.dept)
        +dtCell("Lượt",x.isIn?"Vào ca":"Ra ca","dt-center")
        +dtCell("Giờ",esc(x.time),"dt-center")
        +dtCell("GPS","Cách công ty "+fmtDist(x.dist),
          "dt-center")
        +dtCell("Trạng thái",
          pill("Chờ xác nhận · chưa tính công","amber"),
          "dt-center")
        +dtActsCell([["Xác nhận","att-confirm-ok",x.id,
            "primary","check"],
          ["Từ chối","att-confirm-no",x.id,
            "danger-tinted","x"]])+'</tr>';
    }).join("");
    return dtPanel("pin","orange",
      "Chấm công wifi hỏng chờ xác nhận",
      pill(list.length+" lượt","amber"),
      dtTable("Chấm công chờ xác nhận",
        [["Nhân viên","dt-left"],["Lượt","dt-center"],
         ["Giờ","dt-center"],["GPS","dt-center"],
         ["Trạng thái","dt-center"],["Thao tác"]],rows));
  }
  var origAttOwnPanel=attOwnPanel;
  attOwnPanel=function(){
    /* v61 June bỏ khối mô phỏng Mạng & vị trí máy này. */
    return origAttOwnPanel()+confirmPanelHTML();
  };

  /* Cài đặt Admin · Vận hành: cấu hình wifi/IP/tọa độ. */
  var origSettings=CUSTOM.settings;
  CUSTOM.settings=function(){
    var h=origSettings();
    if(state.dept!=="admin") return h;
    var rows=setSwitchRow("wifiRequire",
        "Cần wifi công ty khi Offline",
        "Nhân viên Offline sai mạng thì chưa ghi được chấm công, "
        +"không ghi giờ · Online ghi GPS")
      +setInputRow("wifiName","Tên wifi công ty",
        "Nhân viên Offline cần kết nối đúng wifi này",
        "text","")
      +setInputRow("wifiIp","IP công ty",
        "IP mạng công ty dùng đối chiếu khi chấm Offline · "
        +"modem đổi IP: đủ 2 nhân viên Offline đạt GPS từ "
        +"IP mới trong ngày, hệ thống tự học và báo Admin",
        "text","")
      +setInputRow("otCapMonthHours","Trần OT tháng (giờ)",
        "OT làm tổng tháng vượt trần này cần Giám đốc duyệt",
        "number","giờ")
      +setInputRow("companyLat","Tọa độ công ty · vĩ độ",
        "Điểm công ty để tính khoảng cách GPS","text","")
      +setInputRow("companyLng","Tọa độ công ty · kinh độ",
        "Điểm công ty để tính khoảng cách GPS","text","");
    var done=h.replace(
      /(Sale không thấy chi tiết lỗi vị trí[\s\S]*?<\/label><\/div><\/div>)/,
      "$1"+rows);
    return done===h?h+rows:done;
  };

  state.schedOpen=true;
  schedBannerHTML=function(){return "";};

  /* ----- Chặn chấm công thật theo wifi/GPS ----- */
  function simPoint(){
    var c=cfg(), sim=state.simNet;
    if(sim.gps==="off") return null;
    var pt=sim.gps==="far"
      ?offset(c.lat,c.lng,2400,45)
      :offset(c.lat,c.lng,24,30);
    return {lat:pt.lat,lng:pt.lng,
      dist:distM(c.lat,c.lng,pt.lat,pt.lng),
      acc:sim.gps==="far"?35:12};
  }
  function simNetInfo(){
    var c=cfg(), sim=state.simNet;
    if(sim.net==="company")
      return {wifi:c.wifiName,ip:c.wifiIp,wifiOk:true};
    if(sim.net==="newip")
      return {wifi:c.wifiName,ip:"113.160.99.77",
        wifiOk:false,newIp:true};
    if(sim.net==="broken")
      return {wifi:"Wifi hỏng · 4G/5G",ip:"171.224.55.20",
        wifiOk:false,broken:true};
    if(sim.net==="other")
      return {wifi:"Wifi khác",ip:"14.177.88.10",wifiOk:false};
    return {wifi:"4G/5G",ip:"171.224.55.20",wifiOk:false};
  }
  function blockAtt(me,a,reason,isIn){
    var nowMs=Date.now(), bkey=me.name+"|"+reason+"|"+isIn;
    if(state._attBlockKey===bkey
        &&nowMs-(state._attBlockAt||0)<600) return;
    state._attBlockKey=bkey; state._attBlockAt=nowMs;
    var rec=recOf(me,a);
    rec.blocked={reason:reason,time:nowTime(),
      afterIn:!isIn,mode:a.mode};
    var why=reason==="wifi"
      ?"chưa dùng wifi công ty"
      :reason==="radius"
        ?"GPS ngoài bán kính công ty":"chưa có GPS";
    var flag="Chưa ghi được chấm công lúc "+rec.blocked.time
      +" · "+why;
    if(me.dept==="sale") attOf(me.name).flag=flag;
    else me.flag=flag;
    pushActivity(me.name,
      "Chấm công chưa ghi được · "+a.mode,
      (isIn?"Vào ca":"Ra ca")+" · "+why
      +" · không ghi giờ");
    ["admin","hcns"].forEach(function(dk){
      if(dk===state.dept) return;
      pushNotif(dk,"he-thong",
        me.name+" chấm công chưa ghi được",
        a.mode+" · "+why+" · không ghi giờ");
    });
    toast("err",reason==="wifi"
      ?"Chưa dùng wifi công ty · kết nối wifi công ty rồi chấm lại"
      :reason==="radius"
        ?"GPS ngoài bán kính công ty · vào trong bán kính "
          +"rồi chấm lại"
        :"Chưa có vị trí GPS · bật vị trí rồi chấm lại");
    renderPreservingScroll();
  }
  function gateAtt(kind,el){
    var isIn=kind==="check-in"||kind==="common-att-in";
    var me=wsMe(), a=wsAttOf(me), c=cfg();
    if(isIn&&a.in&&!a.out){
      toast("err",me.name+" đã vào ca lúc "+a.in
        +", không ghi nhận lại"); return;
    }
    if(!isIn&&!a.in){
      toast("err","Chưa vào ca nên chưa ra ca được, kiểm tra lại");
      return;
    }
    if(!isIn&&a.out){
      toast("err",me.name+" đã ra ca lúc "+a.out); return;
    }
    var pt=simPoint();
    if(!pt){ blockAtt(me,a,"gps",isIn); return; }
    var net=simNetInfo();
    if(a.mode==="Offline"&&c.require){
      if(pt.dist>c.radius){
        blockAtt(me,a,"radius",isIn); return;
      }
      if(!net.wifiOk&&!net.newIp&&!net.broken){
        blockAtt(me,a,"wifi",isIn); return;
      }
    }
    attBusy(el,a.mode==="Offline"
        ?"Đang kiểm tra wifi & vị trí…":"Đang ghi vị trí…",
      function(){
        var rec=recOf(me,a), time=nowTime();
        var entry={lat:pt.lat,lng:pt.lng,dist:pt.dist,
          acc:pt.acc,time:time,mode:a.mode,
          wifi:net.wifi,ip:net.ip,wifiOk:net.wifiOk,
          ipNew:!!net.newIp,broken:!!net.broken};
        var attNote="";
        if(a.mode==="Offline"&&net.broken){
          var cid="AC-"+Date.now()+"-"+(isIn?"in":"out");
          state.attConfirm.unshift({id:cid,who:me.name,
            dept:me.dept,day:wsIso(WS_TODAY),isIn:isIn,
            time:time,dist:pt.dist,ip:net.ip,
            status:"Chờ xác nhận",by:""});
          rec.pendingConfirm=true;
          attNote=" · wifi hỏng, chờ HCNS/Admin xác nhận, "
            +"chưa tính công";
          ["hcns","admin"].forEach(function(dk){
            if(dk!==state.dept) pushNotif(dk,"he-thong",
              me.name+" chấm công wifi hỏng chờ xác nhận",
              (isIn?"Vào ca ":"Ra ca ")+time
              +" · GPS cách công ty "+fmtDist(pt.dist)
              +" · chưa tính công");
          });
          pushActivity(me.name,
            "Chấm công wifi hỏng chờ xác nhận",
            (isIn?"Vào ca ":"Ra ca ")+time
            +" · chưa tính công");
        }
        if(a.mode==="Offline"&&net.newIp){
          var todayIso=wsIso(WS_TODAY);
          if(state.ipLearn.ip!==net.ip
              ||state.ipLearn.day!==todayIso)
            state.ipLearn={ip:net.ip,day:todayIso,people:[]};
          if(state.ipLearn.people.indexOf(me.name)<0)
            state.ipLearn.people.push(me.name);
          if(state.ipLearn.people.length>=2
              &&state.settings.wifiIp!==net.ip){
            var oldIp=state.settings.wifiIp;
            state.settings.wifiIp=net.ip;
            attNote=" · IP wifi mới đã tự học: "+net.ip;
            pushNotif("admin","he-thong",
              "IP wifi công ty đã tự học "+net.ip,
              state.ipLearn.people.join(", ")
              +" đạt GPS trong bán kính từ IP mới hôm nay"
              +" · IP cũ "+oldIp);
            pushActivity("Hệ thống",
              "Tự học IP wifi công ty "+net.ip,
              state.ipLearn.people.join(", ")
              +" · IP cũ "+oldIp);
          }else if(state.settings.wifiIp!==net.ip){
            attNote=" · IP wifi mới, chờ đủ 2 nhân viên "
              +"đạt GPS trong ngày để tự học";
            pushActivity(me.name,
              "Chấm công từ IP wifi mới "+net.ip,
              "GPS trong bán kính · đã ghi nhận "
              +state.ipLearn.people.length+"/2 nhân viên");
          }
        }
        if(isIn) rec.in=entry; else rec.out=entry;
        delete rec.blocked;
        var detail=a.mode+" · "
          +(a.mode==="Offline"
            ?"wifi công ty":"GPS")
          +" · cách công ty "+fmtDist(pt.dist);
        if(me.dept==="sale"){
          var sa=attOf(me.name);
          if(isIn){
            sa.in=time; sa.out="";
            sa.mode=CAL_MODES[calMode(2026,11,15)][0];
            state.attendanceIn=true; state.checkedOut=false;
          }else{
            sa.out=time; state.checkedOut=true;
          }
          if(/^Chưa ghi được chấm công/.test(sa.flag||""))
            sa.flag="";
          if(attNote&&net.broken)
            sa.flag="Wifi hỏng · chờ HCNS/Admin xác nhận"
              +" · chưa tính công";
          pushActivity(me.name,isIn?"Vào ca":"Ra ca",
            detail+" · "+time);
          toast(attNote&&net.broken?"err":"ok",
            me.name+(isIn?" đã vào ca lúc "
            :" đã ra ca lúc")+time
            +(isIn?" · "+sa.mode
              :" · tổng "+attHours(sa))+attNote);
        }else{
          var dk=commonAttDept(), key=dk+"|"+me.name;
          if(isIn) state.commonAttIn[key]=time;
          else state.commonAttOut[key]=time;
          if(/^Chưa ghi được chấm công/.test(me.flag||""))
            me.flag="";
          if(attNote&&net.broken)
            me.flag="Wifi hỏng · chờ HCNS/Admin xác nhận"
              +" · chưa tính công";
          pushActivity(me.name,isIn?"Vào ca":"Ra ca",
            DEPTS[dk].name+" · "+detail+" · "+time);
          toast(attNote&&net.broken?"err":"ok",
            me.name+(isIn?" đã vào ca lúc "
            :" đã ra ca lúc")+time+attNote);
        }
        renderPreservingScroll();
      });
  }

  var origHandleAct=handleAct;
  handleAct=function(kind,arg,label,el){
    if(kind==="sim-net"||kind==="sim-gps"){
      if(kind==="sim-net") state.simNet.net=arg;
      else state.simNet.gps=arg;
      renderPreservingScroll(); return;
    }
    if(kind==="check-in"||kind==="check-out"
        ||kind==="common-att-in"||kind==="common-att-out"){
      gateAtt(kind,el); return;
    }
    if(kind==="att-confirm-ok"||kind==="att-confirm-no"){
      if(state.dept!=="hcns"&&state.dept!=="admin"){
        toast("err","Chỉ HCNS/Admin xác nhận chấm công "
          +"wifi hỏng"); return;
      }
      var rec2=state.attConfirm.filter(function(x){
        return x.id===arg; })[0];
      if(!rec2||rec2.status!=="Chờ xác nhận") return;
      var ok2=kind==="att-confirm-ok";
      rec2.status=ok2?"Đã xác nhận":"Từ chối";
      rec2.by=DEPTS[state.dept].user
        +" ("+DEPTS[state.dept].name+")";
      var person2=wsPeople().filter(function(x){
        return x.name===rec2.who&&x.dept===rec2.dept; })[0]
        ||{name:rec2.who,dept:rec2.dept};
      var gpsRec=state.attGps[wsKey(person2)];
      if(gpsRec&&!pendingConfirmOf(rec2.who,rec2.dept)
          .some(function(x){
            return x.status==="Chờ xác nhận"; }))
        delete gpsRec.pendingConfirm;
      var flag2=ok2?""
        :"Chấm công wifi hỏng bị từ chối · không tính công";
      if(rec2.dept==="sale") attOf(rec2.who).flag=flag2;
      else if(person2.flag!==undefined) person2.flag=flag2;
      if(DEPTS[rec2.dept]
          &&DEPTS[rec2.dept].user===rec2.who)
        pushNotif(rec2.dept,"he-thong",
          rec2.by+(ok2?" đã xác nhận":" đã từ chối")
          +" chấm công wifi hỏng của bạn",
          (rec2.isIn?"Vào ca ":"Ra ca ")+rec2.time
          +(ok2?" · công được tính":" · không tính công"));
      pushActivity(rec2.by,
        (ok2?"Xác nhận":"Từ chối")
        +" chấm công wifi hỏng của "+rec2.who,
        (rec2.isIn?"Vào ca ":"Ra ca ")+rec2.time
        +(ok2?" · công được tính":" · không tính công"));
      toast(ok2?"ok":"err",
        (ok2?"Đã xác nhận · công của ":"Đã từ chối · ")
        +rec2.who+(ok2?" được tính":" không tính công"));
      renderPreservingScroll(); return;
    }
    if(kind==="loc-confirm"){
      var me=wsMe(), a=wsAttOf(me), pt=simPoint();
      if(!pt){
        toast("err","Chưa có vị trí GPS · bật vị trí rồi xác nhận lại");
        return;
      }
      var ask=state.locAsk[MY_SALE];
      delete state.locAsk[MY_SALE];
      var rec=recOf(me,a), net=simNetInfo();
      rec.last={lat:pt.lat,lng:pt.lng,dist:pt.dist,
        acc:pt.acc,time:nowTime(),mode:a.mode,
        wifi:net.wifi,ip:net.ip,wifiOk:net.wifiOk};
      if(me.dept==="sale"
          &&/Mất tín hiệu vị trí/.test(attOf(me.name).flag||""))
        attOf(me.name).flag="";
      pushNotif("admin","he-thong",
        me.name+" đã xác nhận vị trí",
        "Yêu cầu của "+(ask?ask.by:"Admin")
        +" lúc "+(ask?ask.time:"")
        +" · GPS "+coordTxt(pt)
        +" · cách công ty "+fmtDist(pt.dist));
      pushActivity(me.name,"Xác nhận vị trí",
        "Theo yêu cầu của "+(ask?ask.by:"Admin")
        +" · cách công ty "+fmtDist(pt.dist));
      toast("ok",me.name+" đã xác nhận vị trí");
      renderPreservingScroll(); return;
    }
    return origHandleAct(kind,arg,label,el);
  };

  Object.keys(RULES).forEach(function(dk){
    var r=RULES[dk];
    if(!r.rules.some(function(x){
        return x.indexOf("wifi công ty mới chấm")>=0; }))
      r.rules.push("Chấm công: cột Vị trí ở giám sát lấy GPS "
        +"nhân viên (tọa độ, khoảng cách tới công ty, trạng "
        +"thái). Nhân viên Offline cần có GPS trong bán "
        +"kính công ty và dùng IP wifi công ty mới chấm "
        +"Vào/Ra ca được, sai mạng hoặc GPS ngoài bán kính "
        +"chưa ghi được giờ; Online ghi GPS khi chấm. "
        +"Modem đổi IP: đủ 2 nhân viên Offline đạt GPS từ IP "
        +"mới trong ngày, hệ thống tự học IP mới và báo "
        +"Admin. Wifi hỏng: chấm bằng GPS trong bán kính, "
        +"gắn cờ chờ HCNS/Admin xác nhận, chưa xác nhận "
        +"chưa tính công. Admin cấu hình wifi/IP/tọa độ "
        +"công ty trong Cài đặt, nhân viên chỉ nhận thông "
        +"báo ngắn.");
    if(!r.rules.some(function(x){
        return x.indexOf("Admin bật/tắt đăng kí lịch")>=0; }))
      r.rules.push("Đăng kí lịch: Admin bật/tắt trực tiếp. "
        +"Mở thì nhân viên đăng kí được ngay; khóa thì thao tác "
        +"đăng kí báo: Đăng kí lịch đang khóa, liên hệ quản lí.");
  });
})();


/* ============================================================
   ĐƠN TỪ Ở CHUNG (June chốt 14:17–14:18 18/12/2026)
   Tách hẳn Đề xuất (ý tưởng cải tiến): Đơn từ gồm nghỉ phép,
   nghỉ đột xuất, đổi ca, OT, đi muộn / về sớm. Nhân viên gửi,
   quản lí bộ phận / HCNS / Admin / Giám đốc duyệt hoặc từ
   chối kèm lý do; không ai duyệt đơn của chính mình. Duyệt
   xong tự cập nhật Lịch làm việc, Chấm công và công lương kỳ
   đang mở; trạng thái, vết duyệt và thông báo ghi đủ tên tài
   khoản. OT và nghỉ phép dùng chung một bản ghi với Lịch sử
   OT ở Chấm công và màn Nghỉ phép HCNS: duyệt một nơi, nơi
   kia cập nhật theo, không trùng dữ liệu.
   Đăng kí lịch nghỉ ngày thứ 2 trong tuần viết đơn:
   chặn lưu, mở form đơn ngay tại chỗ; gửi đơn kèm mới lưu
   được ngày nghỉ, đơn bị từ chối/hủy thì lịch trả về như cũ.
   Chỉ demo, dữ liệu test cách ly trong phiên.
   ============================================================ */
state.donTu=[
  {id:"DT-01",type:"phep",who:"Giang Ngọc Bích",dept:"sale",
   from:"2026-12-24",to:"2026-12-24",fromTime:"",toTime:"",
   detail:"",reason:"Khám sức khỏe",status:"Chờ duyệt",
   created:"15/12/2026 08:12",decidedBy:"",rejectReason:"",
   linkKind:"leave",linkId:"np2",applied:[],
   history:[{t:"15/12/2026 08:12",by:"Giang Ngọc Bích",
     act:"Gửi đơn",note:"Nghỉ phép 24/12/2026"}]},
  {id:"DT-02",type:"phep",who:"Hà Thị Kim",dept:"sale",
   from:"2026-12-22",to:"2026-12-23",fromTime:"",toTime:"",
   detail:"",reason:"Việc gia đình",status:"Chờ duyệt",
   created:"15/12/2026 08:20",decidedBy:"",rejectReason:"",
   linkKind:"leave",linkId:"np1",applied:[],
   history:[{t:"15/12/2026 08:20",by:"Hà Thị Kim",
     act:"Gửi đơn",note:"Nghỉ phép 22/12–23/12/2026"}]},
  {id:"DT-03",type:"phep",who:"Đỗ Văn Chiến",dept:"ship",
   from:"2026-12-28",to:"2026-12-29",fromTime:"",toTime:"",
   detail:"",reason:"Về quê",status:"Chờ duyệt",
   created:"15/12/2026 09:02",decidedBy:"",rejectReason:"",
   linkKind:"leave",linkId:"np3",applied:[],
   history:[{t:"15/12/2026 09:02",by:"Đỗ Văn Chiến",
     act:"Gửi đơn",note:"Nghỉ phép 28/12–29/12/2026"}]},
  {id:"DT-04",type:"ot",who:"Hoàng Thị Quỳnh",dept:"sale",
   from:"2026-12-16",to:"2026-12-16",fromTime:"19:00",
   toTime:"21:00",detail:"Online",
   reason:"Trực tư vấn buổi tối",status:"Chờ duyệt",
   created:"15/12/2026 09:15",decidedBy:"",rejectReason:"",
   linkKind:"ot",linkId:"OT-1612-01",applied:[],
   history:[{t:"15/12/2026 09:15",by:"Hoàng Thị Quỳnh",
     act:"Gửi đơn",note:"OT 16/12/2026 19:00–21:00"}]},
  {id:"DT-05",type:"ot",who:"Vũ Thùy Linh",dept:"sale",
   from:"2026-12-15",to:"2026-12-15",fromTime:"17:30",
   toTime:"19:30",detail:"Offline",
   reason:"Chốt đơn khách hẹn tối",status:"Chờ duyệt",
   created:"15/12/2026 10:05",decidedBy:"",rejectReason:"",
   linkKind:"ot",linkId:"OT-1512-01",applied:[],
   history:[{t:"15/12/2026 10:05",by:"Vũ Thùy Linh",
     act:"Gửi đơn",note:"OT 15/12/2026 17:30–19:30"}]},
  {id:"DT-06",type:"doica",who:"Bùi Thúy Hằng",dept:"kho",
   from:"2026-12-18",to:"2026-12-18",fromTime:"08:30",
   toTime:"12:00",detail:"Chỉ ca sáng (S)",
   reason:"Việc gia đình buổi chiều",status:"Chờ duyệt",
   created:"15/12/2026 10:40",decidedBy:"",rejectReason:"",
   linkKind:"",linkId:"",applied:[],
   history:[{t:"15/12/2026 10:40",by:"Bùi Thúy Hằng",
     act:"Gửi đơn",note:"Đổi ca 18/12/2026 sang Chỉ ca sáng"}]},
  {id:"DT-07",type:"muon",who:"Lê Tuấn Sơn",dept:"ship",
   from:"2026-12-16",to:"2026-12-16",fromTime:"08:30",
   toTime:"",detail:"Đến lúc 08:30",
   reason:"Đưa con đi khám buổi sáng",status:"Chờ duyệt",
   created:"15/12/2026 11:10",decidedBy:"",rejectReason:"",
   linkKind:"",linkId:"",applied:[],
   history:[{t:"15/12/2026 11:10",by:"Lê Tuấn Sơn",
     act:"Gửi đơn",note:"Đi muộn 16/12/2026, đến 08:30"}]},
  {id:"DT-08",type:"phep",who:"Hà Thị Kim",dept:"sale",
   from:"2026-12-15",to:"2026-12-15",fromTime:"",toTime:"",
   detail:"",reason:"Nghỉ phép hôm nay",status:"Đã duyệt",
   created:"14/12/2026 16:30",decidedBy:"Bùi Linh (HCNS)",
   rejectReason:"",linkKind:"leave",linkId:"np4",
   applied:["Lịch làm việc 15/12/2026: P Nghỉ phép",
     "Chấm công 15/12/2026: Nghỉ phép",
     "Lương kỳ 12/2026: 1 ngày phép có lương"],
   history:[{t:"14/12/2026 16:30",by:"Hà Thị Kim",
      act:"Gửi đơn",note:"Nghỉ phép 15/12/2026"},
     {t:"14/12/2026 17:05",by:"Bùi Linh (HCNS)",
      act:"Đã duyệt",
      note:"Lịch, chấm công, công lương đã cập nhật"}]},
  {id:"DT-09",type:"phep",who:"Nguyễn Xuân Hoàng",
   dept:"ship",from:"2026-12-20",to:"2026-12-21",
   fromTime:"",toTime:"",detail:"",reason:"Việc gia đình",
   status:"Từ chối",created:"14/12/2026 15:00",
   decidedBy:"Bùi Linh (HCNS)",
   rejectReason:"Cuối tuần thiếu ship, xin dời sang tuần sau",
   linkKind:"leave",linkId:"np6",applied:[],
   history:[{t:"14/12/2026 15:00",by:"Nguyễn Xuân Hoàng",
      act:"Gửi đơn",note:"Nghỉ phép 20/12–21/12/2026"},
     {t:"14/12/2026 16:00",by:"Bùi Linh (HCNS)",
      act:"Từ chối",
      note:"Cuối tuần thiếu ship, xin dời sang tuần sau"}]},
  {id:"DT-10",type:"phep",who:"Đoàn Thị Lành",dept:"kho",
   from:"2026-12-28",to:"2026-12-30",fromTime:"",toTime:"",
   detail:"",reason:"Việc gia đình",status:"Chờ duyệt",
   created:"15/12/2026 11:20",decidedBy:"",rejectReason:"",
   linkKind:"leave",linkId:"np7",applied:[],
   history:[{t:"15/12/2026 11:20",by:"Đoàn Thị Lành",
     act:"Gửi đơn",
     note:"Nghỉ phép 28/12–30/12/2026 · 3 ngày liên tục, "
       +"chờ Giám đốc duyệt"}]}
];
state.donTuSeq=11;
state.donTuPay=[
  {who:"Hà Thị Kim",dept:"sale",kind:"Ngày phép có lương",
   qty:"1 ngày",don:"DT-08",period:"12/2026",
   by:"Bùi Linh (HCNS)"}
];
var DT_TYPES={
  phep:{label:"Nghỉ phép",icon:"flag",tone:"green"},
  dotxuat:{label:"Nghỉ đột xuất",icon:"alert",tone:"amber"},
  doica:{label:"Đổi ca",icon:"cal",tone:"blue"},
  ot:{label:"OT",icon:"clock",tone:"orange"},
  muon:{label:"Đi muộn",icon:"clock",tone:"red"},
  som:{label:"Về sớm",icon:"clock",tone:"purple"}
};
function dtParseIso(iso){
  var x=String(iso||"").split("-").map(Number);
  return new Date(x[0],x[1]-1,x[2]);
}
function dtFmtIso(iso){
  return String(iso||"").split("-").reverse().join("/");
}
function dtDays(d){
  return Math.round((dtParseIso(d.to)-dtParseIso(d.from))
    /86400000)+1;
}
function dtWhenTxt(d){
  var s=d.from===d.to?dtFmtIso(d.from)
    :dtFmtIso(d.from)+" – "+dtFmtIso(d.to);
  if(d.type==="ot") s+=" · "+d.fromTime+"–"+d.toTime
    +(d.detail?" · "+d.detail:"");
  else if(d.type==="doica") s+=" · "+d.detail
    +(d.fromTime?" · "+d.fromTime+"–"+d.toTime:"");
  else if(d.type==="muon") s+=" · đến "+d.fromTime;
  else if(d.type==="som") s+=" · về "+d.fromTime;
  else if(d.from!==d.to) s+=" · "+dtDays(d)+" ngày";
  return s;
}
function dtActor(){
  var d=DEPTS[state.dept];
  return {name:d.user,
    label:d.user===d.role?d.user:d.user+" ("+d.role+")"};
}
/* June chốt 14:27 18/12/2026: nhân viên thường mọi bộ phận
   gửi đơn cần đợi cấp quản lí duyệt; nhân viên chỉ thấy,
   gửi và hủy đơn của mình, không thấy hàng chờ duyệt, không
   thấy nút Duyệt/Từ chối, không thấy đơn người khác. Quản lí
   chỉ duyệt đội mình; HCNS/Admin/Giám đốc duyệt toàn bộ;
   không ai tự duyệt đơn của mình; duyệt và từ chối đều kèm
   lý do. Tài khoản Sale trong demo là nhân viên thường. */
function dtIsManager(){
  var me=DEPTS[state.dept].user;
  return wsIsManager()
    ||(state.settings&&state.settings.permLevels
      &&state.settings.permLevels[me]==="Quản lí bộ phận");
}
function dtDeptMgrAccount(dept){
  var d=DEPTS[dept]; if(!d) return false;
  return /Quản lí/.test(d.role||"")
    ||!!(state.settings&&state.settings.permLevels
      &&state.settings.permLevels[d.user]
        ==="Quản lí bộ phận");
}
function dtIsApprover(){
  return isAdminLike()||state.dept==="hcns"||dtIsManager();
}
/* June chốt 14:33 18/12/2026 (E): quản lí duyệt đơn
   thường đội mình, HCNS xem toàn bộ và duyệt đơn thường,
   Giám đốc duyệt nghỉ từ 3 ngày liên tục hoặc OT làm
   tổng tháng vượt trần (mặc định 40 giờ, Admin chỉnh
   trong Cài đặt). Admin duyệt đơn thường, không duyệt
   thay phần của Giám đốc. */
function dtOtCapMinutes(){
  var h=Number(state.settings
    &&state.settings.otCapMonthHours);
  return (h>0?h:40)*60;
}
function dtOtApprovedMinutes(who,month,excludeOtId){
  return (state.otList||[]).filter(function(o){
    return o.who===who&&o.status==="Đã duyệt"
      &&String(o.day).indexOf(month)===0
      &&o.id!==excludeOtId;
  }).reduce(function(t,o){
    function m(x){ var a=String(x).split(":");
      return Number(a[0])*60+Number(a[1]||0); }
    return t+Math.max(0,m(o.to)-m(o.from));
  },0);
}
function dtEscalated(d){
  if(!d) return false;
  if(d.type==="phep"||d.type==="dotxuat")
    return dtDays(d)>=3;
  if(d.type==="ot"){
    function m(x){ var a=String(x||"").split(":");
      return Number(a[0])*60+Number(a[1]||0); }
    var mins=Math.max(0,m(d.toTime)-m(d.fromTime));
    return dtOtApprovedMinutes(d.who,
        String(d.from).slice(0,7),
        d.linkKind==="ot"?d.linkId:"")+mins
      >dtOtCapMinutes();
  }
  return false;
}
function otEscalated(o){
  if(!o) return false;
  function m(x){ var a=String(x||"").split(":");
    return Number(a[0])*60+Number(a[1]||0); }
  var mins=Math.max(0,m(o.to)-m(o.from));
  return dtOtApprovedMinutes(o.who,
      String(o.day).slice(0,7),o.id)+mins
    >dtOtCapMinutes();
}
function dtCanApprove(d){
  if(!d||d.status!=="Chờ duyệt") return false;
  if(d.who===DEPTS[state.dept].user) return false;
  if(dtEscalated(d)) return state.dept==="giamdoc";
  if(state.dept==="giamdoc") return false;
  if(isAdminLike()||state.dept==="admin"||state.dept==="hcns")
    return true;
  return dtIsManager()&&d.dept===state.dept;
}
function dtVisible(){
  var me=DEPTS[state.dept].user;
  if(isAdminLike()||state.dept==="hcns") return state.donTu;
  if(dtIsManager()) return state.donTu.filter(function(d){
    return d.dept===state.dept||d.who===me; });
  return state.donTu.filter(function(d){
    return d.who===me; });
}
function dtQueue(){
  return state.donTu.filter(dtCanApprove);
}
function dtBadge(){
  if(dtIsApprover()) return dtQueue().length;
  var me=DEPTS[state.dept].user;
  return state.donTu.filter(function(d){
    return d.who===me&&d.status==="Chờ duyệt"; }).length;
}
function dtStatusPill(d){
  if(d.status==="Chờ duyệt"&&dtEscalated(d))
    return pill("Chờ Giám đốc duyệt","amber");
  return pill(d.status,(d.status==="Đã duyệt"
      ||d.status==="Đã ghi nhận")?"green"
    :d.status==="Chờ duyệt"?"amber"
    :d.status==="Đã hủy"?"grey":"red");
}
function dtCat(d){
  return d.status==="Chờ duyệt"?"cho-duyet"
    :(d.status==="Đã duyệt"||d.status==="Đã ghi nhận")
      ?"da-duyet":"tu-choi";
}
function dtPerson(d){
  return wsPeople().filter(function(p){
    return p.name===d.who&&p.dept===d.dept; })[0]
    ||{name:d.who,dept:d.dept,role:"",mode:"Offline",
      in:"",flag:""};
}
function dtHist(d,act,note,by){
  d.history.push({t:nowTime()+" hôm nay",
    by:by||dtActor().label,act:act,note:note||""});
}
function dtDetailArg(d){
  function clean(s){
    return String(s==null?"":s).split("|").join("/");
  }
  var rows=["Đơn "+d.id+" · "+DT_TYPES[d.type].label,
    "Nhân viên:"+clean(d.who)+" · "
      +clean(WS_DEPT_LBL[d.dept]||d.dept),
    "Thời gian:"+clean(dtWhenTxt(d)),
    "Lý do:"+clean(d.reason),
    "Trạng thái:"+clean(d.status),
    "Gửi lúc:"+clean(d.created),
    (d.status==="Đã ghi nhận"?"Ghi nhận:":"Người duyệt:")
      +clean(d.decidedBy||"Chưa duyệt")];
  if(d.approveReason)
    rows.push("Lý do duyệt:"+clean(d.approveReason));
  if(d.rejectReason)
    rows.push("Lý do từ chối:"+clean(d.rejectReason));
  if(d.applied&&d.applied.length)
    rows.push("Đã cập nhật:"+clean(d.applied.join("; ")));
  d.history.forEach(function(h,i){
    rows.push("Vết "+(i+1)+":"+clean(h.t+" · "+h.by
      +" · "+h.act+(h.note?" · "+h.note:"")));
  });
  return rows.join("|");
}
function dtRowHTML(d,approve){
  var acts=[["Chi tiết","detail",dtDetailArg(d),
    "tinted","eye"]];
  if(approve&&dtCanApprove(d)){
    acts.push(["Duyệt","don-tu-ok",d.id,"primary","check"]);
    acts.push(["Từ chối","don-tu-no",d.id,
      "danger-tinted","x"]);
  }else if(d.who===DEPTS[state.dept].user
      &&d.status==="Chờ duyệt"){
    acts.push(["Hủy đơn","don-tu-cancel",d.id,
      "danger-tinted","x"]);
  }
  return '<tr data-cat="'+dtCat(d)+'" data-search="'
    +esc(d.id+" "+DT_TYPES[d.type].label+" "+d.who+" "
      +(WS_DEPT_LBL[d.dept]||"")+" "+d.reason+" "
      +d.status)+'">'
    +dtNameCell("Đơn",DT_TYPES[d.type].label+" · "
      +(dtIsApprover()?d.who:d.id),
      d.id+" · "+d.who)
    +dtCell("Bộ phận",esc(WS_DEPT_LBL[d.dept]||d.dept),
      "dt-center")
    +dtCell("Thời gian",esc(dtWhenTxt(d)),
      "dt-left dt-wrap")
    +dtCell("Lý do",esc(d.reason),"dt-left dt-wrap")
    +dtCell("Trạng thái",dtStatusPill(d),"dt-center")
    +dtCell("Người duyệt",esc(d.decidedBy||"—"),
      "dt-left dt-wrap")
    +dtActsCell(acts)+'</tr>';
}
CUSTOM.donTu=function(){
  var queue=dtQueue();
  /* June chốt 15:19 18/12/2026: bỏ 3 chip phạm vi/chờ
     duyệt, nút loại đơn và Tạo đơn cùng một dòng. */
  var h='<div class="panel">'
    +'<div class="filter-row" role="group" '
    +'aria-label="Tạo đơn theo loại">'
    +Object.keys(DT_TYPES).map(function(k){
        return actBtn([DT_TYPES[k].label,"don-tu-new",k,
          "tinted",DT_TYPES[k].icon],true);
      }).join("")
    +'<span style="margin-left:auto">'
    +actBtn(["Tạo đơn","don-tu-new","phep","primary",
      "plus"],true)+'</span>'
    +'</div></div>';
  if(dtIsApprover()){
    var qrows=queue.length?queue.map(function(d){
        return dtRowHTML(d,true); }).join("")
      :'<tr>'+dtNameCell("Đơn","Không có đơn chờ duyệt",
          "Đơn trong phạm vi duyệt của bạn sẽ hiện tại đây")
        +dtCell("Bộ phận","—","dt-center")
        +dtCell("Thời gian","—","dt-center")
        +dtCell("Lý do","—","dt-left")
        +dtCell("Trạng thái",pill("Trống","grey"),
          "dt-center")
        +dtCell("Người duyệt","—","dt-left")
        +dtCell("Thao tác","","dt-actions")+'</tr>';
    h+=dtPanel("check","orange",
      state.dept==="giamdoc"
        ?"Đơn chờ Giám đốc duyệt":"Đơn chờ duyệt",
      pill(queue.length+" đơn",
        queue.length?"amber":"grey"),
      dtTable("Đơn chờ duyệt",
        [["Đơn","dt-left"],["Bộ phận","dt-center"],
         ["Thời gian","dt-left"],["Lý do","dt-left"],
         ["Trạng thái","dt-center"],
         ["Người duyệt","dt-left"],["Thao tác"]],qrows));
  }
  var list=dtVisible();
  var rows=list.map(function(d){
    return dtRowHTML(d,false); }).join("");
  h+=dtPanel("file","green",
    dtIsApprover()?"Tất cả đơn từ":"Đơn từ của tôi",
    pill(list.length+" đơn","grey"),
    '<div class="filter-row" role="group" '
    +'aria-label="Lọc đơn từ">'
    +[["all","Tất cả"],["cho-duyet","Chờ duyệt"],
      ["da-duyet","Đã duyệt / Đã ghi nhận"],["tu-choi","Từ chối / Đã hủy"]]
      .map(function(f,i){
        return '<button type="button" class="fchip" '
          +'data-filter="'+f[0]+'" aria-pressed="'
          +(i===0)+'">'+f[1]+'</button>';
      }).join("")+'</div>'
    +listSearchHTML(dtIsApprover()
      ?"Tìm đơn, nhân viên, lý do…":"Tìm đơn, lý do…")
    +dtPagedWrap(dtTable("Bảng đơn từ",
      [["Đơn","dt-left"],["Bộ phận","dt-center"],
       ["Thời gian","dt-left"],["Lý do","dt-left"],
       ["Trạng thái","dt-center"],
       ["Người duyệt","dt-left"],["Thao tác"]],rows),
      "Chưa có đơn nào"));
  return h;
};
/* ----- Cập nhật lịch / chấm công / lương khi duyệt ----- */
function dtPayPeriod(d){
  var m=String(d.from||"").match(/^(\d{4})-(\d{2})/);
  return m?m[2]+"/"+m[1]:"";
}
function dtPayAdd(d,kind,qty,actor){
  if(d.payDone) return;
  var period=dtPayPeriod(d);
  state.donTuPay=state.donTuPay||[];
  if(!state.donTuPay.some(function(x){
    return x.don===d.id&&x.kind===kind;}))
    state.donTuPay.unshift({who:d.who,dept:d.dept,
      kind:kind,qty:qty,don:d.id,period:period,
      by:actor.label});
  /* Lương hiện ngay: dòng lương đúng người/kỳ tăng ngày nghỉ
     đã duyệt; máy chủ ghi cùng số này vào payroll bền. */
  if(d.type==="phep"||d.type==="dotxuat"){
    var per=String(d.from||"").slice(0,7);
    var row=(state.ktSalary||[]).filter(function(x){
      var xp=String(x.period||"");
      return x.name===d.who
        &&(xp.slice(0,7)===per||xp===period);})[0];
    if(row&&!d.paySalaryDone){
      row.leave=(Number(row.leave)||0)+dtDays(d);
      d.paySalaryDone=true;
    }
  }
}
function dtAttTodayNote(d,mode,flag){
  if(d.from!==wsIso(WS_TODAY)) return "";
  state.attendanceToday=state.attendanceToday||{};
  if(!state.attendanceToday[d.who])
    state.attendanceToday[d.who]={mode:"",in:"",out:"",flag:""};
  if(state.attendanceToday[d.who]){
    var a=state.attendanceToday[d.who];
    if(mode) a.mode=mode;
    if(flag) a.flag=flag;
  }
  {
    var p=(state.ktRoster||[]).filter(function(x){
      return x.name===d.who&&x.dept===d.dept; })[0];
    if(p){ if(mode) p.mode=mode; if(flag) p.flag=flag; }
  }
  return "Chấm công "+dtFmtIso(d.from)+": "
    +(flag||mode);
}
function dtApply(d,actor){
  if(d.appliedDone) return;
  d.appliedDone=true;
  var person=dtPerson(d), out=[];
  if(d.type==="phep"||d.type==="dotxuat"){
    var code=d.type==="phep"?"P":"Đ";
    for(var i=0;i<dtDays(d);i++){
      var date=wsAddDays(dtParseIso(d.from),i);
      state.saleShiftCodes[d.who+"|"+wsIso(date)]=code;
      delete state.shiftTimes[d.who+"|"+wsIso(date)];
      regSetMode(person,date,"off");
    }
    out.push("Lịch làm việc "+dtWhenTxt(d)+": "+code+" "
      +DT_TYPES[d.type].label);
    var note=dtAttTodayNote(d,
      d.type==="phep"?"Nghỉ phép":"Nghỉ",
      (d.type==="phep"?"Nghỉ phép ":"Nghỉ đột xuất ")
        +(d.autoRecorded?"đã ghi nhận":"đã duyệt"));
    if(note) out.push(note);
    else out.push("Chấm công: ngày nghỉ đã ghi sẵn, "
      +"không tính chưa vào ca");
    var kind=d.type==="phep"?"Ngày phép có lương"
      :"Nghỉ đột xuất không lương";
    dtPayAdd(d,kind,dtDays(d)+" ngày",actor);
    out.push("Lương kỳ "+dtPayPeriod(d)+": "+dtDays(d)+" ngày · "
      +kind);
  }else if(d.type==="doica"){
    var date2=dtParseIso(d.from);
    var code2=d.detail.indexOf("(S)")>=0?"S"
      :d.detail.indexOf("(C)")>=0?"C":"";
    state.saleShiftCodes[d.who+"|"+d.from]=code2;
    if(d.fromTime&&d.toTime)
      state.shiftTimes[d.who+"|"+d.from]
        =d.fromTime+"–"+d.toTime;
    else delete state.shiftTimes[d.who+"|"+d.from];
    regSetMode(person,date2,
      wsModeKey(defaultModeLabel(person)));
    out.push("Lịch làm việc "+dtFmtIso(d.from)+": "
      +d.detail+(d.fromTime
        ?" · "+d.fromTime+"–"+d.toTime:""));
    var note2=dtAttTodayNote(d,"",
      "Đổi ca đã duyệt · "+d.detail);
    out.push(note2||"Chấm công: giờ đăng kí "
      +dtFmtIso(d.from)+" theo ca mới");
    dtPayAdd(d,"Công theo ca mới",
      d.fromTime&&d.toTime
        ?commonFmtMinutes(
          (Number(d.toTime.split(":")[0])*60
            +Number(d.toTime.split(":")[1]))
          -(Number(d.fromTime.split(":")[0])*60
            +Number(d.fromTime.split(":")[1])))
        :"1 ca",actor);
    out.push("Lương kỳ "+dtPayPeriod(d)+": tính công theo ca mới");
  }else if(d.type==="ot"){
    out.push("Chấm công: Lịch sử OT "+dtFmtIso(d.from)
      +" "+d.fromTime+"–"+d.toTime+" đã duyệt");
    var mins=(Number(d.toTime.split(":")[0])*60
        +Number(d.toTime.split(":")[1]))
      -(Number(d.fromTime.split(":")[0])*60
        +Number(d.fromTime.split(":")[1]));
    dtPayAdd(d,"Giờ OT đã duyệt",
      commonFmtMinutes(mins),actor);
    out.push("Lương kỳ "+dtPayPeriod(d)+": +"
      +commonFmtMinutes(mins)+" OT");
  }else{
    var span=fixedShiftSpan(person)||"08:30–18:00";
    var parts=span.split("–");
    state.shiftTimes[d.who+"|"+d.from]=d.type==="muon"
      ?d.fromTime+"–"+parts[1]:parts[0]+"–"+d.fromTime;
    out.push("Lịch làm việc "+dtFmtIso(d.from)
      +": giờ đăng kí "+state.shiftTimes[d.who+"|"+d.from]);
    var note3=dtAttTodayNote(d,"",
      DT_TYPES[d.type].label+" đã duyệt · "
      +(d.type==="muon"?"đến ":"về ")+d.fromTime
      +" · không ghi lỗi L01");
    out.push(note3||"Chấm công "+dtFmtIso(d.from)
      +": "+DT_TYPES[d.type].label
      +" đã duyệt, không ghi lỗi L01");
    dtPayAdd(d,DT_TYPES[d.type].label
      +" được duyệt, không trừ công",
      d.type==="muon"?"đến "+d.fromTime
        :"về "+d.fromTime,actor);
    out.push("Lương kỳ "+dtPayPeriod(d)+": không trừ công, "
      +"không phạt đi muộn/về sớm");
  }
  d.payDone=true;
  d.applied=out;
}
function dtSnapSchedule(person,iso){
  var date=dtParseIso(iso);
  var ck=(typeof calKey==="function")
    ?calKey(date.getFullYear(),date.getMonth(),
      date.getDate()):"";
  var tk=(person.dept==="giamdoc"?"admin":person.dept)
    +"|"+person.name;
  function grab(obj,key){
    return obj&&Object.prototype.hasOwnProperty
      .call(obj,key)?{has:true,val:obj[key]}:{has:false};
  }
  return {iso:iso,
    code:grab(state.saleShiftCodes,person.name+"|"+iso),
    time:grab(state.shiftTimes,person.name+"|"+iso),
    mode:grab(state.wsCalModes,wsKey(person)+"|"+iso),
    reg:grab(state.wsCalRegistered,wsKey(person)+"|"+iso),
    calMode:grab(state.calModes,ck),
    calReg:grab(state.calRegistered,ck),
    tomorrow:grab(state.commonAttTomorrow,tk)};
}
function dtRestoreSchedule(person,snap){
  if(!snap) return;
  var date=dtParseIso(snap.iso);
  var ck=(typeof calKey==="function")
    ?calKey(date.getFullYear(),date.getMonth(),
      date.getDate()):"";
  var tk=(person.dept==="giamdoc"?"admin":person.dept)
    +"|"+person.name;
  function put(obj,key,s){
    if(!obj||!key) return;
    if(s&&s.has) obj[key]=s.val; else delete obj[key];
  }
  put(state.saleShiftCodes,person.name+"|"+snap.iso,
    snap.code);
  put(state.shiftTimes,person.name+"|"+snap.iso,snap.time);
  put(state.wsCalModes,wsKey(person)+"|"+snap.iso,
    snap.mode);
  put(state.wsCalRegistered,wsKey(person)+"|"+snap.iso,
    snap.reg);
  put(state.calModes,ck,snap.calMode);
  put(state.calRegistered,ck,snap.calReg);
  put(state.commonAttTomorrow,tk,snap.tomorrow);
}
function dtSyncLinked(d){
  if(d.linkKind==="ot"){
    var o=(state.otList||[]).filter(function(x){
      return x.id===d.linkId; })[0];
    if(o){ o.status=d.status;
      o.by=d.decidedBy||o.by;
      if(d.rejectReason) o.rejectReason=d.rejectReason; }
  }else if(d.linkKind==="leave"){
    var x=(state.ktLeave||[]).filter(function(v){
      return v.id===d.linkId; })[0];
    if(x){ x.st=d.status;
      x.by=d.decidedBy
        ?d.decidedBy.replace(/\s*\(.*\)$/,""):x.by; }
  }
}
function dtClearTentativeLeave(d){
  if(d.type!=="phep"&&d.type!=="dotxuat")return;
  var person=dtPerson(d);
  for(var i=0;i<dtDays(d);i++){
    var date=wsAddDays(dtParseIso(d.from),i),iso=wsIso(date);
    var covered=state.donTu.some(function(x){
      return x!==d&&x.who===d.who
        &&(x.type==="phep"||x.type==="dotxuat")
        &&(x.status==="Chờ duyệt"||x.status==="Đã duyệt"
          ||x.status==="Đã ghi nhận")
        &&x.from<=iso&&iso<=x.to;});
    if(covered)continue;
    var code=state.saleShiftCodes[d.who+"|"+iso];
    if(code==="P"||code==="Đ"||code==="NGHI")
      delete state.saleShiftCodes[d.who+"|"+iso];
    var mk=wsKey(person)+"|"+iso;
    if(state.wsCalModes[mk]==="off"){
      delete state.wsCalModes[mk];
      delete state.wsCalRegistered[mk];
    }
    if(state.calModes[d.who+"|"+iso]==="off"){
      delete state.calModes[d.who+"|"+iso];
      delete state.calRegistered[d.who+"|"+iso];
    }
  }
}
function dtIsoOf(v){
  var t=String(v||"");
  if(/^\d{4}-\d{2}-\d{2}/.test(t))return t.slice(0,10);
  var m=t.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  return m?m[3]+"-"+m[2].padStart(2,"0")+"-"
    +m[1].padStart(2,"0"):"";
}
function dtDecide(d,ok,reason,actor,silent){
  if(!d||d.status!=="Chờ duyệt") return false;
  d.status=ok?"Đã duyệt":"Từ chối";
  d.decidedBy=actor.label;
  d.approveReason=ok?(reason||""):"";
  d.rejectReason=ok?"":(reason||"");
  dtSyncLinked(d);
  if(ok){
    dtApply(d,actor);
    if(d.fromSchedule){
      d.pendingRest=false;
      d.applied=(d.applied||[]).concat(
        ["Lịch nghỉ "+dtFmtIso(d.fromSchedule.iso)
          +" đã chính thức sau khi đơn được duyệt"]);
    }
  }
  else if(d.fromSchedule){
    dtRestoreSchedule(dtPerson(d),d.fromSchedule.snap);
    d.applied=["Lịch nghỉ "+dtFmtIso(d.fromSchedule.iso)
      +" đã trả về như cũ vì đơn bị từ chối"];
  }else if(!ok){
    dtClearTentativeLeave(d);
    d.applied=["Lịch nghỉ "+dtWhenTxt(d)
      +" không áp dụng vì đơn bị từ chối"];
  }
  /* v2.201226.30: quyết định ghi máy chủ bền (0438) ngay sau
     khi giao diện cập nhật; hr.leave/lịch/chấm công/lương đọc
     lại từ máy chủ vẫn giữ, không chỉ snapshot trình duyệt. */
  if((d.type==="phep"||d.type==="dotxuat")
      &&typeof window!=="undefined"
      &&typeof window.vitotLeaveDecisionPersist==="function")
    window.vitotLeaveDecisionPersist(d,ok,reason,actor);
  dtHist(d,d.status,
    (reason?reason+" · ":"")
      +(ok?"Lịch, chấm công, công lương đã cập nhật"
        :"Đơn bị từ chối"),actor.label);
  if(!silent){
    /* Thông báo theo bộ phận trong demo là hộp thư của tài
       khoản bộ phận đó: chỉ gửi khi chủ đơn chính là tài
       khoản ấy, tránh nhân viên thường thấy đơn người khác */
    if(DEPTS[d.dept]&&DEPTS[d.dept].user===d.who)
      pushNotif(d.dept,"he-thong",
        actor.label+" đã "+(ok?"duyệt":"từ chối")+" đơn "
        +DT_TYPES[d.type].label.toLowerCase()+" của bạn",
        dtWhenTxt(d)+" · lý do: "+(reason||"")
        +(ok?" · lịch, chấm công, lương đã cập nhật":""));
    if(d.dept!=="hcns") pushNotif("hcns","he-thong",
      actor.label+" đã "+(ok?"duyệt":"từ chối")+" đơn "
      +d.id+" của "+d.who,dtWhenTxt(d));
    pushActivity(actor.name,
      (ok?"Duyệt":"Từ chối")+" đơn "+d.id+" "
      +DT_TYPES[d.type].label+" của "+d.who,
      dtWhenTxt(d)+(ok?"": " · "+reason));
    toast("ok","Đã "+(ok?"duyệt":"từ chối")+" đơn "
      +d.id+" của "+d.who
      +(ok?" · lịch, chấm công, lương đã cập nhật":""));
    renderPreservingScroll();
  }
  return true;
}
function dtSyncExternal(){
  state.donTu.forEach(function(d){
    if(d.status!=="Chờ duyệt"||!d.linkKind) return;
    var st="",by="",reason="";
    if(d.linkKind==="ot"){
      var o=(state.otList||[]).filter(function(x){
        return x.id===d.linkId; })[0];
      if(o){ st=o.status; by=o.by;
        reason=o.rejectReason||""; }
    }else{
      var x=(state.ktLeave||[]).filter(function(v){
        return v.id===d.linkId; })[0];
      if(x){ st=x.st; by=x.by; }
    }
    if(st==="Đã duyệt"||st==="Từ chối"){
      dtDecide(d,st==="Đã duyệt",reason
        ||"Từ chối tại màn duyệt liên quan",
        {name:by||"HCNS",label:by||"HCNS"},true);
    }else if(st==="Đã hủy"){
      d.status="Đã hủy"; d.decidedBy=by||d.who;
      if(d.fromSchedule)
        dtRestoreSchedule(dtPerson(d),
          d.fromSchedule.snap);
      dtHist(d,"Đã hủy","Hủy tại màn liên quan",
        by||d.who);
    }
  });
}
/* ----- Tạo đơn: chặn trùng, sai ngày, sai giờ ----- */
function dtOverlap(a,b){
  return a.from<=b.to&&b.from<=a.to;
}
function dtCreate(type,v,preset){
  var me=wsMe();
  var d={id:"DT-"+String(state.donTuSeq++).padStart(2,"0"),
    type:type,who:me.name,dept:me.dept,
    from:v.from,to:v.to||v.from,
    fromTime:v.fromTime||"",toTime:v.toTime||"",
    detail:v.detail||"",reason:(v.reason||"").trim(),
    status:"Chờ duyệt",
    created:nowTime()+" hôm nay",decidedBy:"",
    rejectReason:"",linkKind:"",linkId:"",applied:[],
    history:[]};
  if(type==="muon"||type==="som"){
    d.fromTime=v.time; d.detail=(type==="muon"
      ?"Đến lúc ":"Về lúc ")+v.time;
  }
  var todayIso=wsIso(WS_TODAY);
  if(!d.from||d.from<todayIso){
    toast("err","Ngày trong đơn cần từ hôm nay "
      +dtFmtIso(todayIso)+" trở đi");
    return null;
  }
  if(d.to<d.from){
    toast("err","Ngày kết thúc cần sau ngày bắt đầu");
    return null;
  }
  if((type==="ot"||type==="doica")
      &&d.fromTime&&d.toTime&&d.fromTime>=d.toTime){
    toast("err","Giờ bắt đầu cần trước giờ kết thúc");
    return null;
  }
  /* June 20/12/2026: nghỉ 1 ngày/tuần không cần duyệt, tự ghi
     nhận ngay. Chỉ ngày nghỉ thứ hai trong tuần hoặc nghỉ từ
     2 ngày mới ở trạng thái chờ xin phép. */
  var autoRecorded=(type==="phep"||type==="dotxuat")
    &&d.from===d.to
    &&typeof dtRestViolation==="function"
    &&!dtRestViolation(me,dtParseIso(d.from));
  d.autoRecorded=!!autoRecorded;
  var group=(type==="phep"||type==="dotxuat")?"nghi":type;
  var dup=state.donTu.filter(function(x){
    var xg=(x.type==="phep"||x.type==="dotxuat")
      ?"nghi":x.type;
    return x.who===d.who&&xg===group
      &&(x.status==="Chờ duyệt"||x.status==="Đã duyệt"
        ||x.status==="Đã ghi nhận")
      &&dtOverlap(x,d);
  })[0];
  if(dup){
    toast("err","Đã có đơn "+dup.id+" "
      +DT_TYPES[dup.type].label+" trùng thời gian ("
      +dtWhenTxt(dup)+", "+dup.status
      +") · không gửi trùng");
    return null;
  }
  if(type==="ot"){
    var dupOt=(state.otList||[]).filter(function(o){
      return o.who===d.who&&o.day===d.from
        &&(o.status==="Chờ duyệt"
          ||o.status==="Đã duyệt")
        &&o.from<d.toTime&&d.fromTime<o.to;
    })[0];
    if(dupOt){
      toast("err","Đã có đăng ký OT "+dupOt.from+"–"
        +dupOt.to+" ngày "+dtFmtIso(d.from)+" ("
        +dupOt.status+") · không gửi trùng");
      return null;
    }
  }
  if(type==="doica"){
    var cur=saleShiftCode(me,dtParseIso(d.from));
    var want=d.detail.indexOf("(S)")>=0?"S"
      :d.detail.indexOf("(C)")>=0?"C":"";
    if(cur===want&&!d.fromTime){
      toast("err","Ngày "+dtFmtIso(d.from)
        +" đang đăng kí đúng ca này rồi · "
        +"không cần viết đơn đổi ca");
      return null;
    }
  }
  state.donTu.unshift(d);
  dtHist(d,"Gửi đơn",DT_TYPES[type].label+" "
    +dtWhenTxt(d),me.name);
  if(type==="ot"){
    var ot={id:"OT-"+Date.now(),who:me.name,dept:me.dept,
      day:d.from,from:d.fromTime,to:d.toTime,
      mode:d.detail,why:d.reason,status:"Chờ duyệt",
      by:""};
    state.otList.unshift(ot);
    d.linkKind="ot"; d.linkId=ot.id;
  }
  if(type==="phep"||type==="dotxuat"){
    var lv={id:"np"+Date.now(),name:me.name,dept:me.dept,type:type,
      from:dtFmtIso(d.from),to:dtFmtIso(d.to),
      days:dtDays(d),reason:d.reason,st:"Chờ duyệt",
      by:""};
    state.ktLeave.unshift(lv);
    d.linkKind="leave"; d.linkId=lv.id;
    if(d.autoRecorded){
      d.status="Đã ghi nhận";
      d.decidedBy="Tự ghi nhận";
      d.approveReason="Nghỉ 1 ngày/tuần không cần duyệt";
      lv.st="Đã ghi nhận"; lv.by="Tự ghi nhận";
      dtApply(d,{name:me.name,label:"Tự ghi nhận"});
      dtHist(d,"Đã ghi nhận",
        "Nghỉ 1 ngày/tuần không cần duyệt · lịch, chấm công, lương đã ghi nhận",
        "Tự ghi nhận");
    }
  }
  if(d.autoRecorded){
    ["admin","hcns"].forEach(function(dk){
      if(dk===state.dept)return;
      pushNotif(dk,"he-thong",
        me.name+" nghỉ 1 ngày/tuần đã tự ghi nhận",
        DT_TYPES[type].label+" · "+dtWhenTxt(d)
        +" · không cần duyệt");
    });
    pushActivity(me.name,"Tự ghi nhận nghỉ "+d.id,
      dtWhenTxt(d)+" · 1 ngày/tuần không cần duyệt");
    return d;
  }
  if(dtEscalated(d))
    pushNotif("giamdoc","he-thong",
      me.name+" gửi đơn "+d.id+" chờ Giám đốc duyệt",
      DT_TYPES[type].label+" · "+dtWhenTxt(d)
      +" · "+d.reason
      +(type==="ot"?" · OT vượt trần tháng"
        :" · nghỉ từ 3 ngày liên tục"));
  ["admin","hcns"].forEach(function(dk){
    if(dk===state.dept) return;
    pushNotif(dk,"he-thong",
      me.name+" gửi đơn "
      +DT_TYPES[type].label.toLowerCase()+" "+d.id,
      dtWhenTxt(d)+" · "+d.reason
      +(dtEscalated(d)
        ?" · chờ Giám đốc duyệt trong Đơn từ"
        :" · chờ duyệt trong Đơn từ"));
  });
  if(me.dept!==state.dept||dtDeptMgrAccount(me.dept))
    if(dtDeptMgrAccount(me.dept)
        &&DEPTS[me.dept].user!==me.name)
      pushNotif(me.dept,"he-thong",
        me.name+" gửi đơn "
        +DT_TYPES[type].label.toLowerCase()+" "+d.id,
        dtWhenTxt(d)+" · "+d.reason
        +" · chờ bạn duyệt trong Đơn từ");
  pushActivity(me.name,"Gửi đơn "+d.id+" "
    +DT_TYPES[type].label,dtWhenTxt(d)+" · "+d.reason);
  return d;
}
function dtFormFields(type,preset){
  var date=(preset&&preset.date)||wsIso(WS_TODAY);
  var labels=Object.keys(DT_TYPES).map(function(k){
    return DT_TYPES[k].label; });
  var fields=[["type","Loại đơn","select",labels,
    DT_TYPES[type].label,1]];
  if(type==="phep"||type==="dotxuat"){
    fields.push(["from","Từ ngày","date",date,"",1]);
    fields.push(["to","Đến ngày","date",date,"",1]);
  }else{
    fields.push(["from","Ngày","date",date,"",1]);
  }
  if(type==="doica"){
    fields.push(["detail","Ca mới","select",
      ["Chỉ ca sáng (S)","Chỉ ca chiều (C)","Ca chuẩn",
       "Giờ riêng"],"Chỉ ca sáng (S)",1]);
    fields.push(["fromTime","Từ giờ (nếu giờ riêng)",
      "time","","",0]);
    fields.push(["toTime","Đến giờ (nếu giờ riêng)",
      "time","","",0]);
  }
  if(type==="ot"){
    fields.push(["fromTime","Từ giờ","time","17:30","",1]);
    fields.push(["toTime","Đến giờ","time","19:30","",1]);
    fields.push(["detail","Hình thức","select",
      ["Offline","Online","Parttime"],"Offline",1]);
  }
  if(type==="muon")
    fields.push(["time","Giờ đến dự kiến","time",
      "09:00","",1]);
  if(type==="som")
    fields.push(["time","Giờ về dự kiến","time",
      "17:00","",1]);
  fields.push(["reason","Lý do (cần nhập)","textarea","",
    "Nhập lý do cụ thể",1]);
  return fields;
}
function dtOpenForm(type,preset,onSent){
  preset=preset||{};
  var fields=dtFormFields(type,preset);
  var me=wsMe();
  var sub=me.name+" · "+WS_DEPT_LBL[me.dept]
    +" · nghỉ 1 ngày/tuần tự ghi nhận, ngày thứ hai xin phép";
  if(preset.fromSchedule)
    sub="Tuần Thứ 2–Chủ nhật · nghỉ ngày thứ 2 trong "
      +"tuần viết đơn · gửi đơn lưu tạm ngày "
      +"nghỉ "+dtFmtIso(preset.date)
      +", duyệt mới chính thức, từ chối trả lịch cũ";
  openModal("Viết đơn "+DT_TYPES[type].label,sub,
    fields.map(fieldHTML).join(""),"Gửi đơn",function(){
      var v=readForm(fields);
      if(!v){ toast("err",
        "Chưa đủ thông tin, kiểm tra lại các ô báo đỏ");
        return; }
      if(type==="doica"&&v.detail==="Giờ riêng"
          &&(!v.fromTime||!v.toTime)){
        toast("err","Đổi ca giờ riêng cần chọn "
          +"giờ bắt đầu và giờ kết thúc");
        return;
      }
      var d=dtCreate(type,v,preset);
      if(!d) return;
      if(onSent) onSent(d);
      closeModal();
      toast("ok",d.autoRecorded
        ?"Đã tự ghi nhận nghỉ "+dtFmtIso(d.from)
          +" · 1 ngày/tuần không cần duyệt"
        :"Đã gửi đơn "+d.id+" "+DT_TYPES[type].label
          +(dtEscalated(d)?" · chờ Giám đốc duyệt"
            :" · chờ quản lí/HCNS duyệt")
          +(preset.fromSchedule
            ?" · ngày nghỉ "+dtFmtIso(preset.date)
              +" đã lưu tạm, duyệt mới chính thức":""));
      renderPreservingScroll();
    });
  var sel=$("f_type");
  if(sel) sel.addEventListener("change",function(){
    var k=Object.keys(DT_TYPES).filter(function(x){
      return DT_TYPES[x].label===sel.value; })[0];
    if(k&&k!==type) dtOpenForm(k,preset,onSent);
  });
}
/* ----- Nghỉ 2 ngày/tuần viết đơn ----- */
function dtCovered(person,date){
  var iso=wsIso(date);
  var byDon=state.donTu.some(function(d){
    return d.who===person.name
      &&(d.type==="phep"||d.type==="dotxuat")
      &&(d.status==="Chờ duyệt"||d.status==="Đã duyệt"
        ||d.status==="Đã ghi nhận")
      &&d.from<=iso&&iso<=d.to;
  });
  if(byDon) return true;
  return (state.ktLeave||[]).some(function(x){
    if(x.name!==person.name) return false;
    if(x.st!=="Chờ duyệt"&&x.st!=="Đã duyệt"
        &&x.st!=="Đã ghi nhận")
      return false;
    function isoOf(s){
      var p=String(s).split("/");
      return p[2]+"-"+p[1]+"-"+p[0];
    }
    return isoOf(x.from)<=iso&&iso<=isoOf(x.to);
  });
}
function dtIsRestDay(person,date,extra){
  var iso=wsIso(date);
  if(extra&&extra[iso]) return true;
  var code=saleShiftCode(person,date);
  if(code==="P"||code==="Đ"||code==="NGHI") return true;
  return regIsRegistered(person,date)
    &&wsModeOn(person,date)==="off";
}
function dtRestViolation(person,date,extra){
  var mon=wsMonday(date), rest={}, iso=wsIso(date);
  for(var i=0;i<7;i++){
    var d=wsAddDays(mon,i), diso=wsIso(d);
    if(diso===iso) continue;
    var byLeave=state.donTu.some(function(x){
      return x.who===person.name
        &&(x.type==="phep"||x.type==="dotxuat")
        &&(x.status==="Chờ duyệt"||x.status==="Đã duyệt"
          ||x.status==="Đã ghi nhận")
        &&x.from<=diso&&diso<=x.to;})
      ||(state.ktLeave||[]).some(function(x){
        if(x.name!==person.name)return false;
        if(x.st!=="Chờ duyệt"&&x.st!=="Đã duyệt"
            &&x.st!=="Đã ghi nhận")return false;
        function isoOf(v){
          var t=String(v||"");
          if(/^\d{4}-\d{2}-\d{2}/.test(t))return t.slice(0,10);
          var q=t.split("/");return q[2]+"-"+q[1]+"-"+q[0];
        }
        return isoOf(x.isoFrom||x.from)<=diso
          &&diso<=isoOf(x.isoTo||x.to);});
    if(byLeave){rest[diso]=1;continue;}
    if(dtIsRestDay(person,d,extra))rest[diso]=1;
  }
  return Object.keys(rest).length>=1;
}
function dtSaveRestDay(person,date,code,d){
  if(d&&d.autoRecorded){d.pendingRest=false;return;}
  var snap=dtSnapSchedule(person,wsIso(date));
  state.saleShiftCodes[person.name+"|"+wsIso(date)]=code;
  delete state.shiftTimes[person.name+"|"+wsIso(date)];
  regSetMode(person,date,"off");
  d.fromSchedule={iso:wsIso(date),code:code,snap:snap};
  d.pendingRest=true;
  dtHist(d,"Lưu tạm lịch nghỉ kèm đơn",
    wsFmtFull(date)+" · "+(code==="NGHI"?"Nghỉ"
      :code+" "+SALE_SHIFT[code])
    +" · lưu tạm chờ duyệt, duyệt mới chính thức, "
    +"từ chối/hủy trả lịch cũ",
    person.name);
  pushActivity(person.name,
    "Đăng kí nghỉ "+wsFmtFull(date)+" kèm đơn "+d.id,
    "Nghỉ ngày thứ 2 trong tuần (Thứ 2–Chủ nhật) · "
    +"lưu tạm chờ duyệt");
}
/* Chặn ở pha capture trên window: chạy trước handler
   đăng kí ca của lịch, chưa có đơn thì không lưu ngày nghỉ */
window.addEventListener("click",function(e){
  if(!e.target.closest) return;
  var b=e.target.closest(
    "[data-sale-shift],[data-ws-cal-mode]");
  if(!b) return;
  var code=b.getAttribute("data-sale-shift");
  var mode=b.getAttribute("data-ws-cal-mode");
  var iso=b.getAttribute("data-sale-shift-date")
    ||b.getAttribute("data-ws-cal-date");
  var isRest=code
    ?["P","Đ","NGHI"].indexOf(code)>=0:mode==="off";
  if(!isRest||!iso||!state.schedOpen) return;
  var me=wsMe(), date=dtParseIso(iso);
  if(date<WS_TODAY) return;
  if(defaultModeLabel(me)==="Parttime") return;
  if(code&&saleShiftCode(me,date)===code) return;
  if(!dtRestViolation(me,date)) return;
  e.preventDefault(); e.stopPropagation();
  toast("err","Nghỉ ngày thứ 2 trong tuần cần "
    +"viết đơn · chưa lưu ngày nghỉ "+dtFmtIso(iso));
  dtOpenForm(code==="Đ"?"dotxuat":"phep",
    {date:iso,code:code||"NGHI",fromSchedule:true},
    function(d){
      dtSaveRestDay(me,date,code||"NGHI",d);
    });
},true);
/* ----- Thao tác đơn từ + đồng bộ màn liên quan ----- */
var dtOrigHandleAct=handleAct;
var dtLastAct={key:"",at:0};
handleAct=function(kind,arg,label,el){
  /* Hai bộ điều phối click cùng gọi một nút: chốt chống
     bấm đúp để duyệt/gửi đơn không chạy hai lần */
  if(["don-tu-new","don-tu-ok","don-tu-no",
      "don-tu-cancel","reg-bulk",
      "common-att-tomorrow"].indexOf(kind)>=0){
    var key=kind+"|"+arg, now=Date.now();
    if(dtLastAct.key===key&&now-dtLastAct.at<700)
      return;
    dtLastAct={key:key,at:now};
  }
  if(kind==="don-tu-new"){
    dtOpenForm(DT_TYPES[arg]?arg:"phep",{},null);
    return;
  }
  if(kind==="don-tu-ok"||kind==="don-tu-no"
      ||kind==="don-tu-cancel"){
    var d=state.donTu.filter(function(x){
      return x.id===arg; })[0];
    if(!d||d.status!=="Chờ duyệt") return;
    if(kind==="don-tu-cancel"){
      if(d.who!==DEPTS[state.dept].user
          ||d.status!=="Chờ duyệt"){
        toast("err","Chỉ hủy được đơn của chính bạn "
          +"khi đang chờ duyệt");
        return;
      }
      d.status="Đã hủy";
      d.decidedBy=DEPTS[state.dept].user;
      dtSyncLinked(d);
      if(d.fromSchedule){
        dtRestoreSchedule(dtPerson(d),
          d.fromSchedule.snap);
        d.applied=["Lịch nghỉ "
          +dtFmtIso(d.fromSchedule.iso)
          +" đã trả về như cũ vì đơn đã hủy"];
      }
      dtHist(d,"Đã hủy","Chủ đơn hủy khi chờ duyệt",
        d.who);
      ["admin","hcns"].forEach(function(dk){
        if(dk!==state.dept) pushNotif(dk,"he-thong",
          d.who+" đã hủy đơn "+d.id,dtWhenTxt(d));
      });
      pushActivity(d.who,"Hủy đơn "+d.id,dtWhenTxt(d));
      toast("ok","Đã hủy đơn "+d.id);
      renderPreservingScroll();
      return;
    }
    if(!dtCanApprove(d)){
      toast("err",d.who===DEPTS[state.dept].user
        ?"Không tự duyệt đơn của chính mình · "
          +"quản lí/HCNS duyệt"
        :dtEscalated(d)
          ?"Đơn này Giám đốc duyệt · nghỉ từ 3 ngày "
            +"liên tục hoặc OT vượt trần tháng"
          :"Bạn không có quyền duyệt đơn này · quản lí "
            +"duyệt đơn thường đội mình, HCNS xem toàn bộ");
      return;
    }
    if(kind==="don-tu-ok"){
      openModal("Duyệt đơn "+d.id+" của "+d.who,
        DT_TYPES[d.type].label+" · "+dtWhenTxt(d)
        +" · "+d.reason,
        fieldHTML(["reason","Lý do duyệt (cần nhập)",
          "textarea","","Nhập lý do cụ thể",1]),
        "Duyệt đơn",function(){
          var v=readForm([["reason","Lý do","textarea",
            "","",1]]);
          if(!v){ toast("err","Chưa nhập lý do duyệt");
            return; }
          closeModal();
          dtDecide(d,true,v.reason,dtActor(),false);
        });
      return;
    }
    openModal("Từ chối đơn "+d.id+" của "+d.who,
      DT_TYPES[d.type].label+" · "+dtWhenTxt(d)
      +" · "+d.reason,
      fieldHTML(["reason","Lý do từ chối (cần nhập)",
        "textarea","","Nhập lý do cụ thể",1]),
      "Từ chối đơn",function(){
        var v=readForm([["reason","Lý do","textarea",
          "","",1]]);
        if(!v){ toast("err","Chưa nhập lý do từ chối");
          return; }
        closeModal();
        dtDecide(d,false,v.reason,dtActor(),false);
      });
    return;
  }
  /* Duyệt nghỉ phép/OT ở màn liên quan: chặn sai quyền,
     không tự duyệt, kèm lý do, đồng bộ về Đơn từ */
  if(kind==="kt-leave-ok"||kind==="ot-approve"){
    var isLeave=kind==="kt-leave-ok";
    var rec=isLeave
      ?(state.ktLeave||[]).filter(function(v){
          return v.id===arg; })[0]
      :(state.otList||[]).filter(function(v){
          return v.id===arg; })[0];
    var recSt=isLeave?(rec&&rec.st):(rec&&rec.status);
    if(!rec||recSt!=="Chờ duyệt") return;
    var owner=isLeave?rec.name:rec.who;
    var recDept=isLeave?rec.dept:otDeptOf(rec);
    var linkedOk=state.donTu.filter(function(x){
      return x.linkId===arg&&x.status==="Chờ duyệt";
    })[0];
    var escRec=isLeave?(rec.days>=3)
      :(typeof otEscalated==="function"&&otEscalated(rec));
    var canOk=linkedOk?dtCanApprove(linkedOk)
      :(owner!==DEPTS[state.dept].user
        &&(escRec?state.dept==="giamdoc"
          :state.dept!=="giamdoc"
            &&(state.dept==="admin"||state.dept==="hcns"
              ||(dtIsManager()&&recDept===state.dept))));
    if(!canOk){
      toast("err",owner===DEPTS[state.dept].user
        ?"Không tự duyệt đơn của chính mình · "
          +"quản lí/HCNS duyệt"
        :"Bạn không có quyền duyệt đơn này · quản lí "
          +"duyệt đội mình, HCNS/Admin/Giám đốc duyệt "
          +"toàn bộ");
      return;
    }
    openModal("Duyệt đơn của "+owner,
      (isLeave?"Nghỉ phép "+rec.from+" – "+rec.to
        :"OT "+otDayFmt(rec)+" "+rec.from+"–"+rec.to)
      +" · "+(isLeave?rec.reason:rec.why),
      fieldHTML(["reason","Lý do duyệt (cần nhập)",
        "textarea","","Nhập lý do cụ thể",1]),
      "Duyệt đơn",function(){
        var v=readForm([["reason","Lý do","textarea",
          "","",1]]);
        if(!v){ toast("err","Chưa nhập lý do duyệt");
          return; }
        closeModal();
        if(linkedOk){
          dtDecide(linkedOk,true,v.reason,dtActor(),
            false);
          return;
        }
        var actor=dtActor();
        if(isLeave){
          rec.st="Đã duyệt"; rec.by=actor.name;
          var dd={id:rec.id,type:rec.type||"phep",who:rec.name,
            dept:rec.dept,from:rec.isoFrom||dtIsoOf(rec.from),
            to:rec.isoTo||dtIsoOf(rec.to),reason:rec.reason,
            status:"Đã duyệt",decidedBy:actor.label,
            approveReason:v.reason,rejectReason:"",
            linkKind:"leave",linkId:rec.id,applied:[],history:[]};
          state.donTu.unshift(dd);
          dtApply(dd,actor); dd.payDone=true;
          if(typeof window.vitotLeaveDecisionPersist==="function")
            window.vitotLeaveDecisionPersist(dd,true,v.reason,actor);
        }
        else{ rec.status="Đã duyệt"; rec.by=actor.label; }
        if(DEPTS[recDept]
            &&DEPTS[recDept].user===owner)
          pushNotif(recDept,"he-thong",
            actor.label+" đã duyệt đơn của bạn",
            "Lý do: "+v.reason);
        pushActivity(actor.name,
          "Duyệt đơn của "+owner,"Lý do: "+v.reason);
        toast("ok","Đã duyệt đơn của "+owner);
        renderPreservingScroll();
      });
    return;
  }
  /* Từ chối nghỉ phép không gắn Đơn từ: cùng luật quyền
     và lý do như trên */
  if(kind==="kt-leave-no"
      &&!state.donTu.some(function(x){
        return x.linkId===arg
          &&x.status==="Chờ duyệt"; })){
    var lv=(state.ktLeave||[]).filter(function(v){
      return v.id===arg; })[0];
    if(!lv||lv.st!=="Chờ duyệt") return;
    var canNo=lv.name!==DEPTS[state.dept].user
      &&(lv.days>=3?state.dept==="giamdoc"
        :state.dept!=="giamdoc"
          &&(state.dept==="admin"||state.dept==="hcns"
            ||(dtIsManager()&&lv.dept===state.dept)));
    if(!canNo){
      toast("err","Bạn không có quyền từ chối đơn này · "
        +"quản lí duyệt đội mình, HCNS/Admin/Giám đốc "
        +"duyệt toàn bộ");
      return;
    }
    openModal("Từ chối đơn nghỉ phép của "+lv.name,
      "Nghỉ phép "+lv.from+" – "+lv.to+" · "+lv.reason,
      fieldHTML(["reason","Lý do từ chối (cần nhập)",
        "textarea","","Nhập lý do cụ thể",1]),
      "Từ chối đơn",function(){
        var v=readForm([["reason","Lý do","textarea",
          "","",1]]);
        if(!v){ toast("err","Chưa nhập lý do từ chối");
          return; }
        closeModal();
        var actor=dtActor();
        lv.st="Từ chối"; lv.by=actor.name;
        var dd2={id:lv.id,type:lv.type||"phep",who:lv.name,
          dept:lv.dept,from:lv.isoFrom||dtIsoOf(lv.from),
          to:lv.isoTo||dtIsoOf(lv.to),reason:lv.reason,
          status:"Từ chối",decidedBy:actor.label,
          approveReason:"",rejectReason:v.reason,
          linkKind:"leave",linkId:lv.id,
          applied:["Lịch nghỉ không áp dụng vì đơn bị từ chối"],
          history:[]};
        state.donTu.unshift(dd2);
        dtClearTentativeLeave(dd2);
        if(typeof window.vitotLeaveDecisionPersist==="function")
          window.vitotLeaveDecisionPersist(dd2,false,v.reason,actor);
        if(DEPTS[lv.dept]
            &&DEPTS[lv.dept].user===lv.name)
          pushNotif(lv.dept,"he-thong",
            actor.label+" đã từ chối đơn của bạn",
            "Lý do: "+v.reason);
        pushActivity(actor.name,
          "Từ chối đơn nghỉ phép của "+lv.name,
          "Lý do: "+v.reason);
        toast("ok","Đã từ chối đơn của "+lv.name);
        renderPreservingScroll();
      });
    return;
  }
  /* Từ chối nghỉ phép/OT ở màn liên quan cũng cần thiết
     lý do và đồng bộ về Đơn từ */
  if(kind==="kt-leave-no"||kind==="ot-reject"
      ||(kind==="approval-no"
        &&String(arg).indexOf("leave|")===0)){
    var linkId=kind==="approval-no"
      ?String(arg).split("|")[1]:arg;
    var linked=state.donTu.filter(function(x){
      return x.linkId===linkId
        &&x.status==="Chờ duyệt"; })[0];
    if(linked){
      if(kind==="approval-no"&&!isDirector()){
        toast("err","Admin chuẩn bị trình · Giám đốc "
          +"chốt phê duyệt");
        return;
      }
      if(!dtCanApprove(linked)
          &&kind!=="approval-no"){
        toast("err","Bạn không có quyền từ chối đơn "
          +"này · quản lí duyệt đội mình, "
          +"HCNS/Admin/Giám đốc duyệt toàn bộ");
        return;
      }
      openModal("Từ chối đơn "+linked.id+" của "
        +linked.who,
        DT_TYPES[linked.type].label+" · "
        +dtWhenTxt(linked)+" · "+linked.reason,
        fieldHTML(["reason","Lý do từ chối (cần nhập)",
          "textarea","","Nhập lý do cụ thể",1]),
        "Từ chối đơn",function(){
          var v=readForm([["reason","Lý do","textarea",
            "","",1]]);
          if(!v){ toast("err",
            "Chưa nhập lý do từ chối"); return; }
          closeModal();
          dtDecide(linked,false,v.reason,dtActor(),
            false);
        });
      return;
    }
  }
  /* Ngày mai chọn Nghỉ mà thành ngày nghỉ thứ 2 trong
     tuần: chặn, mở form đơn ngay tại chỗ */
  if(kind==="common-att-tomorrow"&&arg==="Nghỉ"
      &&state.schedOpen){
    var me2=wsMe(), tomorrow=wsAddDays(WS_TODAY,1);
    if(defaultModeLabel(me2)!=="Parttime"
        &&dtRestViolation(me2,tomorrow)){
      toast("err","Nghỉ ngày thứ 2 trong tuần cần "
        +"viết đơn · chưa lưu ngày nghỉ "
        +wsFmtFull(tomorrow));
      dtOpenForm("phep",{date:wsIso(tomorrow),
        code:"NGHI",fromSchedule:true},function(d2){
          var snap=dtSnapSchedule(me2,wsIso(tomorrow));
          dtOrigHandleAct("common-att-tomorrow","Nghỉ",
            label,el);
          d2.fromSchedule={iso:wsIso(tomorrow),
            code:"NGHI",snap:snap};
          dtHist(d2,"Lưu lịch nghỉ kèm đơn",
            wsFmtFull(tomorrow)
            +" · đơn chưa duyệt thì lịch giữ kèm đơn",
            me2.name);
        });
      return;
    }
  }
  /* Đăng kí nhanh Nghỉ T7–CN: ngày nghỉ thứ 2 trong tuần
     chưa có đơn thì không lưu ngày đó, mở form đơn kèm */
  if(kind==="reg-bulk"&&arg==="off-weekend"
      &&state.schedOpen){
    var me3=wsMe();
    if(defaultModeLabel(me3)!=="Parttime"){
      var y=state.wsCalYear,m=state.wsCalMonth;
      var days=new Date(y,m+1,0).getDate();
      var plan=[],blocked=[],extra={};
      for(var dd=1;dd<=days;dd++){
        var date3=new Date(y,m,dd);
        if(date3<=WS_TODAY||wsDow(date3)<5) continue;
        if(regIsRegistered(me3,date3)) continue;
        if(dtRestViolation(me3,date3,extra))
          blocked.push(date3);
        else{ plan.push(date3);
          extra[wsIso(date3)]=true; }
      }
      if(blocked.length){
        plan.forEach(function(date4){
          state.saleShiftCodes[me3.name+"|"
            +wsIso(date4)]="NGHI";
          regSetMode(me3,date4,"off");
        });
        pushActivity(me3.name,
          "Đăng kí lịch tháng "+(m+1)+"/"+y,
          "Nghỉ T7–CN · "+plan.length+" ngày · "
          +blocked.length
          +" ngày nghỉ thứ 2 trong tuần chờ viết đơn");
        toast("err","Đã lưu "+plan.length
          +" ngày nghỉ · "+blocked.length
          +" ngày nghỉ thứ 2 trong tuần chưa lưu, "
          +"viết đơn");
        renderPreservingScroll();
        var first=blocked[0];
        dtOpenForm("phep",{date:wsIso(first),
          code:"NGHI",fromSchedule:true},function(d3){
            dtSaveRestDay(me3,first,"NGHI",d3);
          });
        return;
      }
    }
  }
  var out=dtOrigHandleAct(kind,arg,label,el);
  if(kind==="kt-leave-ok"||kind==="ot-approve"
      ||kind==="ot-cancel"
      ||(kind==="approval-ok"
        &&String(arg).indexOf("leave|")===0))
    dtSyncExternal();
  return out;
};
/* ----- Gắn Đơn từ vào CHUNG mọi bộ phận, cạnh Đề xuất -- */
Object.keys(DEPTS).forEach(function(dk){
  if(dk==="giamdoc") return;
  def(dk+":don-tu",{sub:"",src:"demo",custom:"donTu"});
  TITLES[dk+":don-tu"]="Đơn từ";
  var chung=DEPTS[dk].groups.filter(function(g){
    return g[0]==="Chung"; })[0];
  if(!chung) return;
  if(chung[1].some(function(it){
      return it[0]==="don-tu"; })) return;
  var idx=chung[1].findIndex(function(it){
    return it[0]==="de-xuat"; });
  chung[1].splice(idx>=0?idx+1:chung[1].length,0,
    ["don-tu","Đơn từ","file"]);
});
