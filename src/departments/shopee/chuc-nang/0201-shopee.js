"use strict";
function batchRemain(b){ return Math.round((b.inKg-b.outKg-b.leftKg-b.wasteKg)*100)/100; }
