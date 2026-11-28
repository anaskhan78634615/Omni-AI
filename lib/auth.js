// No in-app login. Fail closed unless deployment protection is explicitly configured.
module.exports=async(req,res)=>{if(process.env.OMNI_PRIVATE_DEPLOYMENT!=='true'||!process.env.SUPABASE_SERVICE_ROLE_KEY||!process.env.SUPABASE_URL){res.status(503).json({error:'Private deployment configuration required'});return null}return {id:'personal'};};
