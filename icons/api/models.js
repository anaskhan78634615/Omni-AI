module.exports=async(req,res)=>{try{const r=await fetch('https://openrouter.ai/api/v1/models');res.status(r.status).json(await r.json())}catch{res.status(502).json({error:'Catalogue unavailable'})}};
