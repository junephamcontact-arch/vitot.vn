"use strict";
function weighWaitCount(){
  return state.weighTickets.filter(function(x){return String(x.createdAt||"").slice(0,10)===new Date().toLocaleDateString("en-CA",{timeZone:"Asia/Bangkok"})&&x.lines.some(function(l){return l.st==="cho";});}).length;
}
