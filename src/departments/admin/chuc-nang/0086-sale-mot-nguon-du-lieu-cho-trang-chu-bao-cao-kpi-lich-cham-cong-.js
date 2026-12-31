"use strict";
function restoreFormDrafts(drafts){
  if(!drafts||!drafts.length) return;
  var bySig={};
  formControlList().forEach(function(el){
    var sig=formControlSignature(el);
    (bySig[sig]=bySig[sig]||[]).push(el);
  });
  drafts.forEach(function(d){
    var el=(bySig[d.sig]||[])[d.occ];
    if(!el) return;
    if(JSON.stringify(formBaseline(el))!==JSON.stringify(d.base)) return;
    if(el.tagName==="SELECT"){
      Array.prototype.forEach.call(el.options,function(o){
        o.selected=d.cur.indexOf(o.value)>=0;
      });
    }else if(el.type==="checkbox"||el.type==="radio"){
      el.checked=!!d.cur;
    }else el.value=d.cur;
    if(el.hasAttribute&&el.hasAttribute("data-prod-input")){
      if(d.selected) el.setAttribute("data-selected",d.selected);
      else el.removeAttribute("data-selected");
      if(d.code) el.setAttribute("data-code",d.code);
      if(d.unit) el.setAttribute("data-unit",d.unit);
      if(d.price) el.setAttribute("data-price",d.price);
      var wrap=el.closest(".prod-combo");
      var clear=wrap?wrap.querySelector("[data-prod-clear]"):null;
      if(clear) clear.hidden=!el.value;
      if(typeof comboOptions==="function"
          &&typeof comboUpdateMeta==="function"){
        var opt=comboOptions(el).filter(function(o){
          return o.value===d.selected||o.label===el.value;
        })[0];
        if(opt) comboUpdateMeta(el,opt);
      }
    }
  });
  if($("settingsSearch")&&typeof applySettingsSearch==="function")
    applySettingsSearch();
  if(typeof kpiRefreshWeightTotal==="function"
      &&content.querySelector("[data-kp-weight]"))
    kpiRefreshWeightTotal();
  [["repOrders","repNew","repOldTxt"],["fOrders","fNew","fOldTxt"]]
    .forEach(function(ids){
      var a=$(ids[0]),b=$(ids[1]),t=$(ids[2]);
      if(a&&b&&t) t.textContent=Math.max(0,
        (parseInt(a.value,10)||0)-(parseInt(b.value,10)||0))+" đơn";
    });
}
/* Vùng cuộn nội bộ (chip lọc, lịch tuần, nav Cài đặt…) */
function scrollBoxList(){
  return Array.prototype.slice.call(content.querySelectorAll(
    ".seg,.kt-week-wrap,.set-nav,.tab-seg,[data-scroll-box]"));
}
function scrollBoxSignature(el){
  return [el.tagName,el.id||"",String(el.className||""),
    el.getAttribute("data-scroll-box")||""].join("|");
}
function captureScrollBoxes(){
  var seen={},out=[];
  scrollBoxList().forEach(function(el){
    var sig=scrollBoxSignature(el), occ=seen[sig]||0;
    seen[sig]=occ+1;
    if(el.scrollLeft||el.scrollTop)
      out.push({sig:sig,occ:occ,x:el.scrollLeft,y:el.scrollTop});
  });
  return out;
}
function restoreScrollBoxes(boxes){
  if(!boxes||!boxes.length) return;
  var bySig={};
  scrollBoxList().forEach(function(el){
    var sig=scrollBoxSignature(el);
    (bySig[sig]=bySig[sig]||[]).push(el);
  });
  boxes.forEach(function(b){
    var el=(bySig[b.sig]||[])[b.occ];
    if(el){ el.scrollLeft=b.x||0; el.scrollTop=b.y||0; }
  });
}
function captureViewState(opts){
  opts=opts||{};
  var ae=document.activeElement;
  var anchor=null;
  var locked=document.documentElement.classList
    .contains("vt-scroll-locked");
  var anchorStillHere=lastAnchorInfo
    &&(locked||lastAnchorScrollY==null
      ||Math.abs((window.scrollY||0)-lastAnchorScrollY)<4);
  /* Thẻ vừa chạm/bấm thắng focus cũ, nhưng chỉ khi người dùng
     chưa tự cuộn sang chỗ khác. Lưu để quay lại màn thì neo
     theo đúng vùng đang nhìn thấy lúc rời màn. */
  if(!opts.forMemory&&anchorStillHere
      &&Date.now()-lastAnchorAt<2500) anchor=lastAnchorInfo;
  if(!anchor&&ae&&content.contains(ae)&&ae!==document.body){
    var card=ae.closest?ae.closest(ANCHOR_SEL):null;
    if(card) anchor=describeAnchor(card);
  }
  if(!anchor&&!opts.forMemory&&anchorStillHere
      &&Date.now()-lastAnchorAt<15000) anchor=lastAnchorInfo;
  if(!anchor) anchor=viewportAnchorInfo();
  var nav=$("sideNav");
  var paged=[];
  content.querySelectorAll("[data-paged]").forEach(function(box){
    paged.push({page:box.getAttribute("data-page"),per:box.getAttribute("data-per-page"),
      filter:box.getAttribute("data-filter"),q:box.getAttribute("data-q")||""});
  });
  var searches=[];
  content.querySelectorAll("[data-list-search]").forEach(function(inp){ searches.push(inp.value); });
  var filterRows=[];
  content.querySelectorAll(".filter-row").forEach(function(row){
    var pressed=row.querySelector("[data-filter][aria-pressed='true']");
    filterRows.push(pressed?pressed.getAttribute("data-filter"):null);
  });
  var rowsState=[];
  content.querySelectorAll("[data-rows]").forEach(function(box){
    rowsState.push({filter:box.getAttribute("data-filter")||"all",q:box.getAttribute("data-q")||""});
  });
  var openAcc=[], closedAcc=[];
  content.querySelectorAll(".bento .panel.acc").forEach(function(p){
    var h=p.querySelector(".panel-head h3");
    (p.classList.contains("closed")?closedAcc:openAcc).push(h?normText(h.textContent):"");
  });
  var segScroll=[];
  content.querySelectorAll(".seg").forEach(function(s){ segScroll.push(s.scrollLeft); });
  var switches={};
  content.querySelectorAll("[data-setting],[data-perm]").forEach(function(inp){
    var k=inp.getAttribute("data-setting")||("perm:"+inp.getAttribute("data-perm"));
    switches[k]=inp.checked;
  });
  var moneyPressed=content.querySelector("[data-money-tab][aria-pressed='true']");
  var aeRoot=ae&&ae!==document.body?controlRootOf(ae):"";
  var focusInPage=["content","nav","tabs","drawer","toolbar",
    "header","cfg"].indexOf(aeRoot)>=0;
  var inlineDetail=null;
  if(typeof state!=="undefined"&&state.inlineDetail
      &&lastRenderedKey===state.inlineDetail.dept+":"
        +state.inlineDetail.screen)
    inlineDetail=JSON.parse(JSON.stringify(state.inlineDetail));
  return {scrollX:window.scrollX||0,scrollY:window.scrollY||0,
    anchor:anchor,
    control:focusInPage?controlInfoOf(ae)
      :(lastControlInfo&&Date.now()-lastControlAt<2500
        ?lastControlInfo:null),
    focusWasInPage:focusInPage,
    navScroll:nav?nav.scrollTop:0,
    paged:paged,searches:searches,filterRows:filterRows,rowsState:rowsState,
    openAcc:openAcc,closedAcc:closedAcc,segScroll:segScroll,switches:switches,
    moneyTab:moneyPressed?moneyPressed.getAttribute("data-money-tab"):null,
    drafts:captureFormDrafts(),
    scrollBoxes:captureScrollBoxes(),
    inlineDetail:inlineDetail,
    contentHeight:content.offsetHeight};
}
function alignAnchor(info,fallbackY){
  if(info){
    var all=anchorCandidates();
    var matches=all.filter(function(el){ return anchorKeyOf(el)===info.key&&isShownEl(el); });
    var target=null;
    if(matches.length){
      target=matches.reduce(function(best,el){
        return Math.abs(all.indexOf(el)-info.index)<Math.abs(all.indexOf(best)-info.index)?el:best;
      },matches[0]);
    }else if(info.fallback){
      var visible=all.filter(function(el){ return el.matches(ANCHOR_FALLBACK_SEL)&&isShownEl(el); });
      if(visible.length&&info.visibleIndex>=0)
        target=visible[Math.min(info.visibleIndex,visible.length-1)];
    }
    if(target){
      var delta=target.getBoundingClientRect().top-info.offset;
      if(Math.abs(delta)>1) window.scrollTo(window.scrollX||0,(window.scrollY||0)+delta);
      return target;
    }
  }
  if(fallbackY!=null) window.scrollTo(window.scrollX||0,fallbackY);
  return null;
}
function restoreViewState(saved,opts){
  if(!saved) return;
  opts=opts||{};
  /* Chi tiết đang mở của đúng màn này quay lại cùng vị trí cũ */
  if(saved.fromMemory&&typeof state!=="undefined"){
    if(saved.inlineDetail
        &&saved.inlineDetail.dept===state.dept
        &&saved.inlineDetail.screen===state.screen)
      state.inlineDetail=JSON.parse(
        JSON.stringify(saved.inlineDetail));
    else if(!saved.inlineDetail&&state.inlineDetail
        &&state.inlineDetail.dept===state.dept
        &&state.inlineDetail.screen===state.screen)
      state.inlineDetail=null;
  }
  restoreFormDrafts(saved.drafts);
  /* Tìm kiếm / lọc dạng hàng (Ship) + chip lọc đồng bộ lại */
  content.querySelectorAll("[data-list-search]").forEach(function(inp,i){
    if(saved.searches&&saved.searches[i]!=null
        &&inp.value!==saved.searches[i]) inp.value=saved.searches[i];
  });
  content.querySelectorAll(".filter-row").forEach(function(row,i){
    var val=saved.filterRows?saved.filterRows[i]:null;
    if(val==null) return;
    row.querySelectorAll("[data-filter]").forEach(function(b){
      b.setAttribute("aria-pressed",b.getAttribute("data-filter")===val?"true":"false");
    });
  });
  content.querySelectorAll("[data-rows]").forEach(function(box,i){
    var st=saved.rowsState?saved.rowsState[i]:null; if(!st) return;
    box.setAttribute("data-filter",st.filter);
    if(st.q) box.setAttribute("data-q",st.q);
    applyRowFilter(box);
  });
  content.querySelectorAll("[data-setting],[data-perm]").forEach(function(inp){
    var k=inp.getAttribute("data-setting")||("perm:"+inp.getAttribute("data-perm"));
    if(saved.switches&&k in saved.switches) inp.checked=saved.switches[k];
  });
  if(saved.moneyTab&&saved.moneyTab!=="today"){
    var mt=content.querySelector('[data-money-tab="'+saved.moneyTab+'"]');
    var mp=$("moneyPanel");
    if(mt&&mp){
      content.querySelectorAll("[data-money-tab]").forEach(function(b){
        b.setAttribute("aria-pressed",b===mt?"true":"false");
      });
      mp.innerHTML=moneyRows(false);
    }
  }
  if(saved.__light){
    /* v42 vẽ nền cùng màn: DOM giữ nguyên nút, cuộn/lọc/nháp/
       focus không hề mất. Chỉ neo lại khi cuộn thật sự lệch
       (thẻ đổi chiều cao), không scrollTo + rAF + hẹn 160ms
       mỗi lượt delta như trước. */
    if(Math.abs((window.scrollY||0)-saved.scrollY)>2)
      alignAnchor(saved.anchor,saved.scrollY);
    if(opts.focus!==false&&saved.focusWasInPage
        &&(!document.activeElement
          ||document.activeElement===document.body)){
      var lctl=findControl(saved.control);
      if(lctl)focusNoScroll(lctl);
    }
    return;
  }
  restoreScrollBoxes(saved.scrollBoxes);
  content.querySelectorAll(".seg").forEach(function(s,i){
    if(saved.segScroll&&saved.segScroll[i]) s.scrollLeft=saved.segScroll[i];
  });
  var nav=$("sideNav");
  if(nav&&saved.navScroll) nav.scrollTop=saved.navScroll;
  window.scrollTo(saved.scrollX,saved.scrollY);
  var anchorEl=alignAnchor(saved.anchor,saved.scrollY);
  if(opts.focus!==false&&saved.focusWasInPage){
    var ctl=findControl(saved.control);
    if(ctl&&focusNoScroll(ctl)&&saved.control
        &&saved.control.selStart!=null){
      try{ ctl.setSelectionRange(saved.control.selStart,saved.control.selEnd); }catch(e){}
    }
    alignAnchor(saved.anchor,null);
  }
  /* Bỏ đóng băng chiều cao ngay trong cùng khung hình (chưa sơn
     lại) rồi neo lần cuối: một lần sơn duy nhất, không nháy */
  content.style.minHeight="";
  alignAnchor(saved.anchor,null);
  /* Neo chỉnh lại sau khi font/ảnh ổn định, chỉ khi người dùng
     chưa tự cuộn đi chỗ khác và bàn phím không đang giữ focus */
  var token=++preserveToken;
  var settledY=window.scrollY||0;
  function correct(){
    if(token!==preserveToken) return;
    if(document.body.classList.contains("vt-keyboard-open")) return;
    if(Math.abs((window.scrollY||0)-settledY)>2) return;
    alignAnchor(saved.anchor,null);
    settledY=window.scrollY||0;
  }
  requestAnimationFrame(correct);
  setTimeout(correct,160);
}
/* Lọc danh sách hàng (không phân trang): chip lọc + tìm kiếm cùng lúc */
function applyRowFilter(box){
  if(!box) return;
  var filter=box.getAttribute("data-filter")||"all";
  var q=box.getAttribute("data-q")||"";
  var visible=0, visibleRows=[];
  box.querySelectorAll(".row, tr[data-cat]").forEach(function(r){
    var show=(filter==="all"||r.getAttribute("data-cat")===filter)
      &&(!q||normText(r.getAttribute("data-search")||r.textContent).indexOf(q)>=0);
    r.style.display=show?"":"none";
    if(show){ visible++; visibleRows.push(r); }
  });
  /* Dòng TỔNG cộng đúng các dòng đang hiện sau lọc / tìm kiếm */
  updateDtTotals(box,visibleRows);
  var screen=box.closest(".screen");
  var empty=screen?screen.querySelector("[data-empty]"):null;
  if(empty) empty.hidden=visible>0;
  return visible;
}
/* Cập nhật tại chỗ (lọc, phân trang, mở/thu, tick chọn…): giữ
   nguyên thẻ đang nhìn thấy, không để chiều cao đổi làm nhảy */
