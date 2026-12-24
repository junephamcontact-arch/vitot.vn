"use strict";
function weighWaitCount(){
  return state.weighTickets.filter(function(x){return x.lines.some(function(l){return l.st==="cho";});}).length;
}
