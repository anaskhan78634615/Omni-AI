const crypto = require('node:crypto');
const routes = {image:'fal-ai/flux/dev',video:'fal-ai/kling-video/v2.1/standard/text-to-video',audio:'fal-ai/elevenlabs/tts/multilingual-v2'};
const sign = (s,key) => crypto.createHmac('sha256',key).update(s).digest('hex');
module.exports = async (req,res) => {
  if(req.method !== 'POST') return res.status(405).json({error:'POST required'});
  const user=await require("../lib/auth")(req,res);if(!user)return;
  if(process.env.OMNI_MEDIA_REVIEWED!=='true')return res.status(503).json({error:'Media disabled pending safety review'});const key=process.env.FAL_KEY;
  if(!key) return res.status(503).json({error:'Configure FAL_KEY on the server'});
  const {kind,prompt,job}=req.body||{};
  if(!Object.hasOwn(routes,kind)) return res.status(400).json({error:'Unknown media type'});
  const headers={Authorization:'Key '+key,'Content-Type':'application/json'};
  try {
    let url, options={headers,signal:AbortSignal.timeout(20000)};
    if(job){
      if(typeof job.id!=='string'||! /^[a-zA-Z0-9_-]{1,100}$/.test(job.id)||job.sig!==sign(user.id+':'+kind+':'+job.id,key)) return res.status(400).json({error:'Invalid job'});
      const base='https://queue.fal.run/'+routes[kind].split('/').slice(0,2).join('/')+'/requests/'+job.id;
      const r=await fetch(base+'/status',options); const s=await r.json();
      if(!r.ok) throw Error('Provider status unavailable');
      if(s.status!=='COMPLETED') return res.json({status:s.status});
      url=base;
    }else{
      if(typeof prompt!=='string'||!prompt.trim()||prompt.length>2000) return res.status(400).json({error:'Enter a prompt of up to 2000 characters'});
      // Provider safety settings remain enabled. Require a separate safety review before public use.
      url='https://queue.fal.run/'+routes[kind];
      options={...options,method:'POST',body:JSON.stringify(kind==='audio'?{text:prompt}:kind==='image'?{prompt,enable_safety_checker:true}:{prompt})};
    }
    const r=await fetch(url,options);const d=await r.json();
    if(!r.ok) return res.status(502).json({error:'Media provider rejected the request; check model availability, credits and input.'});
    if(!job){if(!d.request_id)throw Error('Missing job ID');return res.json({job:{id:d.request_id,sig:sign(user.id+':'+kind+':'+d.request_id,key)}})}
    const media=kind==='image'?d.images?.[0]:kind==='video'?d.video:d.audio;
    if(!media?.url||!media.url.startsWith('https://')) throw Error('No supported media returned');
    const asset=await fetch(media.url,{signal:AbortSignal.timeout(25000)});
    if(!asset.ok)throw Error('Media download failed');
    const type=asset.headers.get('content-type')?.split(';')[0];
    const allowed={image:['image/jpeg','image/png','image/webp'],video:['video/mp4'],audio:['audio/mpeg','audio/wav','audio/mp4']};
    if(!allowed[kind].includes(type))throw Error('Unsupported media format');
    const chunks=[];let size=0;for await(const chunk of asset.body){size+=chunk.length;if(size>50*1024*1024)throw Error('Media exceeds 50 MB');chunks.push(chunk)}
    const path=user.id+'/'+job.id+'.'+({'image/jpeg':'jpg','image/png':'png','image/webp':'webp','video/mp4':'mp4','audio/mpeg':'mp3','audio/wav':'wav','audio/mp4':'m4a'}[type]);
    const base=process.env.SUPABASE_URL+'/storage/v1/object/';const h={Authorization:'Bearer '+process.env.SUPABASE_SERVICE_ROLE_KEY,apikey:process.env.SUPABASE_SERVICE_ROLE_KEY};
    const upload=await fetch(base+'generated/'+path,{method:'POST',headers:{...h,'Content-Type':type,'x-upsert':'true'},body:Buffer.concat(chunks)});if(!upload.ok)throw Error('Cloud media storage failed');
    const signed=await fetch(base+'sign/generated/'+path,{method:'POST',headers:{...h,'Content-Type':'application/json'},body:JSON.stringify({expiresIn:3600})});const result=await signed.json();if(!signed.ok||!result.signedURL)throw Error('Media link failed');
    return res.json({status:'COMPLETED',path,url:process.env.SUPABASE_URL+'/storage/v1'+result.signedURL});
  }catch(e){return res.status(502).json({error:e.message||'Media request failed'})}
};