function withKeptPosition(fn,anchorEl){
  var info=anchorEl?describeAnchor(anchorEl.closest?anchorEl.closest(ANCHOR_SEL)||anchorEl:anchorEl)
    :viewportAnchorInfo();
  var y=window.scrollY||0;
  var out=fn();
  window.scrollTo(window.scrollX||0,y);
  alignAnchor(info,y);
  var token=++preserveToken;
  var settledY=window.scrollY||0;
  function correct(){
    if(token!==preserveToken) return;
    if(document.body.classList.contains("vt-keyboard-open")) return;
    if(Math.abs((window.scrollY||0)-settledY)>2) return;
    alignAnchor(info,null);
    settledY=window.scrollY||0;
  }
  requestAnimationFrame(correct);
  setTimeout(correct,160);
  return out;
}
function kpiHTML(k){
  /* Một số chính kèm đơn vị; mỗi số phụ một dòng riêng */
  var sub=String(k[3]||"").split(" · ").filter(Boolean).map(function(x){
    return '<span>'+esc(x)+'</span>'; }).join("");
  var delta = (k[6]) ? '<span class="delta '+(k[6].indexOf("▲")===0?"up":"down")+'">'+esc(k[6])+'</span>' : "";
  return '<div class="kpi '+(k[4]||"")+'"><span class="lbl">'+ic(k[0],"sm")+esc(k[1])+'</span><span class="num">'+k[2]+'</span><div class="sub">'+sub+delta+'</div></div>';
}

