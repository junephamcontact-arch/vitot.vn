"use strict";
/* v2.201226.37 (June 20/12/2026): lịch mobile thẻ chồng, bảng
   trống/lệch; tạo phiếu cân mobile gợi ý sản phẩm hẹp, chữ dọc,
   chồng form, tồn/ĐVT lệch.
   Gốc lịch: (1) bản render cuối mất wrapper .ws-schedule nên CSS
   lịch không áp; (2) COMMON_ORDER thiếu Kế toán tổng hợp;
   (3) Giám đốc/HCNS bị thay bằng dòng tổng hợp, mất người thật;
   (4) nhân viên thường không được nạp roster/lịch bộ phận khác
   nên bảng tuần trống (server + 0394 đã sửa cùng đợt);
   (5) mã ca mẫu 14-19/12 còn hiện khi chưa có dữ liệu thật;
   (6) HCNS/Sale/Kho còn màn lịch cũ cứng ngày/suy ca.
   Gốc sản phẩm: menu bị khóa width:100% theo cột sản phẩm hẹp
   (phiếu cân 2 cột) trong khi option xếp ngang tên+mã+tồn nên
   tên bóp thành chữ dọc, option cao hàng trăm px, khó chọn.
   Lớp này: lịch dùng một nguồn Chung, mobile bảng tuần thành thẻ
   từng người 7 ô ngày; menu sản phẩm neo fixed theo khung nhìn,
   rộng tối đa màn hình trừ lề, option tên trên - mã/tồn/ĐVT dưới. */
