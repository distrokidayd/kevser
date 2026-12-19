const formats={
  "video/mp4":"video","video/webm":"video","video/quicktime":"video",
  "audio/mpeg":"audio","audio/mp4":"audio","audio/x-m4a":"audio","audio/ogg":"audio",
  "audio/wav":"audio","audio/x-wav":"audio","audio/webm":"audio",
  "image/jpeg":"image","image/png":"image","image/webp":"image"
};
export const accepted=Object.keys(formats).join(",");
export function mediaKind(file){
  return file?.size>0 && Object.hasOwn(formats,file.type)?formats[file.type]:null;
}
export function localSource(file,urls=URL){
  const url=urls.createObjectURL(file);
  return {file,url,release:()=>urls.revokeObjectURL(url)};
}