function adminBadge(screen){
  if(screen==="thong-bao") return unreadFor("admin");
  if(screen==="de-xuat-nhap") return state.khoSuggests.filter(function(g){return g.status==="Chờ duyệt";}).length;
  if(screen==="nhac-viec") return state.reminders.filter(function(r){return !r.done;}).length;
  return 0;
}
/* Nhãn sidebar: tên đã đổi thắng tên gốc và hiện cho mọi tài khoản
   (Admin lẫn các bộ phận, cả tab mobile và lưới Chức năng) */
function navLabel(screen,fallback){
  var saved=state.navLabels&&state.navLabels[screen];
  /* Nhãn chuẩn Kinh doanh: không để slug kỹ thuật đã lưu/hiển thị sót. */
  var standard={"tong-quan-sale":"Tổng quan Sale","ke-hoach-kpi":"Kế hoạch KPI",
    "bao-cao-sale":"Báo cáo Sale","chuong-trinh-sale":"Chương trình Sale",
    "danh-gia":"Đánh giá"};
  if(standard[screen]&&(!saved||saved===screen))return standard[screen];
  return saved||fallback;
}
function navGroupLabel(name){
  return (state.navLabels&&state.navLabels["group:"+name])||name;
}
var navMenuEl=null, navMenuTarget=null, navSuppressClickUntil=0;
function closeNavMenu(){
  if(navMenuEl){ navMenuEl.remove(); navMenuEl=null; }
  navMenuTarget=null;
}
function openNavMenu(target,x,y){
  closeNavMenu();
  var kind=target.getAttribute("data-rename"), key=target.getAttribute("data-rename-key");
  var cur=target.getAttribute("data-rename-label")||"";
  navMenuTarget={kind:kind,key:key,cur:cur,el:target};
  var menu=document.createElement("div");
  menu.className="nav-ctx-menu"; menu.setAttribute("role","menu");
  menu.setAttribute("aria-label","Menu mục "+cur);
  menu.innerHTML='<button type="button" role="menuitem" data-nav-menu="rename">Đổi tên</button>'
    +'<button type="button" role="menuitem" data-nav-menu="cancel">Hủy</button>';
  document.body.appendChild(menu);
  var w=menu.offsetWidth||186, h=menu.offsetHeight||98;
  var vv=window.visualViewport;
  var vx=vv?vv.offsetLeft:0, vy=vv?vv.offsetTop:0;
  var vw=vv?vv.width:window.innerWidth;
  var vh=vv?vv.height:window.innerHeight;
  menu.style.left=Math.max(vx+8,Math.min(x,vx+vw-w-8))+"px";
  menu.style.top=Math.max(vy+8,Math.min(y,vy+vh-h-8))+"px";
  navMenuEl=menu;
  var first=menu.querySelector('[data-nav-menu="rename"]');
  if(first) first.focus({preventScroll:true});
}
function openNavRename(){
  var t=navMenuTarget; if(!t) return;
  closeNavMenu();
  var fields=[["navName","Tên mục","text",t.cur,"Nhập tên mới",1]];
  openModal("Đổi tên mục","Tên mới hiện ngay cho mọi tài khoản",
    fields.map(fieldHTML).join(""),"Lưu tên mới",function(){
      var v=readForm(fields);
      if(!v){ toast("err","Chưa nhập tên mục"); return; }
      var name=v.navName.trim().replace(/\s+/g," ");
      if(name.length>40){ toast("err","Tên mục tối đa 40 ký tự"); return; }
      if(!state.navLabels) state.navLabels={};
      state.navLabels[t.kind==="group"?"group:"+t.key:t.key]=name;
      closeModal();
      pushActivity(DEPTS[state.dept].user,
        "Đổi tên mục sidebar “"+t.cur+"” thành “"+name+"”",
        "Áp dụng cho mọi tài khoản");
      toast("ok","Đã đổi tên thành “"+name+"” · mọi tài khoản thấy tên mới");
      renderScreen();
    });
}
/* v2.201226.33 chặn nháy: nhớ HTML lần vẽ trước, giống hệt thì
   không thay DOM (sidebar/tabbar/nội dung), hết nháy làm mới. */
var lastRawH=null,lastRawKey=null,lastNavH=null,lastTabH=null;
window.__vtRenderDiag=window.__vtRenderDiag
  ||{called:0,skippedIdentical:0,rendered:0};
