module.exports=(req,res)=>res.json({chat:!!process.env.OPENROUTER_API_KEY,media:!!process.env.FAL_KEY});
