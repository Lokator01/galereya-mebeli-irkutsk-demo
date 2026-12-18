// Both hinges have the same free travel; the damper catches at the last 23%.
// Integrate the two travel segments in position space, so the catch speed
// matches the incoming speed even if a slow frame crosses the boundary.
const freeClose=3.28,catchAt=.23,dampPower=3.8,dampTime=catchAt*dampPower/freeClose;
export function closeRemaining(remaining:number,seconds:number,soft:boolean){
if(!soft)return Math.max(0,remaining-freeClose*seconds);
const coast=Math.max(0,(remaining-catchAt)/freeClose);
if(coast>=seconds)return remaining-freeClose*seconds;
const left=dampTime*Math.pow(Math.min(catchAt,remaining)/catchAt,1/dampPower)-(seconds-coast);
const next=catchAt*Math.pow(Math.max(0,left)/dampTime,dampPower);
return next>.0005?next:0
}