function renderNav(){
  var d=DEPTS[state.dept];
  if(shell.getAttribute("data-view-dept")!==state.dept)
    shell.setAttribute("data-view-dept",state.dept);
  var navEl=$("sideNav");
  var navScroll=(navEl&&lastRenderedDept===state.dept)?navEl.scrollTop:0;
  /* v97: ghi text giống hệt vẫn tạo mutation/layout; chỉ ghi khi đổi. */
  [["sideVer",APP_VER],["sideUser",d.user],["sideRole",d.role],
   ["sideAvatar",d.initial],["headUser",d.user],["headRole",d.role],
   ["headAvatar",d.initial],["mVer",APP_VER],
   ["tbNote",d.name+" · "+d.user]].forEach(function(x){
     var el=$(x[0]);if(el&&el.textContent!==x[1])el.textContent=x[1];});
  if(document.title!==d.name+" · VITOT FOOD")
    document.title=d.name+" · VITOT FOOD";
  var h="";
  function badgeFor(it){
    return isAdminLike() ? adminBadge(it[0])
      : it[0]==="thong-bao" ? unreadFor(state.dept)
      : (state.dept==="hcns"&&it[0]==="nghi-phep")
        ? state.ktLeave.filter(function(x){return x.st==="Chờ duyệt";}).length
      : (((state.dept==="ketoan"||state.dept==="ketoan-th")
          &&it[0]==="doi-soat-thu-ngan")
          ||(state.dept==="thungan"&&it[0]==="cod-ship-nop"))
        ? state.ktCod.filter(function(x){return x.must>x.paid;}).length
      : (state.dept==="kho"&&it[0]==="phieu-can")
        ? state.weighTickets.filter(function(x){return String(x.createdAt||"").slice(0,10)===new Date().toLocaleDateString("en-CA",{timeZone:"Asia/Bangkok"})&&x.lines.some(function(l){return l.st==="cho";});}).length
        : it[3];
  }
  function navItem(it,cls){
    var badge = badgeFor(it);
    var lbl=navLabel(it[0],it[1]);
    return '<button type="button" class="nav-item'+(cls||"")+(state.screen===it[0]?" active":"")+'" data-go="'+esc(it[0])
      +'" data-rename="item" data-rename-key="'+esc(it[0])+'" data-rename-label="'+esc(lbl)
      +'">'+ic(it[2])
      +'<span>'+esc(lbl)+'</span>'+(badge?'<span class="bdg">'+badge+'</span>':"")+'</button>';
  }
  /* Sidebar PC đồng bộ 5 bộ phận: nhóm nào cũng gập/mở được, mặc
     định chỉ mở nhóm chứa màn hiện tại; trạng thái gập/mở nhớ riêng
     theo từng bộ phận để không lẫn giữa Admin/Sale/Kho/Vận đơn/Ship.
     Mobile không dùng sidebar này, vẫn tab dưới như cũ. */
  if(isAdminLike()){ h+=navItem(["tong-quan",isDirector()?"Tổng quan":"Tổng quan Admin","grid"],""); }
  d.groups.forEach(function(g,gi){
    var openKey = state.dept+":"+gi;
    var detail = isAdminLike() && ADMIN_DETAIL_GROUP[state.screen]===gi;
    var containsItem = g[1].some(function(it){return it[0]===state.screen;});
    var contains = detail || containsItem;
    var open = state.navOpen[openKey]!=null ? state.navOpen[openKey] : contains;
    /* Màn chi tiết bộ phận (Admin) không có mục con riêng, hoặc nhóm
       đang gập mà màn hiện tại nằm trong nhóm: đầu nhóm là mục chọn
       liền nội dung, vẫn bấm gập/mở và chuột phải đổi tên được */
    var current = detail || (containsItem && !open);
    var total = 0;
    g[1].forEach(function(it){ total += badgeFor(it)||0; });
    h+='<button type="button" class="nav-group-btn'+(current?" current":"")+'" data-nav-toggle="'+gi+'" aria-expanded="'+open
      +'" data-rename="group" data-rename-key="'+esc(g[0])+'" data-rename-label="'+esc(navGroupLabel(g[0]))
      +'">'
      +ic(g[2]||(g[1][0]&&g[1][0][2])||"grid","sm")+'<span>'+esc(navGroupLabel(g[0]))+'</span>'
      +(total?'<span class="bdg">'+total+'</span>':"")
      +'<span class="nav-chev'+(open?" open":"")+'">'+ic("chev","sm")+'</span></button>';
    if(open) g[1].forEach(function(it){ h+=navItem(it," in-group"); });
  });
  if(h!==lastNavH){
    /* v42: badge đổi một số không thay toàn bộ sidebar. */
    var navHost=$("sideNav");
    if(navHost&&navHost.childNodes.length){
      var ntpl=document.createElement("template");
      ntpl.innerHTML=h;vtMorphChildren(navHost,ntpl.content);
    }else if(navHost)navHost.innerHTML=h;
    lastNavH=h;
  }
  if(navScroll) $("sideNav").scrollTop=navScroll;
  var t="";
  d.tabs.forEach(function(tab){
    if(tab[0]==="FAB"){ t+='<button type="button" class="fab-btn" data-act="scan" data-arg="'+state.dept+'" aria-label="Quét mã đơn"><span class="fab">'+ic("scan")+'</span><span class="fab-label">Quét mã</span></button>'; return; }
    var badge = tab[0]==="thong-bao" ? unreadFor(state.dept) : tab[3];
    var tabLbl=navLabel(tab[0],tab[1]);
    t+='<button type="button" class="'+(state.screen===tab[0]?"active":"")+'" data-go="'+esc(tab[0])
      +'" data-rename="item" data-rename-key="'+esc(tab[0])+'" data-rename-label="'+esc(tabLbl)
      +'">'+ic(tab[2])+esc(tabLbl)
      +(badge?'<span class="bdg">'+badge+'</span>':"")+'</button>';
  });
  if(t!==lastTabH){
    var tabHost=$("tabbar");
    if(tabHost&&tabHost.childNodes.length){
      var ttpl=document.createElement("template");
      ttpl.innerHTML=t;vtMorphChildren(tabHost,ttpl.content);
    }else if(tabHost)tabHost.innerHTML=t;
    lastTabH=t;
  }
  var bellUnread=unreadFor(state.dept);
  document.querySelectorAll("[data-bell-bdg]").forEach(function(b){
    if(b.textContent!==String(bellUnread))b.textContent=bellUnread;
    var disp=bellUnread?"grid":"none";
    if(b.style.display!==disp)b.style.display=disp;
  });
}

function funcGrid(){
  var d=DEPTS[state.dept], colors=["green","blue","orange","purple","teal","red"], i=0, h='<div class="panel func-panel"><div class="panel-head"><span class="chip green">'+ic("grid")+'</span><h3>Chức năng '+esc(d.name)+'</h3></div>';
  d.groups.forEach(function(g){
    h+='<div class="nav-group func-group-title" data-rename="group" data-rename-key="'+esc(g[0])
      +'" data-rename-label="'+esc(navGroupLabel(g[0]))+'">'
      +esc(navGroupLabel(g[0]))+'</div><div class="func-grid">';
    g[1].forEach(function(it){
      var badge = isAdminLike() ? adminBadge(it[0]) : (it[0]==="thong-bao" ? unreadFor(state.dept) : it[3]);
      var lbl=navLabel(it[0],it[1]);
      h+='<button type="button" data-go="'+esc(it[0])+'" data-rename="item" data-rename-key="'+esc(it[0])
        +'" data-rename-label="'+esc(lbl)+'"><span class="chip '+colors[i++%colors.length]+'">'+ic(it[2])
        +(badge?'<span class="bdg">'+badge+'</span>':"")+'</span><span class="func-label">'+esc(lbl)+'</span></button>';
    });
    h+='</div>';
  });
  return h+'</div>';
}

/* v85: vẽ nền cùng màn chỉ thay đúng nút DOM đổi. Trước đây một
   số KPI/thẻ đổi là thay toàn bộ #content: ảnh/biểu đồ/thẻ vẽ
   lại, mắt thấy nháy và danh sách ẩn hiện. Morph giữ nguyên
   subtree giống hệt, khớp dòng/thẻ theo khóa ổn định khi có,
   giữ giá trị ô đang nhập và trạng thái mở/đóng tại chỗ. */
window.__vtMorphDiag={runs:0,kept:0,changed:0,added:0,removed:0};
var vtMorphFreshScreen=false;
function vtMorphKey(node){
  if(!node||node.nodeType!==1)return "";
  var k=node.id||node.getAttribute("data-key")
    ||node.getAttribute("data-order-id")
    ||node.getAttribute("data-code")
    ||node.getAttribute("data-id")
    ||node.getAttribute("data-go")
    ||node.getAttribute("data-ship-tab")
    ||node.getAttribute("data-ship-list")
    ||node.getAttribute("data-ship-code")
    ||node.getAttribute("data-nav-toggle")||""; /* v74 morph tab/list/thẻ Ship theo khóa, không khớp vị trí */
  return k?node.tagName+"#"+k:"";
}
/* v42: nút lớp phụ chèn sau vẽ (panel độ trễ/hàng chờ Vận đơn/
   thông báo chưa key/thanh Kho mobile/breadcrumb/nút thu gọn)
   phải sống qua mọi lượt vẽ nền cùng màn. Trước đây morph gỡ
   chúng, observer/interval chèn lại sau 40ms-15s: ẩn/hiện
   liên tục là nháy June thấy. Chỉ chuyển màn (innerHTML) mới
   dọn, lớp phụ tự chèn lại đúng màn của nó. */
