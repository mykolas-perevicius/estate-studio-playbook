export function addVideos(library,picks){
 const batch=picks.map((f,n)=>({id:'import-'+(library.length+n),imported:true,title:f.name.replace(/\.[^.]+$/,''),badge:'On this device',url:URL.createObjectURL(f),duration:0}));
 library.push(...batch);
 return batch;
}
