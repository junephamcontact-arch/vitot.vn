"use strict";
/* v6.311226.21 (June 31/12/2026): chuẩn lọc lịch toàn app.
   Một component chung bọc các nhóm chip/select kỳ sẵn có:
   nút kỳ hiện tại (không so sánh kỳ trước), lịch 2 tháng PC /
   1 tháng Mobile, preset chuẩn, ô từ ngày → đến ngày,
   Mặc định, Đóng/Áp dụng. Logic lọc từng màn giữ nguyên:
   Áp dụng bấm đúng chip/select/ô ngày gốc.
   Không đụng Ship/Vận đơn/Thu ngân đã khóa.
   v20 sửa gốc lặp nút: khóa duy nhất theo màn+nhóm lọc,
   dọn nút trùng cũ, delta/render không sinh thêm nút.
   v21 (June 18:57): lọc ngày LUÔN cạnh phải cố định, cùng
   hàng tab (tab trái — lịch phải) dù hàng tab nằm trước hay
   sau nhóm chip ngày (Lịch sử phiếu); màn không tab thì nút
   ở cuối phải hàng lọc; không hàng riêng, không trùng.
   v6.010127.49 (June 01/01/2027): ngày đơn Marketing
   (Ngày báo cáo/Ngày điền/chọn ngày trong tuần) cũng dùng
   lịch chuẩn này; mọi lịch dồn sát lề phải thanh tab cố
   định, nút thao tác cạnh lịch ở phía trái lịch.
   v6.020127.79 (June duyệt 08:47 02/01/2027): nhận diện nút
   lịch đã dời lên thanh cố định theo khóa màn+nhóm lọc, giữ
   nguyên node không xóa/tạo lại gây click không hoàn thành;
   điền Từ/Đến cùng lúc rồi mới phát sự kiện áp dụng kỳ. */