function vtMorphPreserved(node){
  if(!node||node.nodeType!==1)return false;
  if(node.hasAttribute("data-vt-preserve")
      ||node.hasAttribute("data-vt452-mbar"))return true;
  if(node.classList&&(node.classList.contains("breadcrumb")
      ||node.classList.contains("acc-toggle")))return true;
  return ["vtShipLag23","vtVandonOutcomeQueue48",
    "vtShipNoKeyNotice"].indexOf(node.id)>=0;
}
function vtMorphAttrs(oldNode,newNode){
  /* v43: nut sidebar/tabbar active phai chuyen theo tab, khong
     giu active o nut cu (2 nut sang cung luc = nhay sidebar). */
  var isNavBtn=oldNode.hasAttribute("data-go")
    ||oldNode.hasAttribute("data-ship-tab")
    ||oldNode.hasAttribute("data-nav-toggle");
  /* v5.281226.51: lọc kỳ chế biến là single-select; morph
     không giữ "on" ở nút cũ khi HTML mới đã chuyển sang nút
     còn lại, tránh Hôm nay + 7 ngày cùng sáng. */
  var isProcRangeBtn=oldNode.hasAttribute("data-vt478-range");
  var keepCls=vtMorphFreshScreen?[]:["closed","open","acc","active","selected","on"]
    .filter(function(c){return oldNode.classList.contains(c)
      &&!newNode.classList.contains(c)
      &&!(isNavBtn&&(c==="active"||c==="open"))
      &&!(isProcRangeBtn
        &&(c==="active"||c==="selected"||c==="on"));});
  /* v43: o nhap giu value/checked dang co (loc/nhap) khi
     morph quay lai tab, khong ghi de bang HTML nguon rong. */
  var isField=["INPUT","TEXTAREA","SELECT"]
    .indexOf(oldNode.tagName)>=0;
  Array.prototype.slice.call(oldNode.attributes).forEach(function(a){
    if(!vtMorphFreshScreen&&isField&&(a.name==="value"||a.name==="checked"
        ||a.name==="selected"))return;
    if(!newNode.hasAttribute(a.name))oldNode.removeAttribute(a.name);
  });
  Array.prototype.slice.call(newNode.attributes).forEach(function(a){
    if(!vtMorphFreshScreen&&isField&&(a.name==="value"||a.name==="checked"
        ||a.name==="selected"))return;
    if(oldNode.getAttribute(a.name)!==a.value)
      oldNode.setAttribute(a.name,a.value);
  });
  keepCls.forEach(function(c){oldNode.classList.add(c);});
}
function vtMorphNode(oldNode,newNode){
  var diag=window.__vtMorphDiag;
  if(oldNode.nodeType===3||oldNode.nodeType===8){
    if(oldNode.nodeValue!==newNode.nodeValue){
      oldNode.nodeValue=newNode.nodeValue;diag.changed++;
    }else diag.kept++;
    return oldNode;
  }
  if(oldNode.nodeType!==1||newNode.nodeType!==1
      ||oldNode.tagName!==newNode.tagName){
    var repl=document.importNode(newNode,true);
    oldNode.parentNode.replaceChild(repl,oldNode);
    diag.changed++;return repl;
  }
  if(oldNode.outerHTML===newNode.outerHTML){diag.kept++;return oldNode;}
  vtMorphAttrs(oldNode,newNode);
  /* v42: panel đã bọc accordion (head + .acc-body) so với HTML
     nguồn (head + dòng): morph head với head, thân nguồn vào
     đúng .acc-body cũ. Trước đây khớp vị trí lệch một nấc,
     thân bị gỡ/bọc lại mỗi lượt vẽ nền. */
  var accBody=null;
  for(var ai=0;ai<oldNode.childNodes.length;ai++){
    var an=oldNode.childNodes[ai];
    if(an.nodeType===1&&an.classList
        &&an.classList.contains("acc-body")){accBody=an;break;}
  }
  if(accBody&&oldNode.classList.contains("acc")){
    var newKids=Array.prototype.slice.call(newNode.childNodes);
    var oldHead=oldNode.firstChild;
    if(oldHead&&newKids.length
        &&oldHead.nodeType===newKids[0].nodeType)
      vtMorphNode(oldHead,newKids[0]);
    var frag=document.createDocumentFragment();
    newKids.slice(1).forEach(function(n){
      frag.appendChild(document.importNode(n,true));});
    vtMorphChildren(accBody,frag);
    diag.changed++;return oldNode;
  }
  var tag=oldNode.tagName;
  if(tag==="INPUT"||tag==="TEXTAREA"||tag==="SELECT"){
    /* Vẽ nền cùng màn: không ghi đè giá trị đang nhập.
       Chuyển màn: đồng bộ giá trị màn mới, không sót form cũ. */
    if(vtMorphFreshScreen){
      if(tag==="SELECT")oldNode.selectedIndex=newNode.selectedIndex;
      else if(oldNode.type==="checkbox"||oldNode.type==="radio")
        oldNode.checked=!!newNode.checked;
      else if(oldNode.value!==newNode.value)oldNode.value=newNode.value;
    }
    diag.changed++;return oldNode;
  }
  if(!oldNode.childNodes.length&&!newNode.childNodes.length){
    diag.changed++;return oldNode;
  }
  vtMorphChildren(oldNode,newNode);
  diag.changed++;
  return oldNode;
}
function vtMorphChildren(oldParent,newParent,dropPreserved){
  var diag=window.__vtMorphDiag;
  var oldKids=Array.prototype.slice.call(oldParent.childNodes);
  var keyed={},used=new Set();
  oldKids.forEach(function(n){
    var k=vtMorphKey(n);
    if(k&&!keyed[k])keyed[k]=n;
  });
  var cursor=oldParent.firstChild;
  while(cursor&&!dropPreserved&&vtMorphPreserved(cursor))cursor=cursor.nextSibling;
  Array.prototype.slice.call(newParent.childNodes).forEach(function(newNode){
    var k=vtMorphKey(newNode);
    var match=k&&keyed[k]&&!used.has(keyed[k])
      &&!(!dropPreserved&&vtMorphPreserved(keyed[k]))?keyed[k]:null;
    if(!match){
      /* Khớp theo vị trí khi cùng loại/thẻ: dòng bảng/thẻ không
         khóa vẫn giữ DOM, chỉ chữ bên trong đổi. */
      var cand=cursor;
      while(cand&&(used.has(cand)||(!dropPreserved&&vtMorphPreserved(cand))
          ||cand.nodeType!==newNode.nodeType
          ||(cand.nodeType===1&&cand.tagName!==newNode.tagName)
          ||vtMorphKey(cand)))
        cand=cand.nextSibling;
      match=cand||null;
    }
    if(match){
      used.add(match);
      if(match!==cursor)oldParent.insertBefore(match,cursor);
      cursor=vtMorphNode(match,newNode).nextSibling;
    }else{
      var fresh=document.importNode(newNode,true);
      oldParent.insertBefore(fresh,cursor);
      used.add(fresh);diag.added++;
      cursor=fresh.nextSibling;
    }
    while(cursor&&!dropPreserved&&vtMorphPreserved(cursor))
      cursor=cursor.nextSibling;
  });
  oldKids.forEach(function(n){
    if(!used.has(n)&&n.parentNode===oldParent){
      /* Nút lớp phụ chèn sau vẽ (breadcrumb/panel tại chỗ) giữ
         nguyên, tránh gỡ rồi chèn lại gây ẩn hiện. */
      if(!dropPreserved&&vtMorphPreserved(n)){diag.kept++;return;}
      oldParent.removeChild(n);diag.removed++;
    }
  });
}
function vtMorphContent(html,preserve){
  var diag=window.__vtMorphDiag;diag.runs++;
  if(!content.childNodes.length){
    content.innerHTML=html;return;
  }
  /* v28 chống nháy toàn app: chuyển màn/tab cũng morph tối
     thiểu thay vì innerHTML toàn bộ. Khung .screen/page-head/
     panel giống nhau giữ nguyên nút DOM, ảnh nền không vẽ lại,
     chỉ phần chữ/số/dòng đổi mới thay. Panel lớp phụ của màn
     cũ bị dọn khi không preserve để không sót sang màn mới. */
  var tpl=document.createElement("template");
  tpl.innerHTML=html;
  vtMorphFreshScreen=!preserve;
  try{vtMorphChildren(content,tpl.content,!preserve);}
  finally{vtMorphFreshScreen=false;}
}
window.__vtMorphContent=vtMorphContent;