(function(){
  /* ---------- Lịch: đủ bộ phận, người thật, không ca mẫu ---------- */
  if(typeof WS_DEPT_LBL!=="undefined")
    WS_DEPT_LBL["ketoan-th"]="Kế toán tổng hợp";
  if(typeof KT_DEPT_LBL!=="undefined")
    KT_DEPT_LBL["ketoan-th"]="Kế toán tổng hợp";
  if(typeof KT_DEPT_TONE!=="undefined")
    KT_DEPT_TONE["ketoan-th"]="teal";
  if(typeof COMMON_ORDER!=="undefined"
      &&COMMON_ORDER.indexOf("ketoan-th")<0){
    var at=COMMON_ORDER.indexOf("ketoan");
    COMMON_ORDER.splice(at>=0?at+1:COMMON_ORDER.length,0,"ketoan-th");
  }
  function isPartnerRow(p){
    return !!p&&(p.dept==="ship"
      ||["Partner","Đối tác"].indexOf(
        (state.workForms||{})[p.name])>=0
      ||["Partner","Đối tác"].indexOf(p.mode)>=0
      ||["Partner","Đối tác"].indexOf(p.form)>=0);
  }
  if(typeof wsPeople==="function"){
    wsPeople=function(){
      var seen={},out=[];
      var order=(typeof COMMON_ORDER!=="undefined"
        ?COMMON_ORDER:[]).slice();
      (state.ktRoster||[]).forEach(function(p){
        if(p&&p.dept&&order.indexOf(p.dept)<0)order.push(p.dept);
      });
      order.forEach(function(dk){
        (state.ktRoster||[]).filter(function(p){
          return p&&p.dept===dk&&p.name&&!p.deleted
            &&!/nghỉ việc|đã xóa|deleted/i.test(
              String(p.status||""))
            &&!isPartnerRow(p);
        }).forEach(function(p){
          var key=dk+"|"+p.name;
          if(seen[key])return;
          seen[key]=1;out.push(p);
        });
      });
      return out;
    };
  }
  if(typeof wsMe==="function"){
    var origWsMe=wsMe;
    wsMe=function(){
      var auth=window.VITOT_AUTH_USER||{};
      var people=typeof wsPeople==="function"?wsPeople():[];
      if(auth.name){
        var mine=people.filter(function(p){
          return p.name===auth.name
            &&(!auth.dept||p.dept===auth.dept);
        })[0]||people.filter(function(p){
          return p.name===auth.name; })[0];
        if(mine)return mine;
        return {name:auth.name,dept:auth.dept||state.dept,
          role:auth.role||(DEPTS[state.dept]||{}).role||"",
          mode:"Offline",in:"",flag:""};
      }
      return origWsMe();
    };
  }
  if(typeof wsModeOn==="function"){
    var origWsModeOn=wsModeOn;
    wsModeOn=function(person,date){
      var key=person.dept+"|"+person.name+"|"+wsIso(date);
      if(!(state.wsCalModes||{})[key]){
        var form=(state.workForms||{})[person.name]
          ||person.mode||person.form||"";
        if(form==="Parttime")
          return wsDow(date)===6?"off":"parttime";
      }
      return origWsModeOn(person,date);
    };
  }
  if(typeof saleShiftCode==="function"){
    saleShiftCode=function(person,date){
      if(!person)return "";
      var k=person.name+"|"+wsIso(date);
      return Object.prototype.hasOwnProperty.call(
        state.saleShiftCodes||{},k)
        ?state.saleShiftCodes[k]:"";
    };
  }
  /* Mọi màn lịch cũ về một lịch Chung thật */
  if(typeof CUSTOM!=="undefined"&&CUSTOM.workSchedule){
    var origWorkSchedule=CUSTOM.workSchedule;
    CUSTOM.workSchedule=function(){
      return '<div class="ws-schedule vt-schedule-v37">'
        +origWorkSchedule()+'</div>';
    };
    CUSTOM.ktWeek=CUSTOM.workSchedule;
    CUSTOM.mySchedule=CUSTOM.workSchedule;
    CUSTOM.saleSchedule=CUSTOM.workSchedule;
  }
  /* Nút Tháng này về tháng hiện tại thật, không cứng 12/2026 */
  document.addEventListener("click",function(e){
    var btn=e.target&&e.target.closest
      ?e.target.closest('[data-act="ws-cal-nav"]'):null;
    if(!btn||btn.getAttribute("data-arg")!=="0")return;
    e.preventDefault();e.stopPropagation();
    var today=(typeof WS_TODAY!=="undefined"&&WS_TODAY)
      ?WS_TODAY:new Date();
    state.wsCalYear=today.getFullYear();
    state.wsCalMonth=today.getMonth();
    if(typeof renderPreservingScroll==="function")
      renderPreservingScroll();
  },true);

  /* ---------- Lịch mobile: gọn ô tháng, thẻ tuần 7 ngày ---------- */
  function compactTimeText(txt){
    return String(txt||"").split("·").map(function(part){
      return part.trim().replace(/(^|\D)0(\d:\d\d)/g,"$1$2");
    }).filter(Boolean);
  }
  function enhanceSchedule(root){
    if(!root)return;
    var mobile=window.matchMedia
      &&window.matchMedia("(max-width:767px)").matches;
    root.querySelectorAll(".cal-day").forEach(function(cell){
      if(cell.getAttribute("data-v37"))return;
      cell.setAttribute("data-v37","1");
      cell.querySelectorAll(".shift-time").forEach(function(el){
        var txt=el.textContent.trim();
        if(txt==="Chưa chọn giờ"){
          el.textContent=mobile?"Chưa giờ":txt;return;
        }
        if(txt==="Nghỉ")return;
        var parts=compactTimeText(txt);
        if(parts.length)
          el.innerHTML=parts.map(function(x){
            return '<span class="vt-time-line">'
              +(typeof esc==="function"?esc(x):x)+'</span>';
          }).join("");
      });
      if(mobile){
        cell.querySelectorAll(".shift-tag").forEach(function(el){
          var code=el.querySelector(".shift-code");
          if(code){
            el.setAttribute("title",el.textContent.trim());
            el.innerHTML="";
            el.appendChild(code);
          }else if(el.textContent.trim()==="Parttime"){
            el.setAttribute("title","Parttime");
            el.textContent="PT";
          }
        });
        cell.querySelectorAll(".reg-mark").forEach(function(el){
          var txt=el.textContent;
          el.textContent=txt.indexOf("◐")>=0?"◐":"✓";
        });
      }
    });
    root.querySelectorAll("table.ws-week-table,table.week-table")
      .forEach(function(table){
        table.classList.remove("dt-table","vt-cards");
        var heads=Array.prototype.map.call(
          table.querySelectorAll("thead th"),
          function(th){
            var parts=th.innerHTML.split(/<br\s*\/?>/i)
              .map(function(x){
                return x.replace(/<[^>]+>/g,"").trim();})
              .filter(Boolean);
            return parts.slice(0,2).join("\n");
          });
        table.querySelectorAll("tbody tr,tfoot tr")
          .forEach(function(tr){
            Array.prototype.forEach.call(tr.children,
              function(td,i){
                if(i>0&&heads[i])
                  td.setAttribute("data-day",heads[i]);
              });
          });
        table.querySelectorAll(".wk-time").forEach(function(el){
          if(el.getAttribute("data-v37"))return;
          el.setAttribute("data-v37","1");
          var txt=el.textContent.trim();
          if(txt==="Chưa chọn giờ"){
            el.textContent=mobile?"Chưa giờ":txt;return;
          }
          if(txt==="Parttime"&&mobile){
            el.textContent="PT";return;
          }
          var parts=compactTimeText(txt);
          if(parts.length>1||/^\d/.test(txt))
            el.innerHTML=parts.map(function(x){
              return '<span class="vt-time-line">'
                +(typeof esc==="function"?esc(x):x)+'</span>';
            }).join("");
        });
        /* Bỏ bọc cuộn lồng nhau của adaptTables, giữ một vùng */
        var wrap=table.parentElement;
        if(wrap&&wrap.classList.contains("vt-table-scroll")){
          wrap.parentNode.insertBefore(table,wrap);
          wrap.remove();
          wrap=table.parentElement;
        }
        if(wrap&&!wrap.classList.contains("ws-week-scroll")){
          var scroll=document.createElement("div");
          scroll.className="ws-week-scroll";
          scroll.setAttribute("tabindex","0");
          scroll.setAttribute("aria-label",
            "Bảng lịch tuần, cuộn ngang để xem đủ ngày");
          wrap.insertBefore(scroll,table);
          scroll.appendChild(table);
        }
      });
  }
  if(typeof renderScreen==="function"){
    var origRenderScreen=renderScreen;
    renderScreen=function(){
      var out=origRenderScreen.apply(this,arguments);
      try{enhanceSchedule(document);}catch(e){}
      return out;
    };
  }
  /* Một số lớp nạp dữ liệu bọc renderScreen sau lớp này và gọi
     bản render cũ, bỏ qua enhance ở trên. Quan sát DOM lịch để
     gắn nhãn ngày/gọn giờ sau mọi lượt vẽ; data-v37 chống lặp. */
  var enhanceQueued=false,enhancing=false;
  function queueEnhance(){
    if(enhanceQueued||enhancing)return;
    if(!document.querySelector(".vt-schedule-v37"))return;
    enhanceQueued=true;
    setTimeout(function(){
      enhanceQueued=false;enhancing=true;
      try{enhanceSchedule(document);}catch(e){}
      enhancing=false;
    },30);
  }
  if(window.MutationObserver&&document.body){
    new MutationObserver(function(records){
      var hit=records.some(function(rec){
        return Array.prototype.some.call(rec.addedNodes||[],function(n){
          return n.nodeType===1&&((n.matches&&n.matches(".vt-schedule-v37"))
            ||(n.querySelector&&n.querySelector(".vt-schedule-v37"))
            ||(n.closest&&n.closest(".vt-schedule-v37")));});
      });
      if(hit)queueEnhance();
    }).observe(document.body,{childList:true,subtree:true});
  }
  var lastMobile=window.innerWidth<=767;
  window.addEventListener("resize",function(){
    var nowMobile=window.innerWidth<=767;
    if(nowMobile!==lastMobile){
      lastMobile=nowMobile;
      if(document.querySelector(".vt-schedule-v37")
          &&typeof renderPreservingScroll==="function")
        renderPreservingScroll();
    }
  });

  /* ---------- Gợi ý sản phẩm: neo theo khung nhìn ---------- */
  function positionCombo(combo){
    if(!combo)return;
    var input=combo.querySelector("[data-prod-input]");
    var menu=combo.querySelector(".prod-menu");
    if(!input||!menu||menu.hidden)return;
    var vv=window.visualViewport;
    var vw=vv?vv.width:window.innerWidth;
    var vh=vv?vv.height:window.innerHeight;
    var offX=vv?vv.offsetLeft:0,offY=vv?vv.offsetTop:0;
    var rect=input.getBoundingClientRect();
    var comboRect=combo.getBoundingClientRect();
    var margin=12;
    /* v39: dropdown rộng hết ô tìm/form PC + Mobile, không khóa
       430px làm thẻ hẹp nửa modal. Ô trong bảng hẹp thì mở rộng
       theo modal/dòng chứa, trần 760px để vẫn chuyên nghiệp. */
    var anchor=combo.closest(".modal,form,.kho-line,.weigh-line,.panel");
    var anchorRect=anchor?anchor.getBoundingClientRect():null;
    var formWidth=anchorRect
      ?Math.max(0,anchorRect.width-(vw<=767?20:32)):0;
    var width=Math.max(comboRect.width,rect.width,
      Math.min(formWidth,760));
    width=Math.min(width,vw-margin*2);
    var preferredLeft=width>comboRect.width+2&&anchorRect
      ?anchorRect.left+(vw<=767?10:16):comboRect.left;
    var left=Math.max(margin,
      Math.min(preferredLeft,vw-width-margin))+offX;
    var below=vh-(rect.bottom-offY)-margin-6;
    var above=(rect.top-offY)-margin-6;
    menu.style.position="fixed";
    menu.style.left=Math.round(left)+"px";
    menu.style.width=Math.round(width)+"px";
    menu.style.minWidth="0";
    menu.style.maxWidth=Math.round(vw-margin*2)+"px";
    menu.style.margin="0";
    menu.style.zIndex="10020";
    var desired=Math.min(340,menu.scrollHeight||340);
    if(below<220&&above>below){
      var maxH=Math.max(150,Math.min(340,above));
      menu.style.maxHeight=Math.round(maxH)+"px";
      menu.style.top=Math.round(
        rect.top-Math.min(desired,maxH)-6)+"px";
    }else{
      menu.style.maxHeight=Math.round(
        Math.max(150,Math.min(340,below)))+"px";
      menu.style.top=Math.round(rect.bottom+6)+"px";
    }
  }
  function positionOpenCombos(){
    document.querySelectorAll("[data-prod-combo]")
      .forEach(positionCombo);
  }
  if(typeof comboSelect==="function"){
    var origComboSelect=comboSelect;
    comboSelect=function(combo,opt,focusNext){
      var out=origComboSelect.apply(this,arguments);
      /* Tìm Neon trả về muộn từng vẽ lại menu sau khi đã chọn,
         menu bật lại che form. Chặn mở lại do lượt tìm cũ;
         người dùng chạm lại ô (showAll) vẫn mở bình thường. */
      if(combo)combo.setAttribute("data-v37-just-selected",
        String(Date.now()));
      return out;
    };
  }
  if(typeof comboRenderMenu==="function"){
    var origComboRenderMenu=comboRenderMenu;
    comboRenderMenu=function(combo,showAll){
      var just=combo&&Number(
        combo.getAttribute("data-v37-just-selected")||0);
      if(!showAll&&just&&Date.now()-just<1500){
        var menu0=combo.querySelector(".prod-menu");
        if(menu0)menu0.hidden=true;
        return;
      }
      var out=origComboRenderMenu.apply(this,arguments);
      positionCombo(combo);
      if(window.requestAnimationFrame)
        requestAnimationFrame(function(){
          positionCombo(combo);});
      return out;
    };
  }
  if(typeof comboClose==="function"){
    var origComboClose=comboClose;
    comboClose=function(combo){
      var out=origComboClose.apply(this,arguments);
      var menu=combo&&combo.querySelector(".prod-menu");
      if(menu){
        menu.style.position="";menu.style.left="";
        menu.style.top="";menu.style.width="";
        menu.style.maxWidth="";menu.style.maxHeight="";
      }
      return out;
    };
  }
  window.addEventListener("resize",positionOpenCombos);
  window.addEventListener("orientationchange",
    function(){setTimeout(positionOpenCombos,80);});
  document.addEventListener("scroll",function(e){
    if(e.target&&e.target.classList
        &&e.target.classList.contains("prod-menu"))return;
    positionOpenCombos();
  },true);
  if(window.visualViewport){
    window.visualViewport.addEventListener(
      "resize",positionOpenCombos);
    window.visualViewport.addEventListener(
      "scroll",positionOpenCombos);
  }
  window.vtPositionProductCombos=positionOpenCombos;
  try{enhanceSchedule(document);}catch(e){}
})();
