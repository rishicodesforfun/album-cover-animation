import { Renderer } from '../engine/renderer.js';
import { dimensions } from '../engine/state.js';

export const webmTypes=['video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm'];
export function supportedWebM(){return typeof MediaRecorder==='undefined'?[]:webmTypes.filter(type=>MediaRecorder.isTypeSupported(type));}
const abort=signal=>{if(signal?.aborted)throw new DOMException('Export canceled.','AbortError');};
const tick=()=>new Promise(resolve=>setTimeout(resolve,0));
function png(canvas){return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error('Could not encode the PNG frame.')),'image/png'));}

export async function exportClip({image,effect,params,style,format,transparent=false,signal,onProgress=()=>{},onCodec=()=>{},maxSize}) {
 abort(signal);
 const canvas=document.createElement('canvas');
 // GIF uses a capped resolution to keep palette quantization feasible on phones.
 [canvas.width,canvas.height]=dimensions(style.aspect,image,maxSize??(format==='gif'?480:1080));
 const renderer=new Renderer(canvas);renderer.setImage(image);
 const frames=Math.round(style.duration*style.fps), render=i=>renderer.render(effect,params,style,i/style.fps,{transparent});
 try {
  if(format==='webm') {
   const types=supportedWebM().filter(t=>!transparent||t.includes('vp9'));
   if(!types.length)throw new Error('This browser cannot record this WebM format. Choose GIF or PNG sequence.');
   const stream=canvas.captureStream(style.fps);let recorder,lastError;
   for(const mimeType of types){try{recorder=new MediaRecorder(stream,{mimeType,videoBitsPerSecond:8_000_000});break;}catch(e){lastError=e;}}
   if(!recorder){stream.getTracks().forEach(t=>t.stop());throw lastError;}
   onCodec(recorder.mimeType);const chunks=[];recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
   try {
    await new Promise((resolve,reject)=>{
     let timer,settled=false;const start=performance.now();
     const cleanup=()=>{clearTimeout(timer);signal?.removeEventListener('abort',cancel);};
     const fail=error=>{if(settled)return;settled=true;cleanup();if(recorder.state!=='inactive')recorder.stop();reject(error);};
     const cancel=()=>fail(new DOMException('Export canceled.','AbortError'));
     recorder.onerror=e=>fail(e.error||new Error('The browser encoder failed. Try GIF or PNG sequence.'));
     recorder.onstop=()=>{if(!settled){settled=true;cleanup();resolve();}};
     signal?.addEventListener('abort',cancel,{once:true});
     const frame=()=>{if(settled)return;try{const elapsed=performance.now()-start;const i=Math.min(frames-1,Math.floor(elapsed/1000*style.fps));render(i);onProgress(Math.min(.99,elapsed/(style.duration*1000)));if(elapsed>=style.duration*1000){recorder.stop();return;}timer=setTimeout(frame,1000/style.fps);}catch(e){fail(e);}};
     render(0);recorder.start();frame();
    });
    if(!chunks.length)throw new Error('The browser produced an empty recording. Try PNG sequence.');
    onProgress(1);return new Blob(chunks,{type:recorder.mimeType});
   } finally {stream.getTracks().forEach(t=>t.stop());}
  }
  const read=document.createElement('canvas');read.width=canvas.width;read.height=canvas.height;const ctx=read.getContext('2d',{willReadFrequently:true});
  if(format==='gif') {
   const {GIFEncoder,quantize,applyPalette}=await import('gifenc');const gif=GIFEncoder();
   for(let i=0;i<frames;i++){
    abort(signal);render(i);ctx.clearRect(0,0,read.width,read.height);ctx.drawImage(canvas,0,0);
    const rgba=ctx.getImageData(0,0,read.width,read.height).data;
    const palette=quantize(rgba,transparent?255:256,{format:'rgb565'}),indexed=applyPalette(rgba,palette,'rgb565');
    let transparentIndex=0;if(transparent){transparentIndex=palette.length;palette.push([0,0,0]);for(let j=0;j<indexed.length;j++)if(rgba[j*4+3]<128)indexed[j]=transparentIndex;}
    gif.writeFrame(indexed,read.width,read.height,{palette,delay:1000/style.fps,repeat:0,transparent,transparentIndex,dispose:2});onProgress((i+1)/frames);await tick();
   }
   gif.finish();return new Blob([gif.bytesView()],{type:'image/gif'});
  }
  const {Zip,ZipPassThrough}=await import('fflate');const chunks=[];
  const done=new Promise((resolve,reject)=>{
   const zip=new Zip((err,data,final)=>{if(err)reject(err);else{chunks.push(data);if(final)resolve();}});
   (async()=>{try{for(let i=0;i<frames;i++){abort(signal);render(i);const blob=await png(canvas);const file=new ZipPassThrough(`frame-${String(i+1).padStart(4,'0')}.png`);zip.add(file);file.push(new Uint8Array(await blob.arrayBuffer()),true);onProgress((i+1)/frames);await tick();}zip.end();}catch(e){zip.terminate();reject(e);}})();
  });await done;return new Blob(chunks,{type:'application/zip'});
 } finally {renderer.dispose();canvas.width=canvas.height=1;}
}