(function(){
  if(window.__vtDateFilter) return;
  window.__vtDateFilter=true;

  /* ---------- ngày thuần (Asia/Bangkok) ---------- */
  function todayKey(){
    try{
      return new Intl.DateTimeFormat("en-CA",{
        timeZone:"Asia/Bangkok",year:"numeric",
        month:"2-digit",day:"2-digit"}).format(new Date());
    }catch(e){
      var d=new Date();
      return d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());
    }
  }
  function pad(n){return (n<10?"0":"")+n;}
  function parseKey(k){
    var p=String(k||"").split("-");
    if(p.length!==3) return null;
    var d=new Date(Date.UTC(+p[0],+p[1]-1,+p[2]));
    return isNaN(d)?null:d;
  }
  function keyOf(d){
    return d.getUTCFullYear()+"-"+pad(d.getUTCMonth()+1)
      +"-"+pad(d.getUTCDate());
  }
  function shift(k,n){
    var d=parseKey(k); if(!d) return k;
    d.setUTCDate(d.getUTCDate()+n); return keyOf(d);
  }
  function dmy(k){
    var p=String(k||"").split("-");
    return p.length===3?p[2]+"/"+p[1]+"/"+p[0]:String(k||"");
  }
  function parseDmy(s){
    var m=String(s||"").trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    if(!m) return "";
    var k=m[3]+"-"+pad(+m[2])+"-"+pad(+m[1]);
    return keyOf(parseKey(k))===k?k:"";
  }
  function rangeLabel(from,to){
    if(!from||!to) return "Tùy chọn";
    return from===to?dmy(from):dmy(from)+" → "+dmy(to);
  }
  function presetRange(key,today){
    today=today||todayKey();
    var d=parseKey(today),y=d.getUTCFullYear(),mo=d.getUTCMonth();
    switch(key){
      case "today": return [today,today];
      case "yesterday": return [shift(today,-1),shift(today,-1)];
      case "7d": return [shift(today,-6),today];
      case "30d": return [shift(today,-29),today];
      case "90d": return [shift(today,-89),today];
      case "lastMonth":
        return [keyOf(new Date(Date.UTC(y,mo-1,1))),
                keyOf(new Date(Date.UTC(y,mo,0)))];
      case "weekToDate": /* tuần bắt đầu thứ Hai */
        return [shift(today,-((d.getUTCDay()+6)%7)),today];
      case "monthToDate": case "month":
        return [keyOf(new Date(Date.UTC(y,mo,1))),today];
      default: return [today,today];
    }
  }
  var PRESETS=[
    ["today","Hôm nay"],["yesterday","Hôm qua"],
    ["7d","7 ngày qua"],["30d","30 ngày qua"],
    ["90d","90 ngày qua"],["lastMonth","Tháng trước"],
    ["weekToDate","Đầu tuần đến nay"],
    ["monthToDate","Đầu tháng đến nay"]];
  window.VitotDateFilter={presets:PRESETS,presetRange:presetRange,
    rangeLabel:rangeLabel,todayKey:todayKey};

  /* ---------- nhận diện nhóm lọc gốc ---------- */
  var VALUES={today:1,yesterday:1,"7d":1,days7:1,week:1,
    month:1,custom:1,all:1};
  var registry={},groupByKey={},seq=0,defaults={};
  function screenKey(){
    try{return (state.dept||"")+":"+(state.screen||"");}
    catch(e){return "";}
  }
  function activeValue(chips){
    for(var i=0;i<chips.length;i++){
      var c=chips[i];
      if(c.getAttribute("aria-pressed")==="true"
        ||/\b(on|active|primary)\b/.test(c.className))
        return c;
    }
    return chips[0];
  }
  function chipValue(attr,chip){
    return chip.getAttribute(attr)
      ||chip.getAttribute("data-arg")||"";
  }
  function mapValue(v){
    return v==="days7"||v==="week"?"7d":v;
  }
  function findDateInputs(scope){
    var root=scope||document.getElementById("content")||document;
    var inputs=Array.prototype.slice.call(
      root.querySelectorAll("input[type=date]"))
      .filter(function(i){return !i.closest(".vt-df-pop");});
    var from=null,to=null;
    inputs.forEach(function(i){
      var tag=(i.id+" "+(i.getAttribute("data-vt479-filter")||"")
        +" "+(i.getAttribute("name")||"")).toLowerCase();
      if(!from&&/from|tu|start/.test(tag)) from=i;
      else if(!to&&/to|den|end/.test(tag)) to=i;
    });
    if(!from&&inputs[0]) from=inputs[0];
    if(!to&&inputs[1]) to=inputs[1];
    return {from:from,to:to};
  }
  function currentRange(group){
    if(group.type==="single"){
      var inp=document.getElementById(group.inputId);
      var val=(inp&&inp.value)||todayKey();
      return [val,val];
    }
    var v=group.value;
    if(v==="custom"){
      var di=findDateInputs(group.scopeEl);
      if(di.from&&di.from.value&&di.to&&di.to.value)
        return [di.from.value,di.to.value];
      return presetRange("today");
    }
    if(v==="all") return null;
    return presetRange(mapValue(v));
  }
  function triggerHTML(group){
    var r=currentRange(group);
    var label=group.value==="custom"&&r
      ?rangeLabel(r[0],r[1]):group.label;
    var h='<span class="vt-df-wrap" data-vt-df="'+group.id+'">'
      +'<button type="button" class="vt-df-btn" data-vt-df-open="'
      +group.id+'" aria-haspopup="dialog">'
      +'<span class="vt-df-ico" aria-hidden="true">📅</span>'
      +'<span>'+(group.prefix?group.prefix+" ":"")+label+'</span></button>';
    return h+"</span>";
  }
  /* June 31/12: màn có tab lọc thì tab trái, lịch phải cùng
     hàng — hàng tab có thể nằm TRƯỚC (Phiếu cân) hoặc SAU
     (Lịch sử phiếu) nhóm chip ngày, nên tìm cả hai phía,
     gần nhất trước, trong cùng khối lọc. */
  function tabRowOf(el){
    if(!el||!el.getAttribute) return null;
    if(el.getAttribute("role")==="tablist") return el;
    if(!el.querySelector) return null;
    var t=el.querySelector('[role="tablist"]');
    /* chỉ nhận tablist là con trực tiếp của khối anh em
       (vt-weigh-filter) để không kéo nút sang panel khác */
    return t&&t.parentElement===el?t:null;
  }
  function findTabRow(anchorEl){
    var node=anchorEl;
    for(var i=0;i<5&&node;i++){
      var prev=node.previousElementSibling;
      var next=node.nextElementSibling;
      for(var d=0;d<3&&(prev||next);d++){
        var hit=tabRowOf(prev)||tabRowOf(next);
        if(hit) return hit;
        prev=prev&&prev.previousElementSibling;
        next=next&&next.nextElementSibling;
      }
      if(node.id==="content") break;
      node=node.parentElement;
    }
    return null;
  }
  /* Hàng lọc gốc chỉ còn chip/ô ngày đã ẩn thì thu gọn hẳn,
     không để hàng trống riêng phía trên tab. */
  function collapseEmpty(anchorEl){
    var node=anchorEl&&anchorEl.parentElement;
    for(var i=0;i<3&&node&&node.id!=="content";i++){
      if(node.querySelector(".vt-df-wrap")) break;
      var visible=false;
      Array.prototype.forEach.call(node.children,function(c){
        if(c.classList.contains("vt-df-hidden")
          ||c.hasAttribute("hidden")) return;
        if((c.textContent||"").trim()
          ||c.querySelector("input,select,button,img"))
          visible=true;
      });
      if(visible) break;
      node.classList.add("vt-df-hidden");
      node=node.parentElement;
    }
  }
  function keepDateWrapsLast(slot){
    var wraps=Array.prototype.slice.call(
      slot.querySelectorAll(":scope > .vt-df-wrap"));
    if(!wraps.length) return;
    var children=Array.prototype.slice.call(slot.children);
    var suffix=children.slice(children.length-wraps.length);
    var ordered=suffix.length===wraps.length
      &&suffix.every(function(el,i){return el===wraps[i];});
    if(ordered) return;
    wraps.forEach(function(w){slot.appendChild(w);});
  }
  function placeWrap(wrap,anchorEl,hostEl){
    var fixedBar=anchorEl&&anchorEl.closest
      ?anchorEl.closest(".vt-fixed-tabbar"):null;
    /* Nút thật đã được 0491 dời lên thanh cố định: giữ nguyên
       node tại đó, không kéo về nội dung rồi dời lại. */
    if(!fixedBar&&wrap.closest
        &&wrap.closest(".vt-fixed-tabbar-slot"))
      fixedBar=wrap.closest(".vt-fixed-tabbar");
    /* Chấm công: lịch sử của tôi nằm trong panel, lịch chuẩn
       phải lên góc phải thanh cố định của màn (June 22:32). */
    if(!fixedBar&&anchorEl&&anchorEl.closest
      &&anchorEl.closest("#vtAttHistPanel"))
      fixedBar=document.querySelector(
        ".vt-fixed-tabbar-slot .vt-fixed-tabbar");
    if(fixedBar){
      var slot=fixedBar.querySelector(":scope > .vt-tabbar-right");
      if(!slot){
        slot=document.createElement("div");
        slot.className="vt-tabbar-right";
        fixedBar.appendChild(slot);
      }
      if(wrap.parentElement!==slot)slot.appendChild(wrap);
      /* Lịch luôn cuối cùng = sát lề phải; nút thao tác
         (Điền báo cáo) nằm cạnh lịch phía trái. Đã đúng thứ
         tự thì không append lại, tránh thay/di chuyển node. */
      keepDateWrapsLast(slot);
      collapseEmpty(anchorEl);
      return;
    }
    var tabRow=findTabRow(anchorEl);
    if(tabRow){
      tabRow.classList.add("vt-df-tabrow");
      if(wrap.parentElement!==tabRow
        ||tabRow.lastElementChild!==wrap)
        tabRow.appendChild(wrap);
    }else if(hostEl){
      hostEl.classList.add("vt-df-host");
      if(wrap.parentElement!==hostEl
        ||hostEl.lastElementChild!==wrap)
        hostEl.appendChild(wrap);
    }
    collapseEmpty(anchorEl);
  }
  function mount(group,anchorEl,hostEl){
    document.querySelectorAll(
      '[data-vt-df="'+group.id+'"],'
      +'[data-vt-df-key="'+group.key+'"]')
      .forEach(function(old){old.remove();});
    var tmp=document.createElement("div");
    tmp.innerHTML=triggerHTML(group);
    var wrap=tmp.firstChild;
    wrap.setAttribute("data-vt-df-key",group.key);
    wrap.setAttribute("data-vt-df-attr",group.attr);
    placeWrap(wrap,anchorEl,
      hostEl||(anchorEl&&anchorEl.parentElement));
    group.triggerEl=wrap;
  }
  function register(group){
    var key=screenKey()+"|"+group.attr+"|"
      +(group.values||[]).join(",");
    if(!(key in defaults)) defaults[key]=group.value;
    group.key=key;
    group.defaultValue=defaults[key];
    var old=groupByKey[key];
    if(old){
      group.id=old.id;
      Object.assign(old,group);
      registry[old.id]=old;
      return old;
    }
    group.id="df"+(++seq);
    registry[group.id]=group;
    groupByKey[key]=group;
    return group;
  }
  function cleanupDuplicates(){
    var seen={};
    document.querySelectorAll(
      "#content .vt-df-wrap,.vt-fixed-tabbar-slot .vt-df-wrap")
      .forEach(function(wrap){
        var host=wrap.closest('[role="tablist"]')
          ||wrap.parentElement;
        var key=wrap.getAttribute("data-vt-df-key")
          ||((host?host.className:"")+"|"
            +(wrap.textContent||"").trim());
        if(seen[key]) wrap.remove();
        else seen[key]=wrap;
      });
  }
  function existingWrap(anchorEl,parent,attr,values){
    var tabRow=findTabRow(anchorEl);
    var slot=document.querySelector(".vt-fixed-tabbar-slot");
    var key=attr?screenKey()+"|"+attr+"|"
      +(values||[]).join(","):"";
    var byKey=null,byAttr=null;
    document.querySelectorAll(
      "#content .vt-df-wrap,.vt-fixed-tabbar-slot .vt-df-wrap")
      .forEach(function(wrap){
        if(key&&wrap.getAttribute("data-vt-df-key")===key)
          byKey=wrap;
        else if(attr&&slot&&slot.contains(wrap)
            &&wrap.getAttribute("data-vt-df-attr")===attr)
          byAttr=wrap;
      });
    return byKey
      ||(tabRow&&tabRow.querySelector(".vt-df-wrap"))
      ||(parent&&parent.querySelector(".vt-df-wrap"))
      ||byAttr
      ||(anchorEl&&anchorEl.closest
        &&anchorEl.closest("#vtAttHistPanel")&&slot
        ?slot.querySelector(
          '.vt-df-wrap[data-vt-df-attr="data-att-history-period"]')
        :null)
      ||null;
  }
  function updateExisting(wrap,fields,anchorEl,hostEl){
    if(!wrap) return;
    var group=registry[wrap.getAttribute("data-vt-df")];
    if(group){
      Object.assign(group,fields);
      if(group.key) wrap.setAttribute(
        "data-vt-df-key",group.key);
    }
    /* delta/render lại: nút cũ sai hàng thì dời về đúng
       hàng tab cạnh phải, không sinh nút mới. */
    if(anchorEl) placeWrap(wrap,anchorEl,hostEl);
    refreshWrap(wrap,fields.label);
  }
  function refreshWrap(wrap,label){
    if(!wrap) return;
    var span=wrap.querySelector(".vt-df-btn span:last-child");
    if(span&&label){
      var g=registry[wrap.getAttribute("data-vt-df")];
      span.textContent=(g&&g.prefix?g.prefix+" ":"")+label;
    }
  }
  function enhanceChips(){
    var content=document.getElementById("content");
    if(!content) return;
    var groups={};
    /* Chip kỳ có thể đã dời lên thanh cố định (Sale 0497):
       quét cả slot thanh, không chỉ #content. */
    var scanRoots=[content];
    var slotEl=document.querySelector(".vt-fixed-tabbar-slot");
    if(slotEl)scanRoots.push(slotEl);
    var scanBtns=[];
    scanRoots.forEach(function(root){
      root.querySelectorAll("button").forEach(function(b){
        if(scanBtns.indexOf(b)<0)scanBtns.push(b);});
    });
    scanBtns.forEach(function(btn){
      if(btn.closest(".vt-df-pop,.vt-df-wrap")) return;
      for(var i=0;i<btn.attributes.length;i++){
        var a=btn.attributes[i];
        if(!/^data-.*(period|range)$/.test(a.name)) continue;
        if(a.name==="data-ship-period") return; /* Ship khóa */
        if(!VALUES[a.value]) continue;
        var parent=btn.parentElement;
        if(!parent) continue;
        var gk=a.name+"|"+(parent.className||"");
        /* nhóm theo cha trực tiếp */
        var list=groups[gk]||(groups[gk]=[]);
        var found=null;
        list.forEach(function(g){
          if(g.parent===parent) found=g;});
        if(!found){
          found={attr:a.name,parent:parent,chips:[]};
          list.push(found);
        }
        found.chips.push(btn);
      }
      /* Shopee: data-act=data-period data-arg=... */
      if(btn.getAttribute("data-act")==="data-period"
        &&VALUES[btn.getAttribute("data-arg")||""]){
        var p2=btn.parentElement;
        var list2=groups["data-act|"]||(groups["data-act|"]=[]);
        var f2=null;
        list2.forEach(function(g){if(g.parent===p2)f2=g;});
        if(!f2){f2={attr:"data-act",parent:p2,chips:[]};
          list2.push(f2);}
        f2.chips.push(btn);
      }
    });
    Object.keys(groups).forEach(function(gk){
      groups[gk].forEach(function(g){
        if(g.chips.length<3) return;
        var values=g.chips.map(function(c){
          return chipValue(g.attr,c);});
        if(values.indexOf("today")<0) return;
        var act=activeValue(g.chips);
        var existed=existingWrap(g.chips[0],g.parent,g.attr,values);
        if(existed){
          g.chips.forEach(function(c){
            c.classList.add("vt-df-hidden");});
          updateExisting(existed,{
            type:"chips",attr:g.attr,parent:g.parent,
            scopeEl:g.parent.closest(
              ".panel,.sm-card,.screen,section")
              ||g.parent.parentElement,
            value:chipValue(g.attr,act),
            label:(act.textContent||"").trim(),
            values:values,triggerEl:existed},
            g.chips[0],g.parent);
          return;
        }
        var group=register({
          type:"chips",attr:g.attr,parent:g.parent,
          scopeEl:g.parent.closest(".panel,.sm-card,.screen,section")
            ||g.parent.parentElement,
          value:chipValue(g.attr,act),
          label:(act.textContent||"").trim(),
          values:values
        });
        g.chips.forEach(function(c){
          c.classList.add("vt-df-hidden");});
        var di=findDateInputs(group.scopeEl);
        [di.from,di.to].forEach(function(inp){
          if(inp){
            inp.classList.add("vt-df-hidden");
            var lb=inp.closest("label");
            if(lb) lb.classList.add("vt-df-hidden");
          }});
        mount(group,g.chips[0]);
      });
    });
  }
  function enhanceSelects(){
    var content=document.getElementById("content");
    if(!content) return;
    content.querySelectorAll("select").forEach(function(sel){
      var vals=Array.prototype.map.call(sel.options,
        function(o){return o.value;});
      if(vals.indexOf("today")<0||vals.indexOf("custom")<0)
        return;
      var label=sel.closest("label")||sel;
      var holder=label.parentElement;
      if(!holder) return;
      var selAttr="select:"+(sel.getAttribute(
        "data-vt479-filter")||sel.id||"period");
      var existedSel=existingWrap(label,holder,selAttr,vals);
      if(existedSel){
        label.classList.add("vt-df-hidden");
        updateExisting(existedSel,{
          type:"select",selectEl:sel,
          scopeEl:sel.closest(".panel,.screen,section")||holder,
          value:sel.value,
          label:sel.options[sel.selectedIndex]
            ?sel.options[sel.selectedIndex].text:"",
          values:vals,triggerEl:existedSel},label,holder);
        return;
      }
      var group=register({
        type:"select",attr:selAttr,
        selectEl:sel,
        scopeEl:sel.closest(".panel,.screen,section")||holder,
        value:sel.value,
        label:sel.options[sel.selectedIndex]
          ?sel.options[sel.selectedIndex].text:"Hôm nay",
        values:vals
      });
      label.classList.add("vt-df-hidden");
      var di=findDateInputs(group.scopeEl);
      [di.from,di.to].forEach(function(inp){
        if(inp){
          var lb=inp.closest("label");
          (lb||inp).classList.add("vt-df-hidden");
        }});
      mount(group,label);
    });
  }
  function enhanceMarketing(){
    var specs=[
      {attr:"mkt483",type:"pair",prefix:"Kỳ"},
      {attr:"mkt483Date",type:"single",inputId:"mkt483Date",
       prefix:"Ngày"},
      {attr:"mkt483WeekDate",type:"single",
       inputId:"mkt483WeekDate",prefix:"Ngày trong tuần"}];
    specs.forEach(function(spec){
      var from=document.getElementById("mkt483From");
      var to=document.getElementById("mkt483To");
      var single=spec.inputId
        ?document.getElementById(spec.inputId):null;
      if(spec.type==="pair"&&(!from||!to))return;
      if(spec.type==="single"&&!single)return;
      var anchor=spec.type==="pair"?from:single;
      var host=anchor.closest(
        ".vt-tabbar-right,.mkt483-bar")
        ||anchor.parentElement;
      var label=spec.type==="pair"
        ?rangeLabel(from.value,to.value):dmy(single.value);
      var existed=document.querySelector(
        '#content .vt-df-wrap[data-vt-df-attr="'
        +spec.attr+'"],.vt-fixed-tabbar-slot '
        +'.vt-df-wrap[data-vt-df-attr="'+spec.attr+'"]');
      var inputs=spec.type==="pair"?[from,to]:[single];
      inputs.forEach(function(inp){
        var lb=inp.closest("label");
        (lb||inp).classList.add("vt-df-hidden");
      });
      var fields={type:spec.type,attr:spec.attr,
        inputId:spec.inputId,prefix:spec.prefix,
        scopeEl:host,value:"custom",label:label,
        values:["custom"]};
      if(existed){
        fields.triggerEl=existed;
        updateExisting(existed,fields,anchor,host);
        return;
      }
      var group=register(fields);
      mount(group,anchor,host);
    });
  }
  function enhance(){
    try{cleanupDuplicates();
      enhanceChips();enhanceSelects();enhanceMarketing();
      cleanupDuplicates();}
    catch(e){}
  }
  var scheduled=false;
  function schedule(){
    if(scheduled) return;
    scheduled=true;
    var run=function(){scheduled=false;enhance();};
    if(window.requestAnimationFrame)
      window.requestAnimationFrame(run);
    else setTimeout(run,0);
  }

  /* ---------- lịch chọn kỳ ---------- */
  var pop=null,openGroup=null,selFrom="",selTo="",
      viewY=0,viewM=0,pickStep=0;
  function monthHTML(y,m){
    var first=new Date(Date.UTC(y,m,1));
    var startOff=(first.getUTCDay()+6)%7;
    var days=new Date(Date.UTC(y,m+1,0)).getUTCDate();
    var today=todayKey();
    var h='<div class="vt-df-month"><div class="vt-df-mtitle">'
      +"Th "+pad(m+1)+" "+y+'</div><div class="vt-df-grid">'
      +["T2","T3","T4","T5","T6","T7","CN"].map(function(x){
        return '<span class="vt-df-dow">'+x+"</span>";}).join("");
    for(var i=0;i<startOff;i++)
      h+='<span class="vt-df-day vt-df-empty"></span>';
    for(var d=1;d<=days;d++){
      var k=y+"-"+pad(m+1)+"-"+pad(d);
      var cls="vt-df-day"
        +(k===today?" vt-df-today":"")
        +(selFrom&&selTo&&k>selFrom&&k<selTo?" vt-df-in":"")
        +(k===selFrom||k===selTo?" vt-df-sel":"");
      h+='<button type="button" class="'+cls
        +'" data-vt-df-day="'+k+'">'+d+"</button>";
    }
    return h+"</div></div>";
  }
  function supported(group,presetKey){
    if(group.type==="pair"||group.type==="single") return true;
    if(group.values.indexOf("custom")>=0) return true;
    var v=presetKey==="7d"
      ?(group.values.indexOf("7d")>=0?"7d"
        :group.values.indexOf("days7")>=0?"days7":"week")
      :presetKey;
    return group.values.indexOf(v)>=0;
  }
  function renderPop(){
    if(!pop||!openGroup) return;
    var next=new Date(Date.UTC(viewY,viewM+1,1));
    pop.innerHTML=
      '<div class="vt-df-presets">'
      +(openGroup.type==="single"
        ?PRESETS.slice(0,2):PRESETS).map(function(p){
        var r=presetRange(p[0]);
        var on=r[0]===selFrom&&r[1]===selTo;
        var dis=supported(openGroup,p[0])?"":" disabled"
          +' title="Màn này chưa hỗ trợ kỳ này"';
        return '<button type="button" class="vt-df-preset'
          +(on?" on":"")+'" data-vt-df-preset="'+p[0]+'"'
          +dis+">"+p[1]+"</button>";
      }).join("")
      +'</div><div class="vt-df-main">'
      +'<div class="vt-df-inputs">'
      +'<input class="vt-df-input" data-vt-df-from '
      +'value="'+dmy(selFrom)+'" inputmode="numeric" '
      +'aria-label="Từ ngày">'
      +(openGroup.type==="single"?""
        :'<span class="vt-df-arrow">→</span>'
        +'<input class="vt-df-input" data-vt-df-to '
        +'value="'+dmy(selTo)+'" inputmode="numeric" '
        +'aria-label="Đến ngày">')
      +'<button type="button" class="vt-df-clear" '
      +'data-vt-df-clear aria-label="Xóa chọn">×</button></div>'
      +'<div class="vt-df-nav">'
      +'<button type="button" data-vt-df-nav="-1" '
      +'aria-label="Tháng trước">‹‹</button>'
      +'<button type="button" data-vt-df-nav="1" '
      +'aria-label="Tháng sau">››</button></div>'
      +'<div class="vt-df-months">'
      +monthHTML(viewY,viewM)
      +monthHTML(next.getUTCFullYear(),next.getUTCMonth())
      +'</div><div class="vt-df-foot">'
      +'<button type="button" class="vt-df-default" '
      +'data-vt-df-default>Mặc định ▾</button>'
      +'<span class="vt-df-foot-btns">'
      +'<button type="button" class="btn gray sm" '
      +'data-vt-df-close>Đóng</button>'
      +'<button type="button" class="btn primary sm" '
      +'data-vt-df-apply>Áp dụng</button>'
      +"</span></div></div>";
  }
  function openPop(group,anchor){
    closePop();
    openGroup=group;
    var r=currentRange(group)||presetRange("today");
    selFrom=r[0];selTo=r[1];pickStep=0;
    var d=parseKey(selFrom)||parseKey(todayKey());
    viewY=d.getUTCFullYear();viewM=d.getUTCMonth();
    pop=document.createElement("div");
    pop.className="vt-df-pop";
    pop.setAttribute("role","dialog");
    pop.setAttribute("aria-label","Chọn kỳ lọc");
    document.body.appendChild(pop);
    renderPop();
    var rect=anchor.getBoundingClientRect();
    var w=pop.offsetWidth,h=pop.offsetHeight;
    var left=Math.min(rect.left,
      window.innerWidth-w-12);
    var top=rect.bottom+6;
    if(top+h>window.innerHeight-8)
      top=Math.max(8,rect.top-h-6);
    pop.style.left=Math.max(8,left)+"px";
    pop.style.top=top+"px";
  }
  function closePop(){
    if(pop) pop.remove();
    pop=null;openGroup=null;
  }
  function setInput(inp,value){
    if(!inp) return;
    inp.value=value;
    inp.dispatchEvent(new Event("input",{bubbles:true}));
    inp.dispatchEvent(new Event("change",{bubbles:true}));
  }
  function setInputPair(fromInp,from,toInp,to){
    if(!fromInp||!toInp) return false;
    /* Gán cả hai trước khi phát sự kiện: handler đọc cặp ngày
       không thấy khoảng trung gian sai/giới hạn 31 ngày. */
    fromInp.value=from;
    toInp.value=to;
    [fromInp,toInp].forEach(function(inp){
      inp.dispatchEvent(new Event("input",{bubbles:true}));
      inp.dispatchEvent(new Event("change",{bubbles:true}));
    });
    return true;
  }
  function applyCustom(group,from,to,attempt){
    attempt=attempt||0;
    var scope=group.scopeEl&&document.contains(group.scopeEl)
      ?group.scopeEl:document.getElementById("content");
    var di=findDateInputs(scope);
    if(group.type==="single"){
      setInput(document.getElementById(group.inputId),from);
      setTimeout(schedule,60);
      return;
    }
    if(group.type==="pair"){
      if(setInputPair(document.getElementById("mkt483From"),from,
          document.getElementById("mkt483To"),to))
        setTimeout(schedule,60);
      else if(attempt<10)
        setTimeout(function(){
          applyCustom(group,from,to,attempt+1);},80);
      return;
    }
    if(di.from&&di.to){
      setInputPair(di.from,from,di.to,to);
      setTimeout(schedule,60);
    }else if(attempt<10){
      setTimeout(function(){
        applyCustom(group,from,to,attempt+1);},80);
    }
  }
  function applyGroup(group,presetKey,from,to){
    if(group.type==="single"||group.type==="pair"){
      applyCustom(group,from,to);return;
    }
    var direct=null;
    if(presetKey==="today"||presetKey==="yesterday"
      ||presetKey==="monthToDate")
      direct=presetKey==="monthToDate"?"month":presetKey;
    else if(presetKey==="7d")
      direct=group.values.indexOf("7d")>=0?"7d"
        :group.values.indexOf("days7")>=0?"days7":"week";
    if(direct&&group.values.indexOf(direct)<0) direct=null;
    if(group.type==="select"){
      var sel=group.selectEl;
      if(!sel||!document.contains(sel))
        sel=document.querySelector(
          'select[data-vt479-filter="period"]');
      if(!sel) return;
      sel.value=direct||"custom";
      sel.dispatchEvent(new Event("change",{bubbles:true}));
      if(!direct)
        setTimeout(function(){
          applyCustom(group,from,to);},80);
      return;
    }
    var target=direct||"custom";
    var chip=null;
    var content=document.getElementById("content");
    if(content){
      var sel2=group.attr==="data-act"
        ?'[data-act="data-period"][data-arg="'+target+'"]'
        :"["+group.attr+'="'+target+'"]';
      chip=content.querySelector(sel2);
    }
    if(chip) chip.click();
    if(!direct)
      setTimeout(function(){
        applyCustom(group,from,to);},80);
  }
  document.addEventListener("click",function(e){
    var openBtn=e.target.closest
      &&e.target.closest("[data-vt-df-open]");
    if(openBtn){
      var g=registry[openBtn.getAttribute("data-vt-df-open")];
      if(g){e.preventDefault();openPop(g,openBtn);}
      return;
    }
    if(!pop) return;
    if(!e.target.closest(".vt-df-pop")){closePop();return;}
    var preset=e.target.closest("[data-vt-df-preset]");
    if(preset&&!preset.disabled){
      var r=presetRange(
        preset.getAttribute("data-vt-df-preset"));
      selFrom=r[0];selTo=r[1];pickStep=0;
      var d=parseKey(selFrom);
      viewY=d.getUTCFullYear();viewM=d.getUTCMonth();
      renderPop();return;
    }
    var day=e.target.closest("[data-vt-df-day]");
    if(day){
      var k=day.getAttribute("data-vt-df-day");
      if(openGroup.type==="single"){
        selFrom=k;selTo=k;pickStep=0;
      }else if(pickStep===0){selFrom=k;selTo=k;pickStep=1;}
      else{
        if(k<selFrom){selTo=selFrom;selFrom=k;}
        else selTo=k;
        pickStep=0;
      }
      renderPop();return;
    }
    var nav=e.target.closest("[data-vt-df-nav]");
    if(nav){
      var nd=new Date(Date.UTC(viewY,
        viewM+ +nav.getAttribute("data-vt-df-nav"),1));
      viewY=nd.getUTCFullYear();viewM=nd.getUTCMonth();
      renderPop();return;
    }
    if(e.target.closest("[data-vt-df-clear]")){
      selFrom="";selTo="";pickStep=0;renderPop();return;
    }
    if(e.target.closest("[data-vt-df-default]")){
      var dv=openGroup.defaultValue||"today";
      var dr=dv==="all"?presetRange("today")
        :presetRange(mapValue(dv)==="custom"
          ?"today":mapValue(dv));
      selFrom=dr[0];selTo=dr[1];
      var dd=parseKey(selFrom);
      viewY=dd.getUTCFullYear();viewM=dd.getUTCMonth();
      renderPop();return;
    }
    if(e.target.closest("[data-vt-df-close]")){
      closePop();return;
    }
    if(e.target.closest("[data-vt-df-apply]")){
      var fromIn=pop.querySelector("[data-vt-df-from]");
      var toIn=pop.querySelector("[data-vt-df-to]");
      var f=parseDmy(fromIn.value)||selFrom;
      var t=toIn?(parseDmy(toIn.value)||selTo):f;
      if(!f||!t) return;
      if(f>t){var tmp=f;f=t;t=tmp;}
      var presetKey=null;
      PRESETS.forEach(function(p){
        var r2=presetRange(p[0]);
        if(r2[0]===f&&r2[1]===t) presetKey=p[0];
      });
      var group=openGroup;
      closePop();
      applyGroup(group,presetKey,f,t);
      setTimeout(schedule,120);
      setTimeout(schedule,400);
    }
  },true);
  document.addEventListener("keydown",function(e){
    if(e.key==="Escape"&&pop) closePop();
  });
  window.addEventListener("resize",function(){
    if(pop) closePop();
  });

  var content=document.getElementById("content");
  if(content&&window.MutationObserver){
    new MutationObserver(schedule).observe(content,{
      childList:true,subtree:true});
  }
  document.addEventListener("click",function(){
    setTimeout(schedule,0);
    setTimeout(schedule,150);
  },true);
  schedule();
})();