/* v43 CHUYEN TAB SIDEBAR KHONG NHAY: June bao chuyen tab nao
   cung nhay. Goc: moi lan chuyen man preserve=false nen
   vtMorphContent thay toan bo innerHTML (ke ca quay lai tab
   vua roi, du da co nho cuon/loc), kem animation mo
   screen-enter opacity 0->1, dong bang chieu cao man cu roi
   bo, panel phu lop sau chen lai sau khi ve. Nay DOM tung
   tab duoc giu nguyen trong dem (toi da 12 tab, LRU): roi
   tab cat DOM vao dem, quay lai gan lai nguyen nut (cuon/
   loc/nhap/panel phu/bieu do con nguyen), roi morph dung
   phan du lieu doi; HTML giong het thi 0 mutation. Tab co
   video/camera khong dem. Dang xuat/doi tai khoan xoa dem. */
var vtScreenDomCache={},vtScreenDomOrder=[];
window.__vtScreenDomDiag={stashed:0,restored:0,evicted:0,
  skippedIdentical:0,shipBypassed:0};
/* v76: màn Ship/Vận đơn không dùng ảnh/đệm DOM. Một state
   (state.orders + state.shipTab) vẽ trực tiếp mỗi lượt; DOM cũ
   không được quyết định tab, số đếm hay danh sách đang hiện. */
var VT_SHIP_NO_DOM_SCREENS={"don-cua-toi":1,"don-ship-admin":1,
  "anh-bill":1,"anh-bill-admin":1,"dieu-phoi":1,
  "giam-sat-ship":1,"van-don-giam-sat":1,"tong-quan-dvvc":1,
  "vh-van-don":1,"vh-ship":1,"doi-soat-cod":1,
  "doi-soat-dvvc":1};
function vtIsShipNoDomKey(key){
  var parts=String(key||"").split(":");
  return parts[0]==="ship"||parts[0]==="vandon"
    ||!!VT_SHIP_NO_DOM_SCREENS[parts.slice(1).join(":")];
}
function vtDropScreenDom(key){
  if(!key)return;
  delete vtScreenDomCache[key];
  vtScreenDomOrder=vtScreenDomOrder.filter(function(k){
    return k!==key;});
}
function vtClearContentDom(){
  while(content.firstChild)content.removeChild(content.firstChild);
}
function vtStashScreenDom(key){
  if(vtIsShipNoDomKey(key)){
    vtDropScreenDom(key);
    /* 30/12/2026: màn Ship/Vận đơn không đệm DOM, nhưng khi rời
       màn vẫn phải dọn DOM cũ. Trước đây chỉ bỏ đệm rồi giữ
       nguyên nội dung Vận đơn; màn Kho lấy từ đệm bị gắn thêm
       phía sau nên Kho/Vận đơn trùng và Vận đơn lặp hai lần. */
    vtClearContentDom();
    window.__vtScreenDomDiag.shipBypassed++;
    return;
  }
  if(!key||!content.childNodes.length)return;
  if(content.querySelector("video"))return;
  var frag=document.createDocumentFragment();
  while(content.firstChild)frag.appendChild(content.firstChild);
  vtScreenDomCache[key]={frag:frag,
    raw:lastRawKey===key?lastRawH:null};
  vtScreenDomOrder=vtScreenDomOrder.filter(function(k){
    return k!==key;});
  vtScreenDomOrder.push(key);
  window.__vtScreenDomDiag.stashed++;
  while(vtScreenDomOrder.length>12){
    var old=vtScreenDomOrder.shift();
    delete vtScreenDomCache[old];
    window.__vtScreenDomDiag.evicted++;
  }
}
function vtTakeScreenDom(key){
  if(vtIsShipNoDomKey(key)){
    vtDropScreenDom(key);
    window.__vtScreenDomDiag.shipBypassed++;
    return null;
  }
  var entry=vtScreenDomCache[key];
  if(!entry)return null;
  delete vtScreenDomCache[key];
  vtScreenDomOrder=vtScreenDomOrder.filter(function(k){
    return k!==key;});
  /* Một màn đích chỉ có một gốc .screen: không gắn đệm lên
     DOM sót của màn trước. */
  vtClearContentDom();
  content.appendChild(entry.frag);
  window.__vtScreenDomDiag.restored++;
  return entry;
}
window.vtClearScreenDomCache=function(){
  vtScreenDomCache={};vtScreenDomOrder=[];
};

