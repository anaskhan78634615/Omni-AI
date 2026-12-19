/* Recognize TeX before Markdown consumes backslash delimiters. */
function mathToken(src) {
  const pairs = [['\\[','\\]',true],['$$','$$',true],['\\(','\\)',false],['$','$',false]];
  for (const [open,close,display] of pairs) {
    if (!src.startsWith(open)) continue;
    if (open === '$' && /^\$\s/.test(src)) continue;
    let end = open.length;
    while ((end=src.indexOf(close,end)) !== -1) {
      let escapes=0; for(let j=end-1;j>=0 && src[j]==='\\';j--) escapes++;
      if(escapes%2===0) break;
      end+=close.length;
    }
    if(end<0) continue;
    const tex=src.slice(open.length,end);
    if(!tex.trim() || tex.length>8192 || (!display && tex.includes('\n'))) continue;
    if(open==='$' && (/\s$/.test(tex) || /\d/.test(src[end+1]||'') || !/[a-zA-Z\\=^_+*/-]/.test(tex))) continue;
    return {type:'omniMath',raw:src.slice(0,end+close.length),tex,display};
  }
}
if(window.marked?.use) window.marked.use({extensions:[{name:'omniMath',level:'inline',start(src){const i=src.search(/\\[\[(]|\$/);return i<0?undefined:i;},tokenizer:mathToken}]});
function renderMath(parent,t) {
  const el=document.createElement('span');el.className=t.display?'omni-math display':'omni-math';el.textContent=t.raw;parent.append(el);
  const mj=window.MathJax;
  if(!mj?.startup?.promise) return;
  mj.startup.promise.then(()=>{if(!el.isConnected)return;const node=mj.tex2svg(t.tex,{display:t.display});if(!node.querySelector('[data-mjx-error]'))el.replaceChildren(node);}).catch(()=>{});
}
/* Render Markdown using tokens and safe DOM construction; never insert model HTML. */
function renderMarkdown(target, source) {
  const text = String(source ?? '');
  if (!window.marked?.lexer) { target.textContent = text; return; }
  const append = (parent, tag, value) => { const el = document.createElement(tag); if (value !== undefined) el.textContent = value; parent.append(el); return el; };
  function walk(parent, tokens) {
    for (const t of tokens || []) {
      switch (t.type) {
        case 'omniMath': renderMath(parent,t); break;
        case 'space': case 'def': break;
        case 'heading': walk(append(parent, 'h'+Math.min(6,Math.max(1,t.depth))),t.tokens); break;
        case 'paragraph': walk(append(parent,'p'),t.tokens); break;
        case 'strong': case 'em': case 'del': walk(append(parent,t.type),t.tokens); break;
        case 'blockquote': walk(append(parent,'blockquote'),t.tokens); break;
        case 'hr': append(parent,'hr'); break;
        case 'br': append(parent,'br'); break;
        case 'code': append(append(parent,'pre'),'code',t.text); break;
        case 'codespan': append(parent,'code',t.text); break;
        case 'list': { const list=append(parent,t.ordered?'ol':'ul'); if(t.ordered && Number.isSafeInteger(Number(t.start))) list.start=Number(t.start); for(const item of t.items){const li=append(list,'li'); if(item.task) append(li,'span',item.checked?'☑ ':'☐ '); walk(li,item.tokens);} break; }
        case 'table': {const table=append(append(parent,'div'),'table');table.parentElement.className='md-table';const head=append(append(table,'thead'),'tr');for(const c of t.header)walk(append(head,'th'),c.tokens);const body=append(table,'tbody');for(const row of t.rows){const tr=append(body,'tr');for(const c of row)walk(append(tr,'td'),c.tokens);}break;}
        case 'link': {let url;try{url=new URL(t.href); }catch{} if(url && ['https:','http:'].includes(url.protocol)){const a=append(parent,'a');a.href=url.href;a.target='_blank';a.rel='noopener noreferrer';walk(a,t.tokens);}else walk(parent,t.tokens);break;}
        case 'image': append(parent,'span',t.text || '[Image]'); break;
        case 'text': case 'escape': if(t.tokens?.length)walk(parent,t.tokens);else {const value=t.text||'';parent.append(document.createTextNode(value.replace(/&(?:amp|lt|gt|quot|#39|#x27);/g,s=>({'&amp;':'&','&lt;':'<','&gt;':'>','&quot;':'"','&#39;':"'",'&#x27;':"'"})[s])));}break;
        default: parent.append(document.createTextNode(t.raw||t.text||''));
      }
    }
  }
  try { walk(target,window.marked.lexer(text,{...window.marked.defaults,gfm:true,breaks:true})); } catch { target.textContent=text; }
}
