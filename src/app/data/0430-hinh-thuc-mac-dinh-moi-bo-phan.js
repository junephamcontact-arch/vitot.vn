"use strict";
/* v2.201226.9 (June 20/12/2026): Hình thức mặc định là nơi đăng
   ký giờ làm mặc định cho TẤT CẢ bộ phận, không chỉ Sale.
   Lọc theo bộ phận, sửa hình thức + giờ (1–2 đoạn) lưu Neon qua
   att/staff-shifts; đăng ký theo ngày vẫn thắng mặc định, ngày
   chưa đăng ký lịch/chấm công dùng mặc định này. Ship là Đối tác
   không lịch/chấm công nên không nằm trong bảng. */
(function(){
  var DEPTS={sale:"Sale",kho:"Kho",vandon:"Vận đơn",
    thungan:"Thu ngân",ketoan:"Kế toán","ketoan-th":"Kế toán tổng hợp",
    ketoanth:"Kế toán tổng hợp",ketoannb:"Kế toán nội bộ",hcns:"HCNS",
    quantri:"Quản trị & Tối ưu",mkt:"MKT Ads",shopee:"Shopee",ship:"Ship"};
  var filter="all", cache={at:0,rows:null,loading:false};
  function normDept(d){
    d=String(d||"");
    if(d==="ketoan-th")return "ketoanth";
    return d;
  }
  function deptLabel(d){return DEPTS[d]||DEPTS[normDept(d)]||d;}
  function people(){
    var map={};
    (state.ktRoster||[]).concat(state.staffList||[]).forEach(function(p){
      if(!p||!p.name)return;
      var d=normDept(p.dept);
      if(!DEPTS[d])return;
      var k=d+"|"+p.name;
      if(!map[k])map[k]={name:p.name,dept:d,role:p.role||"",
        workTime:p.workTime||"",mode:p.mode||p.form||""};
      else{
        if(!map[k].role&&p.role)map[k].role=p.role;
        if(!map[k].workTime&&p.workTime)map[k].workTime=p.workTime;
        if(!map[k].mode&&(p.mode||p.form))map[k].mode=p.mode||p.form;
      }
    });
    /* Dòng máy chủ là chuẩn bộ phận/giờ mặc định. */
    (cache.rows||[]).forEach(function(r){
      if(!r||!r.name)return;
      var d=normDept(r.dept);
      if(!DEPTS[d])return;
      var k=d+"|"+r.name;
      if(!map[k])map[k]={name:r.name,dept:d,role:r.role||""};
      map[k].shift=r;
      if(r.role)map[k].role=r.role;
    });
    return Object.keys(map).map(function(k){return map[k];})
      .sort(function(a,b){
        return deptLabel(a.dept).localeCompare(deptLabel(b.dept),"vi")
          ||a.name.localeCompare(b.name,"vi");});
  }
  function shiftOf(p){
    if(p.shift)return p.shift;
    var rows=cache.rows||[];
    for(var i=0;i<rows.length;i++)
      if(rows[i].name===p.name&&normDept(rows[i].dept)===p.dept)
        return rows[i];
    return null;
  }
  var WORK_FORMS=["Online","Offline","Parttime","Partner"];
  function modeOf(p){
    var s=shiftOf(p);
    if(s&&s.defaultMode)return {online:"Online",office:"Offline",
      parttime:"Parttime",partner:"Partner"}[s.defaultMode]||"Offline";
    var m=(state.workForms||{})[p.name]||p.mode||"Offline";
    if(m==="Đối tác")m="Partner";
    if(p.dept==="ship"&&WORK_FORMS.indexOf(m)<0)m="Partner";
    return WORK_FORMS.indexOf(m)>=0?m:"Offline";
  }
  function modeTone(m){return m==="Online"?"blue":m==="Parttime"?"amber"
    :m==="Partner"?"purple":"green";}
  function hoursOf(p){
    if(modeOf(p)==="Partner")return "Không lịch · không chấm công";
    var s=shiftOf(p);
    if(s&&s.label)return s.label;
    if(p.workTime)return p.workTime;
    var sp=(state.salePeople||[]).filter(function(x){
      return x.name===p.name;})[0];
    return (sp&&sp.workHours)||"08:30–18:00";
  }
  function load(force){
    if(!window.vitotApiFetch
        ||!document.body.classList.contains("authed"))
      return Promise.resolve();
    if(cache.loading)return Promise.resolve();
    if(!force&&cache.rows&&Date.now()-cache.at<30000)
      return Promise.resolve();
    cache.loading=true;
    return window.vitotApiFetch("/api/legacy/att/staff-shifts?dept=all")
      .then(function(j){
        if(!j||!Array.isArray(j.rows))throw new Error("missing rows");
        cache={at:Date.now(),rows:j.rows,loading:false};
        if(document.querySelector("[data-vt-default-shift]")
            &&!document.querySelector("#scrim.on")
            &&typeof renderPreservingScroll==="function")
          renderPreservingScroll();
      }).catch(function(){cache.loading=false;cache.at=Date.now()-20000;});
  }
  function applyRow(row){
    if(!row||!row.name)return;
    cache.rows=cache.rows||[];
    var found=false;
    cache.rows=cache.rows.map(function(r){
      if(r.name===row.name
          &&normDept(r.dept)===normDept(row.dept||r.dept)){
        found=true;return Object.assign({},r,row);}
      return r;});
    if(!found)cache.rows.push(row);
    var mode={online:"Online",office:"Offline",parttime:"Parttime",partner:"Partner"}[row.defaultMode]||"Offline";
    state.workForms=state.workForms||{};
    state.workForms[row.name]=mode;
    (state.salePeople||[]).forEach(function(p){
      if(p.name===row.name){p.mode=mode;if(row.label)p.workHours=row.label;}});
    (state.staffList||[]).forEach(function(p){
      if(p.name===row.name){p.form=mode;if(row.label)p.workTime=row.label;}});
    (state.ktRoster||[]).forEach(function(p){
      if(p.name===row.name){p.mode=mode;if(row.label)p.workTime=row.label;}});
  }

  CUSTOM.modeTable=function(){
    load(false);
    var all=people();
    var present={};
    all.forEach(function(p){present[p.dept]=(present[p.dept]||0)+1;});
    if(filter!=="all"&&!present[filter])filter="all";
    var list=all.filter(function(p){
      return filter==="all"||p.dept===filter;});
    var chips=[["all","Tất cả bộ phận · "+all.length]]
      .concat(Object.keys(DEPTS).filter(function(d){return present[d];})
        .map(function(d){return [d,deptLabel(d)+" · "+present[d]];}))
      .map(function(f){
        return '<button type="button" class="fchip" data-default-dept="'
          +f[0]+'" aria-pressed="'+(filter===f[0])+'">'
          +esc(f[1])+"</button>";}).join("");
    var rows=list.map(function(p){
      var a=(typeof attOf==="function")?attOf(p.name)
        :{mode:"",in:""};
      var st=(typeof attStatus==="function")?attStatus(p.name)
        :["Chưa vào ca","amber"];
      var mode=modeOf(p),hours=hoursOf(p);
      return '<tr data-search="'+esc(p.name+" "+deptLabel(p.dept)+" "
          +(p.role||"")+" "+mode+" "+hours+" "+st[0])+'">'
        +dtNameCell("Nhân viên",p.name,
          deptLabel(p.dept)+(p.role?" · "+p.role:""))
        +dtCell("Bộ phận",pill(deptLabel(p.dept),"grey"),"dt-center")
        +dtCell("Mặc định",pill(mode,modeTone(mode)),
          "dt-center")
        +dtCell("Giờ mặc định",esc(hours),"dt-center")
        +dtCell("Hôm nay",a.mode?pill(a.mode==="Đối tác"?"Partner":a.mode,
            modeTone(a.mode==="Đối tác"?"Partner":a.mode))
          :"—","dt-center")
        +dtCell("Vào ca",a.in?esc(a.in):"Chưa vào ca",
          "dt-time"+(a.in?"":" muted"))
        +dtCell("Trạng thái",pill(st[0],st[1]),"dt-center")
        +dtActsCell([["Sửa giờ mặc định của "+p.name,
          "form:staff-default",p.dept+"|"+p.name,"tinted","edit","icon"]])
        +"</tr>";
    }).join("");
    var counts={};WORK_FORMS.forEach(function(f){counts[f]=0;});
    list.forEach(function(p){counts[modeOf(p)]++;});
    return '<div data-vt-default-shift="1">'
      +dtPanel("cal","green","Hình thức mặc định",
        pill(list.length+" nhân viên","grey"),
        '<div class="filter-row" role="group" '
        +'aria-label="Lọc hình thức mặc định theo bộ phận">'
        +chips+"</div>"
        +listSearchHTML("Tìm nhân viên…")
        +dtPagedWrap(dtTable("Bảng giờ làm mặc định mọi bộ phận",
          [["Nhân viên","dt-left"],["Bộ phận","dt-center"],
           ["Mặc định","dt-center"],["Giờ mặc định","dt-center"],
           ["Hôm nay","dt-center"],["Vào ca"],
           ["Trạng thái","dt-center"],["Thao tác"]],
          rows,
          '<tr>'+dtTotalName("Nhân viên",list.length,
            WORK_FORMS.map(function(f){return f+" "+counts[f];}).join(" · "))
          +dtCell("Bộ phận","—","dt-center")
          +dtCell("Mặc định","—","dt-center")
          +dtCell("Giờ mặc định","—","dt-center")
          +dtCell("Hôm nay","—","dt-center")
          +dtCell("Vào ca","—","dt-time muted")
          +dtCell("Trạng thái","—","dt-center")
          +dtCell("Thao tác","","dt-actions")+"</tr>"),
          "Chưa có nhân viên"))
      +"</div>";
  };

  document.addEventListener("click",function(ev){
    var b=ev.target.closest&&ev.target.closest("[data-default-dept]");
    if(!b)return;
    filter=b.getAttribute("data-default-dept")||"all";
    if(typeof renderPreservingScroll==="function")
      renderPreservingScroll();
  });

  FORMS["staff-default"]={
    t:"Sửa giờ làm mặc định",
    sub:"Hình thức tách khỏi ca · Ca sáng/Ca tối để trống nếu không làm ca đó · Parttime đăng ký giờ từng ngày · Partner không lịch/chấm công",
    fields:[
      ["mode","Hình thức mặc định","select",["Online","Offline","Parttime","Partner"]],
      ["in1","Ca sáng · giờ vào","time","08:30",""],
      ["out1","Ca sáng · giờ ra","time","12:00",""],
      ["in2","Ca tối · giờ vào","time","",""],
      ["out2","Ca tối · giờ ra","time","18:00",""]],
    done:function(v){
      return "Đã cập nhật giờ mặc định "+v.in1+"–"+v.out1
        +(v.in2?" · "+v.in2+"–"+v.out2:"")+" · "+v.mode;}};
  function findPerson(arg){
    var q=String(arg||""),parts=q.split("|");
    var list=people();
    return list.filter(function(p){
      return p.dept+"|"+p.name===q;})[0]
      ||list.filter(function(p){return p.name===parts[parts.length-1];})[0]
      ||null;
  }
  function preset(arg){
    var p=findPerson(arg);
    if(!p)return;
    var s=shiftOf(p),segs=(s&&s.segments)||[];
    if(!segs.length){
      var m=hoursOf(p).match(/(\d{1,2}:\d{2})\s*[–-]\s*(\d{1,2}:\d{2})/g)||[];
      segs=m.map(function(x){
        var t=x.match(/(\d{1,2}:\d{2})/g);
        return {in:t[0],out:t[1]};});
    }
    var vals={mode:modeOf(p),
      in1:(segs[0]&&segs[0].in)||"08:30",
      out1:(segs[0]&&segs[0].out)||"18:00",
      in2:(segs[1]&&segs[1].in)||"",
      out2:(segs[1]&&segs[1].out)||""};
    FORMS["staff-default"].sub="Giờ làm mặc định của "+p.name
      +" · "+deptLabel(p.dept)
      +" · đăng ký theo ngày thắng mặc định";
    FORMS["staff-default"].fields=
      FORMS["staff-default"].fields.map(function(fd){
        var c=fd.slice();
        if(fd[0]==="mode")c[4]=vals.mode;
        else c[3]=vals[fd[0]]||"";
        return c;});
  }
  var origAct=handleAct;
  handleAct=function(kind,arg,label,el){
    if(kind==="form:staff-default")preset(arg);
    return origAct(kind,arg,label,el);
  };
  var origSave=formSaveHook;
  formSaveHook=function(name,arg,v,photoState){
    if(name!=="staff-default")
      return origSave(name,arg,v,photoState);
    var p=findPerson(arg);
    if(!p){toast("err","Không tìm thấy nhân viên này");return "stop";}
    var segs=[];
    if(v.in1||v.out1){
      if(!v.in1||!v.out1){
        toast("err","Ca sáng cần đủ giờ vào và giờ ra");
        return "stop";}
      segs.push({in:v.in1,out:v.out1});
    }
    if(v.in2||v.out2){
      if(!v.in2||!v.out2){
        toast("err","Ca tối cần đủ giờ vào và giờ ra");
        return "stop";}
      segs.push({in:v.in2,out:v.out2});
    }
    if(!segs.length&&v.mode!=="Parttime"&&v.mode!=="Partner"){
      toast("err","Online/Offline cần giờ Ca sáng hoặc Ca tối");
      return "stop";}
    var mins=function(x){
      var t=String(x||"").match(/^(\d{1,2}):(\d{2})$/);
      return t?Number(t[1])*60+Number(t[2]):-1;};
    if(segs.some(function(s){return mins(s.in)<0||mins(s.out)<=mins(s.in);})
        ||(segs[1]&&mins(segs[1].in)<mins(segs[0].out))){
      toast("err","Giờ mặc định chưa đúng: giờ vào phải trước giờ ra, Ca tối sau Ca sáng");
      return "stop";}
    var mode={Online:"online",Offline:"office",Parttime:"parttime",Partner:"partner"}[v.mode]||"office";
    window.vitotApiFetch("/api/legacy/att/staff-shifts",
      {name:p.name,segments:segs,defaultMode:mode})
      .then(function(j){
        var row=(j&&j.row)||{name:p.name,dept:p.dept,
          segments:segs,defaultMode:mode,
          label:segs.length?segs.map(function(s){
            return s.in+"–"+s.out;}).join(" · ")
            :(v.mode==="Partner"?"Không lịch · không chấm công"
              :"Đăng ký giờ từng ngày")};
        if(!row.dept)row.dept=p.dept;
        applyRow(row);
        toast("ok","Đã lưu giờ mặc định của "+p.name+" · "
          +row.label+" · "+v.mode);
        if(typeof renderPreservingScroll==="function")
          renderPreservingScroll();
      }).catch(function(err){
        toast("err","Chưa lưu được giờ mặc định của "+p.name+": "
          +((err&&err.message)||err));
      });
    return "stop";
  };
  window.vitotReloadDefaultShifts=function(){return load(true);};
})();