function renderScreen(opts){
  opts=opts||{};
  var key=state.dept+":"+state.screen;
  var shipDirect=vtIsShipNoDomKey(key);
  if(shipDirect)vtDropScreenDom(key);
  var sameScreen=lastRenderedKey===key;
  /* Rời màn nào thì ghi nhớ đúng vị trí/ngữ cảnh của màn đó.
     Quay lại bằng menu/tab/drawer/nút quay lại: phục hồi chỗ cũ.
     Chỉ màn mở lần đầu hoặc yêu cầu làm mới rõ ràng mới lên đầu. */
  if(lastRenderedKey&&!sameScreen&&opts.remember!==false&&!suppressViewRemember)
    rememberCurrentView();
  var preserve=opts.preserve!=null?!!opts.preserve:sameScreen;
  var saved=opts.saved||null;
  var restoreFocus=true;
  /* v43: roi tab cat DOM vao dem, quay lai gan lai nguyen nut
     truoc khi ve: hien du lieu dem ngay, khong trang/nhay. */
  var domEntry=null,domRestored=false,cachedRaw=null;
  if(lastRenderedKey&&!sameScreen){
    vtStashScreenDom(lastRenderedKey);
    if(opts.preserve===false)vtDropScreenDom(key);
    else domEntry=vtTakeScreenDom(key);
  }else if(sameScreen&&opts.preserve===false){
    vtDropScreenDom(key);
  }
  if(opts.preserve===false){
    preserve=false; saved=null;
    delete screenViewMemory[viewMemoryKey(state.dept,state.screen)];
  }else if(!saved&&preserve&&sameScreen){
    saved=captureViewState();
  }else if(!saved&&!sameScreen&&opts.restoreMemory!==false){
    saved=screenViewMemory[viewMemoryKey(state.dept,state.screen)]||null;
    if(saved){ preserve=true; restoreFocus=false; }
  }
  if(domEntry){
    domRestored=true; cachedRaw=domEntry.raw; preserve=true;
    if(!saved)restoreFocus=false;
  }
  /* Chuyển màn bằng menu/tab/drawer/thanh bộ phận: focus ở lại
     đúng điều khiển vừa bấm, không nhảy vào form của màn cũ */
  var ae0=document.activeElement;
  var aeRoot=ae0&&ae0!==document.body?controlRootOf(ae0):"";
  var navControl=((!preserve||!restoreFocus)
      &&["nav","tabs","drawer","toolbar","header"].indexOf(aeRoot)>=0)
    ?controlInfoOf(ae0):null;
  renderNav();
  /* v43: bo animation mo khi chuyen tab (opacity 0->1 +
     dich 8px moi lan bam sidebar la nhay June thay). */
  var enterCls="";
  if(state.screen==="chuc-nang"){
    vtMorphContent('<div class="screen'+(isAdminLike()?" admin-screen":"")+enterCls+'"><div class="page-head"><div><h1>Tất cả chức năng</h1><p>'+(isDirector()?"Xem toàn bộ như Admin · Cài đặt giới hạn":"Đúng quyền bộ phận "+esc(DEPTS[state.dept].name))+'</p></div>'+srcTag("demo")+'</div>'+funcGrid()+'</div>',preserve);
    finishRender(key,preserve,saved,navControl,restoreFocus); return;
  }
  var lookupKey=(isDirector()?"admin":state.dept)+":"+state.screen;
  var sc=S[lookupKey];
  if(!sc){
    vtMorphContent('<div class="empty"><b>Chưa có màn này</b></div>',preserve);
    finishRender(key,preserve,saved,navControl,restoreFocus); return;
  }
  if(DYNAMIC[lookupKey]) sc=Object.assign({},sc,DYNAMIC[lookupKey](sc));
  if(isDirector()&&state.screen==="cai-dat") sc=Object.assign({},sc,{sub:"Kết nối xem tổng quan · Vận hành chỉ xem · Cá nhân của bạn — Bảo mật, Phân quyền chỉ Admin thấy đầy đủ"});
  var h='<div class="screen'+(isAdminLike()?" admin-screen":"")+enterCls+'">';
  if(sc.hero) h+='<div class="hero"><div class="h-lbl">'+ic("chart","sm")+esc(sc.hero[0])+'</div><div class="h-num">'+sc.hero[1]+'</div><div class="h-sub">'+String(sc.hero[2]||"").split(" · ").map(function(x){return '<span>'+esc(x)+'</span>';}).join("")+'</div></div>';
  if(sc.quick) h+='<div class="quick-card">'+sc.quick.map(function(q){
    return '<button type="button" data-go="'+esc(q[0])+'"><span class="chip '+q[3]+'">'+ic(q[2])+'</span><span class="func-label">'+esc(q[1])+'</span></button>';}).join("")+'</div>';
  if(!sc.hideHead) h+='<div class="page-head'+(sc.partnerDate?" partner-page-head":"")+'"><div><h1>'+esc(navLabel(state.screen,TITLES[key]||TITLES[lookupKey]||""))
    +(sc.guide?'<button type="button" class="guide-btn" data-act="ship-guide" aria-label="Hướng dẫn thao tác cho ship" title="Hướng dẫn thao tác">'+ic("bulb")+'</button>':"")
    +(sc.refresh?'<button type="button" class="refresh-btn" data-act="ship-refresh" aria-label="Làm mới dữ liệu đơn" title="Làm mới dữ liệu">'+ic("refresh")+'</button>':"")
    +'</h1><p>'+esc(sc.sub||"")+'</p></div><div class="row-actions">'+srcTag(sc.src)
    +(sc.partnerDate?partnerDateToolsHTML():"")
    +((sc.headActs||[]).map(function(a){return actBtn(a);}).join(""))+'</div></div>';
  if(sc.kpis) h+='<div class="kpi-grid" style="grid-template-columns:repeat('+Math.min(sc.kpis.length,5)+',minmax(0,1fr))">'+sc.kpis.map(kpiHTML).join("")+'</div>'
;
  if(sc.attention) h+='<div class="attention"><h3>'+ic("alert")+'Cần chú ý</h3><div class="rows">'
    +sc.attention.map(function(a){return '<div class="row"><div class="r-main"><b>'+esc(a[0])+'</b><span>'+esc(a[1])+'</span></div><div class="row-actions"><button type="button" class="btn tinted sm" data-go="'+esc(a[2])+'"><span class="btn-label">'+esc(a[3])+'</span></button></div></div>';}).join("")+'</div></div>';
  if(sc.insight) h+='<div class="insight"><h3>'+ic("star")+'Nhận định nhanh</h3><ul>'+sc.insight.map(function(x){return '<li>'+esc(x)+'</li>';}).join("")+'</ul></div>';
  if(sc.panels) h+='<div class="bento">'+sc.panels.map(function(p){
    var head='<div class="panel"><div class="panel-head"><span class="chip green">'+ic(p[0])+'</span><h3>'+esc(p[1])+'</h3><button type="button" class="link-btn" data-go="'+esc(p[2])+'">Xem '+ic("chev","xs")+'</button></div>';
    if(sc.panelsTable)
      return head+dtTable(p[1],[["Mục","dt-left"],["Giá trị"]],
        p[3].map(function(r){
          return '<tr>'+dtCell("Mục",esc(r[0]),"dt-left dt-wrap")
            +dtCell("Giá trị",'<b>'+esc(r[1])+'</b>',"dt-num dt-wrap")+'</tr>';
        }).join(""))+'</div>';
    return head+'<div class="rows">'
      +p[3].map(function(r){return '<div class="row"><div class="r-main"><span>'+esc(r[0])+'</span></div><div class="r-amt">'+esc(r[1])+'</div></div>';}).join("")+'</div></div>';}).join("")+'</div>';
  if(sc.custom && CUSTOM[sc.custom]) h+=CUSTOM[sc.custom](sc);
  if(sc.items) h+=itemsPanel(sc);
  if(sc.hero||sc.quick) h+='<div class="only-mobile">'+funcGrid()+'</div>';
  h+='</div>';
  window.__vtRenderDiag.called++;
  if(((preserve&&sameScreen&&h===lastRawH&&lastRawKey===key
        &&!window.__vtForceNextRender)
      ||(domRestored&&cachedRaw!=null&&h===cachedRaw))
      &&content.innerHTML.length>0){
    /* HTML giong het = 0 mutation noi dung, ke ca quay lai
       tab tu dem DOM: chi phuc hoi cuon/loc tu nho man. */
    window.__vtRenderDiag.skippedIdentical++;
    window.__vtLastRenderSkipped=true;
    if(domRestored){
      window.__vtScreenDomDiag.skippedIdentical++;
      lastRawH=h; lastRawKey=key;
      window.__vtForceNextRender=false;
      setupAccordions(saved?{open:saved.openAcc||[],
        closed:saved.closedAcc||[]}:null);
      finishRender(key,preserve,saved,navControl,restoreFocus);
    }
    return;
  }
  window.__vtLastRenderSkipped=false;
  if(saved)saved.__light=!!(preserve&&sameScreen);
  window.__vtForceNextRender=false;
  lastRawH=h; lastRawKey=key;
  window.__vtRenderDiag.rendered++;
  vtMorphContent(h,preserve&&(sameScreen||domRestored));
  setupAccordions(saved?{open:saved.openAcc||[],closed:saved.closedAcc||[]}:null);
  if($("settingsSearch")) applySettingsSearch();
  initPagedLists(saved?saved.paged:null);
  finishRender(key,preserve,saved,navControl,restoreFocus);
}
function dsBreadcrumb(){
  /* Breadcrumb đồng bộ mọi bộ phận: Bộ phận › Nhóm menu › Màn hiện tại.
     Chỉ lớp hiển thị, không đổi điều hướng hay logic. */
  var head=content.querySelector(".page-head > div");
  if(!head||head.querySelector(".breadcrumb")) return;
  var d=DEPTS[state.dept]; if(!d) return;
  var group="";
  (d.groups||[]).forEach(function(g){
    (g[1]||[]).forEach(function(it){ if(it[0]===state.screen) group=g[0]; });
  });
  var title=(TITLES[state.dept+":"+state.screen]||"");
  var bc=document.createElement("nav");
  bc.className="breadcrumb"; bc.setAttribute("aria-label","Đường dẫn màn hình");
  bc.innerHTML='<span class="bc-dept">'+esc(d.name)+'</span>'
    +(group&&group!==d.name&&group!==title?'<span class="bc-sep" aria-hidden="true">›</span><span>'+esc(group)+'</span>':"")
    +(title?'<span class="bc-sep" aria-hidden="true">›</span><span class="bc-cur" aria-current="page">'+esc(title)+'</span>':"");
  head.insertBefore(bc,head.firstChild);
}
function findNavReplacement(info){
  if(!info) return null;
  if(info.root==="drawer"&&info.attrs&&info.attrs["data-go"]){
    var go=info.attrs["data-go"];
    var tab=$("tabbar")?$("tabbar").querySelector(
      '[data-go="'+go+'"]'):null;
    if(tab&&tab.offsetParent!==null) return tab;
    var nav=$("sideNav")?$("sideNav").querySelector(
      '[data-go="'+go+'"]'):null;
    if(nav) return nav;
    return document.querySelector(".m-menu-btn");
  }
  return findControl(info);
}
function finishRender(key,preserve,saved,navControl,restoreFocus){
  dsBreadcrumb();
  lastRenderedKey=key;
  lastRenderedDept=state.dept;
  renderSerial++;
  if(preserve&&saved){
    restoreViewState(saved,{focus:restoreFocus!==false});
    if(navControl){
      var ctl=findNavReplacement(navControl);
      if(ctl) focusNoScroll(ctl);
      alignAnchor(saved.anchor,null);
    }else if(restoreFocus===false
        &&(!document.activeElement
          ||document.activeElement===document.body)){
      var h1=content.querySelector(".page-head h1");
      if(h1){ h1.setAttribute("tabindex","-1"); focusNoScroll(h1); }
      alignAnchor(saved.anchor,null);
    }
  }else{
    content.style.minHeight="";
    preserveToken++;
    window.scrollTo(0,0);
    if(navControl){
      var ctl2=findNavReplacement(navControl);
      if(ctl2) focusNoScroll(ctl2);
      window.scrollTo(0,0);
    }else if(!document.activeElement
        ||document.activeElement===document.body){
      var h12=content.querySelector(".page-head h1");
      if(h12){ h12.setAttribute("tabindex","-1"); focusNoScroll(h12); }
      window.scrollTo(0,0);
    }
  }
  syncHistory(key);
}
/* Vẽ lại màn mà giữ nguyên vị trí cuộn + thẻ đang thao tác */
function renderPreservingScroll(){
  renderScreen({preserve:true});
}
function setupAccordions(accState){
  content.querySelectorAll(".bento .panel").forEach(function(panel){
    var head=null;
    for(var i=0;i<panel.children.length;i++){ if(panel.children[i].classList.contains("panel-head")){ head=panel.children[i]; break; } }
    if(!head) return;
    var h3=head.querySelector("h3");
    /* Vào màn mới: mở sẵn mọi khối (KPI, thi đua, lỗi… hiện luôn,
       không để khoảng trống). Vẽ lại cùng màn: giữ đúng khối người
       dùng đã thu/mở. */
    var wasOpen=!accState||!(h3&&accState.closed.indexOf(normText(h3.textContent))>=0);
    /* v42: đã bọc rồi thì chỉ đồng bộ mở/đóng, không bọc thêm
       lớp .acc-body/nút thu gọn mỗi lượt vẽ nền. */
    var hasBody=false,hasToggle=false;
    for(var bi=0;bi<panel.children.length;bi++){
      if(panel.children[bi].classList.contains("acc-body"))hasBody=true;
    }
    if(head.querySelector(".acc-toggle"))hasToggle=true;
    if(panel.classList.contains("acc")&&hasBody&&hasToggle){
      panel.classList.toggle("closed",!wasOpen);
      var tg=head.querySelector(".acc-toggle");
      tg.setAttribute("aria-expanded",String(wasOpen));
      return;
    }
    panel.classList.add("acc");
    if(!wasOpen) panel.classList.add("closed");
    var body=null;
    for(var bj=0;bj<panel.children.length;bj++){
      if(panel.children[bj].classList.contains("acc-body"))
        body=panel.children[bj];
    }
    if(!body){
      body=document.createElement("div"); body.className="acc-body";
      while(head.nextSibling) body.appendChild(head.nextSibling);
      panel.appendChild(body);
    }
    head.classList.add("acc-head");
    if(head.querySelector(".acc-toggle"))return;
    var btn=document.createElement("button");
    btn.type="button"; btn.className="acc-toggle"; btn.setAttribute("aria-expanded",String(wasOpen));
    btn.setAttribute("aria-label","Mở hoặc thu gọn: "+(h3?h3.textContent:"mục này"));
    btn.innerHTML=ic("chev","sm");
    head.appendChild(btn);
  });
}
var settingsLeaveOk=false;
function confirmLeaveSettings(next){
  if(settingsLeaveOk||window.__vtSettingsLeaveOk||!isAdminLike()
      ||state.screen!=="cai-dat") return false;
  var dirty=typeof dirtySetBlocks==="function"?dirtySetBlocks():[];
  if(!dirty.length) return false;
  /* Hai bộ điều phối click cùng một lần bấm menu không mở
     chồng/mở lại hộp: hộp đang hiện thì giữ nguyên một hộp. */
  if($("scrim")&&$("scrim").classList.contains("on")) return true;
  openModal("Cài đặt chưa lưu",
    "Mục "+dirty.map(function(b){return SET_BLOCKS[b].label;}).join(", ")
    +" có thay đổi chưa lưu. Rời đi sẽ bỏ các thay đổi này.",
    "","Rời đi và bỏ thay đổi",function(){
      closeModal();
      try{
        var d=settingsDraft();
        dirty.forEach(function(b){
          SET_BLOCKS[b].keys.forEach(function(k){
            var v=state.settings?state.settings[k]:undefined;
            d[k]=(v===undefined?undefined
              :JSON.parse(JSON.stringify(v)));
          });
        });
        if(typeof clearSettingsTouched==="function")
          dirty.forEach(clearSettingsTouched);
      }catch(err){}
      settingsLeaveOk=true;
      window.__vtSettingsLeaveOk=true;
      try{ next(); }finally{
        settingsLeaveOk=false; window.__vtSettingsLeaveOk=false;
      }
    });
  return true;
}
function go(screen){
  if(screen!=="cai-dat"&&confirmLeaveSettings(function(){go(screen);})) return;
  state.screen=screen;
  /* v43: mot nhom sidebar mo (chuan June chot). Truoc day moi
     lan chuyen tab chi mo them nhom dich, nhom cu van mo:
     sidebar dai dan, muc duoi dich cho moi lan bam. */
  var targetGroup=-1;
  DEPTS[state.dept].groups.forEach(function(g,gi){
    if(g[1].some(function(it){return it[0]===screen;}))
      targetGroup=gi;
  });
  if(isAdminLike()&&ADMIN_DETAIL_GROUP[screen]!=null)
    targetGroup=ADMIN_DETAIL_GROUP[screen];
  if(targetGroup>=0)DEPTS[state.dept].groups.forEach(
    function(g,gi){
      state.navOpen[state.dept+":"+gi]=(gi===targetGroup);
    });
  renderScreen();
}
