// A fictional south-facing facade at 45° N. The dial reads local solar time.
// Equinoxes and solstices supply the four representative declinations.
const rad=Math.PI/180,latitude=45*rad;
export function solar(season,hour){
 const dec=[0,23.44,0,-23.44][season]*rad;
 const angle=(hour-12)*15*rad;
 const a=Math.sin(latitude),b=Math.cos(latitude),c=Math.cos(dec),d=Math.sin(dec);
 const halfDay=Math.acos(-Math.tan(latitude)*Math.tan(dec))/(15*rad);
 const x=c*Math.sin(angle),y=a*d+b*c*Math.cos(angle),z=b*d-a*c*Math.cos(angle);
 return {rise:12-halfDay,set:12+halfDay,direction:[x,y,z],altitude:Math.asin(y)};
}
export const validHour=h=>Number.isFinite(h)&&h>=0&&h<24&&Number.isInteger(h*20);
export const skyState=season=>['Rain','Clear','Rain','Snow'][season];
