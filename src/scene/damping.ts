// Normalised demonstration travel, not a measured manufacturer's closing time.
// A spring takes up the free swing. The catch slows it over 5% of travel;
// the dashpot meters most of the final 18%, then seats the gasket quietly.
const free=3.28, metered=.35, catchAt=.23, cruiseAt=.18, seatAt=.03;
const brake=(free*free-metered*metered)/(2*(catchAt-cruiseAt));
const seatTime=2*seatAt/metered, cruiseTime=seatTime+(cruiseAt-seatAt)/metered;
const catchTime=cruiseTime+(free-metered)/brake;
function timeLeft(r:number){
 if(r>=catchAt)return catchTime+(r-catchAt)/free;
 if(r>=cruiseAt)return cruiseTime+(Math.sqrt(metered*metered+2*brake*(r-cruiseAt))-metered)/brake;
 if(r>=seatAt)return seatTime+(r-seatAt)/metered;
 return Math.sqrt(Math.max(0,r)/seatAt)*seatTime;
}
function distance(t:number){
 if(t>=catchTime)return catchAt+(t-catchTime)*free;
 if(t>=cruiseTime){const x=t-cruiseTime;return cruiseAt+metered*x+.5*brake*x*x}
 if(t>=seatTime)return seatAt+(t-seatTime)*metered;
 return seatAt*(Math.max(0,t)/seatTime)**2;
}
export function closeRemaining(remaining:number,seconds:number,soft:boolean){
 if(!soft)return Math.max(0,remaining-free*seconds);
 return distance(Math.max(0,timeLeft(remaining)-seconds));
}
