// One request for the manifest and all frame PNGs. No atlas size limits or
// sampling across adjacent cells. Individual images remain a fallback.
export function unpackFrames(data:ArrayBuffer,count:number,manifest:string) {
  const v=new DataView(data);
  if(v.getUint32(0)!==0x4b535331)throw Error('Frame pack signature');
  const start=8+count*4;
  let at=start+v.getUint32(4,true);
  if(at>data.byteLength || new TextDecoder().decode(new Uint8Array(data,start,at-start))!==manifest)
    throw Error('Frame pack does not match the artwork');
  const parts:Uint8Array[]=[];
  for(let i=0;i<count;i++){
    const size=v.getUint32(8+i*4,true);
    if(!size || at+size>data.byteLength)throw Error('Truncated frame pack');
    parts.push(new Uint8Array(data,at,size));
    at+=size;
  }
  return parts;
}
