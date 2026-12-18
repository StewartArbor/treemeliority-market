// TreeMeliority Ads v0.4. Requires DB (D1) and ADMIN_PASSWORD (secret).
const BASE = '/ads';
const FORMATS = ['banner', 'square', 'native'];
const IDENTIFIER = /^[a-zA-Z0-9_-]{1,64}$/;
const COLOR = /^#[0-9a-fA-F]{6}$/;
const E = v => String(v ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const CHECK = v => v ? ' checked' : '';
const SEL = (a,b) => a === b ? ' selected' : '';
const H = {'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'};
const ADMIN_H = {...H,'Referrer-Policy':'same-origin','X-Frame-Options':'DENY','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'"};
function response(body,status=200,headers={}) { return new Response(body,{status,headers:{...H,...headers}}); }
function html(body,status=200,admin=false) { return response(body,status,{'Content-Type':'text/html; charset=utf-8',...(admin?ADMIN_H:{'Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; img-src https:; base-uri 'none'; form-action 'none'"})}); }
function validURL(v) { try { const u=new URL(v); return u.protocol==='https:' && !u.username && !u.password; } catch { return false; } }
function siteId(u) { const s=u.searchParams.get('site')||'unknown'; return IDENTIFIER.test(s)?s:'unknown'; }
function choose(rows) { let n=Math.random()*rows.reduce((a,c)=>a+c.weight,0); return rows.find(c=>(n-=c.weight)<0)||rows.at(-1); }
function trackable(c) { return c.type==='internal'||c.track_redirect===1; }
async function event(env,campaign,site,type) { try { await env.DB.prepare('INSERT INTO ad_events (campaign_id,site_id,event_type) VALUES (?,?,?)').bind(campaign,site,type).run(); } catch(e) { console.error('ad event failed',String(e)); } }
async function authorised(req,env) {
  if (!env.ADMIN_PASSWORD || env.ADMIN_PASSWORD.length<20) return false;
  const input=req.headers.get('Authorization')||'';
  if (!input.startsWith('Basic ')) return false;
  let supplied; try { supplied=atob(input.slice(6)); } catch { return false; }
  const enc=new TextEncoder();
  const [a,b]=await Promise.all([supplied,`admin:${env.ADMIN_PASSWORD}`].map(s=>crypto.subtle.digest('SHA-256',enc.encode(s))));
  const x=new Uint8Array(a),y=new Uint8Array(b); let diff=0;
  for(let i=0;i<x.length;i++) diff|=x[i]^y[i];
  return diff===0;
}
function loginRequired(env) { return !env.ADMIN_PASSWORD || env.ADMIN_PASSWORD.length<20
  ? response('Configure ADMIN_PASSWORD as a Worker secret (at least 20 characters).',503,ADMIN_H)
  : response('Authentication required.',401,{...ADMIN_H,'WWW-Authenticate':'Basic realm="TreeMeliority Ads", charset="UTF-8"'}); }
const STYLE = `
:root{color-scheme:dark;--bg:#101815;--panel:#19251f;--line:#34463b;--text:#e9eee9;--muted:#a5b7aa;--accent:#c7e6a2}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--text);font:15px/1.5 system-ui,sans-serif}main{max-width:1180px;margin:auto;padding:32px 20px 60px}header{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}h1{font:500 34px/1.1 Georgia,serif;margin:8px 0}h2{font-size:19px;margin:0 0 15px}h3{font-size:16px;margin:0 0 10px}p{margin:8px 0;color:var(--muted)}.eyebrow{font-size:11px;letter-spacing:2px;color:var(--accent)}a{color:var(--accent)}nav{display:flex;gap:16px;flex-wrap:wrap;margin:20px 0}section{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:20px;margin:16px 0;scroll-margin-top:12px}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:12px}.metric{background:#101b15;padding:15px;border-radius:8px;border:1px solid var(--line)}.metric strong{display:block;font-size:30px;color:var(--accent);font-variant-numeric:tabular-nums}.metric span,.muted{color:var(--muted);font-size:13px}.scroll{overflow:auto}table{border-collapse:collapse;width:100%;font-size:14px}th,td{text-align:left;padding:10px;border-bottom:1px solid var(--line);vertical-align:top}th{font-size:12px;color:var(--muted);white-space:nowrap}td.num{text-align:right;font-variant-numeric:tabular-nums}.status{color:var(--accent)}.inactive{color:var(--muted)}.formgrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:12px 18px}label{display:block;font-size:13px;color:var(--muted)}input:not([type=checkbox]),select,textarea{display:block;width:100%;margin:5px 0 0;background:#111b16;color:var(--text);border:1px solid #526557;border-radius:6px;padding:10px;font:inherit}input[type=checkbox]{accent-color:var(--accent)}button,.button{display:inline-block;background:var(--accent);color:#152217;font-weight:700;border:0;border-radius:6px;padding:10px 16px;cursor:pointer;text-decoration:none;margin-top:12px}.secondary{background:#293b2e;color:var(--accent);border:1px solid var(--line)}.note{border-left:3px solid var(--accent);padding:8px 12px;background:#111b16;color:var(--muted)}.error{border-left-color:#ed9c8a;color:#ffd3c9}code,textarea{font-family:ui-monospace,monospace}small{color:var(--muted)}@media(max-width:550px){main{padding:18px 12px}section{padding:14px}h1{font-size:27px}}
`;
function layout(title,body){return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${E(title)}</title><style>${STYLE}</style></head><body><main><header><div><div class="eyebrow">TREEMELIORITY / MARKET</div><h1>${E(title)}</h1></div><small>ADS ENGINE · v0.4</small></header>${body}</main></body></html>`;}
const AGG = `SUM(CASE WHEN event_type='impression' THEN 1 ELSE 0 END) AS impressions, SUM(CASE WHEN event_type='click' THEN 1 ELSE 0 END) AS clicks`;
const fmt=n=>Number(n||0).toLocaleString('en-US');
const ctr=r=>Number(r.impressions)>0 ? (100*Number(r.clicks||0)/Number(r.impressions)).toFixed(2)+'%' : '—';
const numberCells=r=>`<td class="num">${fmt(r.impressions)}</td><td class="num">${fmt(r.clicks)}</td><td class="num">${ctr(r)}</td>`;
function campaignForm(c){const edit=!!c; c=c||{id:'',type:'affiliate',title:'',description:'',url:'',color:'#263d32',weight:50,active:0,track_redirect:0,image_url:'',market_category:'fun',market_merchant:'',market_price:'',market_visible:1};return `
<h2>${edit?'Edit campaign: '+E(c.id):'Create campaign'}</h2>
<form method="post" action="${BASE}/admin/campaign">
<input type="hidden" name="mode" value="${edit?'edit':'new'}">
${edit?`<input type="hidden" name="id" value="${E(c.id)}">`:''}
<div class="formgrid">
<label>Campaign ID<input name="${edit?'display_id':'id'}" value="${E(c.id)}" ${edit?'disabled':'required pattern="[a-zA-Z0-9_-]{1,64}" maxlength="64" placeholder="temu-001"'}></label>
<label>Type<select name="type"><option value="affiliate"${SEL(c.type,'affiliate')}>Affiliate</option><option value="internal"${SEL(c.type,'internal')}>Internal promotion</option></select></label>
<label>Title<input name="title" required maxlength="120" value="${E(c.title)}"></label>
<label>Description<input name="description" maxlength="240" value="${E(c.description)}"></label>
<label>Destination URL (HTTPS)<input name="url" type="url" required maxlength="4000" value="${E(c.url)}"></label>
<label>Creative image URL (optional, HTTPS)<input name="image_url" type="url" maxlength="2000" value="${E(c.image_url)}"></label>
<label>Product category<select name="market_category"><option value="useful"${SEL(c.market_category,'useful')}>Useful Things</option><option value="fun"${SEL(c.market_category,'fun')}>Fun Finds</option></select></label>
<label>Shop name (optional)<input name="market_merchant" maxlength="60" value="${E(c.market_merchant)}" placeholder="Temu"></label>
<label>Price with currency (optional)<input name="market_price" maxlength="40" value="${E(c.market_price)}" placeholder="e.g. $12.00"></label>
<label>Background colour<input name="color" pattern="#[0-9a-fA-F]{6}" value="${E(c.color)}" required></label>
<label>Rotation weight (1–1000)<input name="weight" type="number" min="1" max="1000" required value="${E(c.weight)}"></label>
</div><p><label><input type="checkbox" name="active" value="1"${CHECK(c.active)}> Active — eligible for delivery</label></p>
<p><label><input type="checkbox" name="market_visible" value="1"${CHECK(c.market_visible)}> Show this product in Market</label></p>
<p class="muted">Only active affiliate campaigns marked Show this product in Market appear in the public catalogue.</p>
<p><label><input type="checkbox" name="track_redirect" value="1"${CHECK(c.track_redirect)}> Allow click-tracking redirect for affiliate link (only if programme permits)</label></p>
<p class="note">Internal promotions always use click tracking. New affiliate campaigns are inactive by default. Use approved links and creatives; direct affiliate links are not counted as clicks here.</p>
<button type="submit">${edit?'Save changes':'Create campaign'}</button> ${edit?`<a class="button secondary" href="${BASE}/admin#campaign-editor">Cancel</a>`:''}</form>`;}
async function dashboard(req,env,u){
  const days=['7','30','90','all'].includes(u.searchParams.get('days'))?u.searchParams.get('days'):'30';
  const where=days==='all'?'':` WHERE created_at >= datetime('now','-${days} days')`;
  const [campaigns,totals,publishers,byCampaign]=await env.DB.batch([
    env.DB.prepare(`SELECT c.*, COALESCE(p.category,'fun') AS market_category,
      COALESCE(p.merchant,'') AS market_merchant, COALESCE(p.price,'') AS market_price,
      COALESCE(p.visible,0) AS market_visible FROM ad_campaigns c
      LEFT JOIN market_products p ON p.campaign_id=c.id ORDER BY c.id`),
    env.DB.prepare(`SELECT ${AGG}, COUNT(DISTINCT site_id) AS sites FROM ad_events${where}`),
    env.DB.prepare(`SELECT site_id,${AGG} FROM ad_events${where} GROUP BY site_id ORDER BY impressions DESC,site_id LIMIT 200`),
    env.DB.prepare(`SELECT campaign_id,${AGG} FROM ad_events${where} GROUP BY campaign_id ORDER BY impressions DESC,campaign_id LIMIT 200`)
  ]);
  const cs=campaigns.results||[], t=totals.results[0]||{}, ps=publishers.results||[], bc=byCampaign.results||[];
  const edit=cs.find(c=>c.id===u.searchParams.get('edit'));
  const s=IDENTIFIER.test(u.searchParams.get('publisher')||'')?u.searchParams.get('publisher'):'core';
  const f=FORMATS.includes(u.searchParams.get('format'))?u.searchParams.get('format'):'banner';
  const adUrl=`${u.origin}${BASE}/${f}?site=${encodeURIComponent(s)}`;
  const snippet=`<iframe src="${adUrl}" width="${f==='square'?'300':'100%'}" height="${f==='square'?'270':'150'}" title="Advertisement" style="border:0;" loading="lazy"></iframe>`;
  const tablerows=(rows,key)=>rows.map(r=>`<tr><td>${E(r[key])}</td>${numberCells(r)}</tr>`).join('')||'<tr><td colspan="4">No events in this period.</td></tr>';
  return html(layout('Advertising console',`
<nav><a href="#overview">Overview</a><a href="#publishers">Publishers</a><a href="#campaigns">Campaigns</a><a href="#integration">Integration</a><a href="${BASE}/preview" target="_blank" rel="noopener">Preview active ads ↗</a></nav>
${u.searchParams.has('saved')?'<p class="note">Campaign saved.</p>':''}
<section id="overview"><h2>Overview</h2><form method="get" action="${BASE}/admin"><label>Reporting period<select name="days">${['7','30','90','all'].map(d=>`<option value="${d}"${SEL(days,d)}>${d==='all'?'All time':'Last '+d+' days'}</option>`).join('')}</select></label><button>Apply</button></form><div class="grid" style="margin-top:15px"><div class="metric"><strong>${fmt(t.impressions)}</strong><span>Ad deliveries</span></div><div class="metric"><strong>${fmt(t.clicks)}</strong><span>Tracked clicks</span></div><div class="metric"><strong>${ctr(t)}</strong><span>Tracked CTR</span></div><div class="metric"><strong>${fmt(t.sites)}</strong><span>Reporting publishers</span></div><div class="metric"><strong>${cs.filter(c=>c.active).length}</strong><span>Active campaigns now</span></div></div><p>Deliveries are not verified views. Clicks exclude direct affiliate links; no bot or duplicate filtering. UTC reporting.</p></section>
<section id="publishers"><h2>Publisher performance</h2><div class="scroll"><table><thead><tr><th>Publisher</th><th>Deliveries</th><th>Tracked clicks</th><th>CTR</th></tr></thead><tbody>${tablerows(ps,'site_id')}</tbody></table></div><p>Top 200 by deliveries. Publisher IDs are self-declared.</p></section>
<section><h2>Campaign performance</h2><div class="scroll"><table><thead><tr><th>Campaign ID</th><th>Deliveries</th><th>Tracked clicks</th><th>CTR</th></tr></thead><tbody>${tablerows(bc,'campaign_id')}</tbody></table></div><p>Top 200 by deliveries.</p></section>
<section id="campaigns"><h2>Campaign registry</h2><div class="scroll"><table><thead><tr><th>ID / Title</th><th>Type</th><th>Status</th><th>Weight</th><th>Click tracking</th><th>Market</th><th>Manage</th></tr></thead><tbody>${cs.map(c=>`<tr><td><strong>${E(c.id)}</strong><br><small>${E(c.title)}</small></td><td>${E(c.type)}</td><td class="${c.active?'status':'inactive'}">${c.active?'Active':'Paused'}</td><td>${c.weight}</td><td>${trackable(c)?'Redirect':'Direct'}</td><td>${c.type==='affiliate'&&c.active&&c.market_visible?'Listed':'—'}</td><td><a href="${BASE}/admin?days=${days}&amp;edit=${encodeURIComponent(c.id)}#campaign-editor">Edit</a></td></tr>`).join('')||'<tr><td colspan="7">No campaigns yet.</td></tr>'}</tbody></table></div><p>To pause a campaign, edit it and uncheck Active. Historical events remain intact.</p></section>
<section id="campaign-editor">${campaignForm(edit)}</section>
<section id="integration"><h2>Embed code generator</h2><form method="get" action="${BASE}/admin#integration"><input type="hidden" name="days" value="${days}"><div class="formgrid"><label>Publisher identifier<input name="publisher" value="${E(s)}" required maxlength="64" pattern="[a-zA-Z0-9_-]{1,64}"></label><label>Format<select name="format">${FORMATS.map(x=>`<option${SEL(f,x)}>${x}</option>`).join('')}</select></label></div><button>Generate</button></form><label>Copy this HTML into your website<textarea readonly rows="4">${E(snippet)}</textarea></label><p>Each new publisher only needs a unique identifier. No registration required.</p></section>
<section><h2>Revenue & creative storage</h2><p>Revenue import and image upload are not yet implemented. Use approved HTTPS creative URLs above and retain the merchant's own conversion reports.</p></section>`),200,true);
}
async function saveCampaign(req,env,u){
  if(req.headers.get('Origin')!==u.origin || !/^application\/x-www-form-urlencoded(?:;|$)/i.test(req.headers.get('Content-Type')||''))return response('Forbidden origin or content type.',403,ADMIN_H);
  const length=Number(req.headers.get('Content-Length')||0); if(length>16000)return response('Form too large.',413,ADMIN_H);
  const body=await req.text(); if(body.length>16000)return response('Form too large.',413,ADMIN_H);
  const p=new URLSearchParams(body), get=k=>(p.get(k)||'').trim();
  const id=get('id'), mode=get('mode'), type=get('type'), title=get('title'), description=get('description'), url=get('url'), color=get('color'), image=get('image_url'), weight=Number(get('weight')), active=get('active')==='1'?1:0, track=get('track_redirect')==='1'?1:0;
  function invalid(msg){return html(layout('Campaign not saved',`<p class="note error">${E(msg)}</p><p>Use your browser's Back button to correct the form.</p><a href="${BASE}/admin">Return to console</a>`),400,true);}
  if(!IDENTIFIER.test(id)||!['new','edit'].includes(mode)||!['affiliate','internal'].includes(type)||!title||title.length>120||description.length>240||url.length>4000||!validURL(url)||image.length>2000||(image&&!validURL(image))||!COLOR.test(color)||!Number.isInteger(weight)||weight<1||weight>1000)return invalid('Invalid campaign data. Check ID, HTTPS URLs, text lengths, colour and weight.');
  const existing=await env.DB.prepare('SELECT id FROM ad_campaigns WHERE id=?').bind(id).first();
  if(mode==='new'&&existing)return invalid('That campaign ID already exists. Choose another or edit the existing campaign.');
  if(mode==='edit'&&!existing)return invalid('Campaign no longer exists.');
  const category=get('market_category')||'fun', merchant=get('market_merchant'), price=get('market_price');
  const visible=type==='affiliate'&&get('market_visible')==='1'?1:0;
  if(!['useful','fun'].includes(category)||merchant.length>60||price.length>40)return invalid('Check product category, shop name and price.');
  const data=[type,title,description,url,color,weight,active,track,image];
  const campaignStatement=mode==='new'
    ? env.DB.prepare('INSERT INTO ad_campaigns (type,title,description,url,color,weight,active,track_redirect,image_url,id) VALUES (?,?,?,?,?,?,?,?,?,?)').bind(...data,id)
    : env.DB.prepare('UPDATE ad_campaigns SET type=?,title=?,description=?,url=?,color=?,weight=?,active=?,track_redirect=?,image_url=?,updated_at=CURRENT_TIMESTAMP WHERE id=?').bind(...data,id);
  const productStatement=env.DB.prepare(`INSERT INTO market_products (campaign_id,category,merchant,price,visible)
    VALUES (?,?,?,?,?) ON CONFLICT(campaign_id) DO UPDATE SET category=excluded.category,
    merchant=excluded.merchant,price=excluded.price,visible=excluded.visible`).bind(id,category,merchant,price,visible);
  await env.DB.batch([campaignStatement, productStatement]);
  return response(null,303,{...ADMIN_H,Location:`${BASE}/admin?saved=1#campaigns`});
}
// Additive and idempotent. This runs only for authenticated admin requests.
async function ensureMarketSchema(env) {
  await env.DB.prepare(`CREATE TABLE IF NOT EXISTS market_products (
    campaign_id TEXT PRIMARY KEY REFERENCES ad_campaigns(id) ON DELETE CASCADE,
    category TEXT NOT NULL DEFAULT 'fun' CHECK (category IN ('useful','fun')),
    merchant TEXT NOT NULL DEFAULT '',
    price TEXT NOT NULL DEFAULT '',
    visible INTEGER NOT NULL DEFAULT 0 CHECK (visible IN (0,1))
  )`).run();
}
async function catalogue(env) {
  const {results=[]}=await env.DB.prepare(`SELECT c.id,c.title,c.description,c.url,c.image_url,p.category,p.merchant,p.price
    FROM market_products p JOIN ad_campaigns c ON c.id=p.campaign_id
    WHERE p.visible=1 AND c.active=1 AND c.type='affiliate'
    ORDER BY c.updated_at DESC,c.id ASC`).all();
  const products=results.filter(c=>validURL(c.url)).map(c=>({
    id:c.id, title:c.title, description:c.description, url:c.url,
    image_url:c.image_url&&validURL(c.image_url)?c.image_url:'',
    category:c.category==='useful'?'useful':'fun', merchant:c.merchant, price:c.price
  }));
  return response(JSON.stringify({products}),200,{'Content-Type':'application/json; charset=utf-8'});
}
function renderAds(cs,u,site,format,preview){
  const cards=cs.map(c=>{
    const click=new URL(`${BASE}/click`,u.origin);click.searchParams.set('id',c.id);click.searchParams.set('site',site);
    const dest=preview||!trackable(c)?c.url:click.href;
    const image=c.image_url&&validURL(c.image_url)?`<img src="${E(c.image_url)}" alt="" referrerpolicy="no-referrer">`:'';
    return `<a class="ad" href="${E(dest)}" target="_blank" rel="noopener noreferrer${c.type==='affiliate'?' sponsored':''}" style="background:${COLOR.test(c.color)?c.color:'#263d32'}">${image}<div class="copy"><small>${c.type==='affiliate'?'ADVERTISEMENT · AFFILIATE LINK':'PROMOTION'}</small><strong>${E(c.title)}</strong><span>${E(c.description)}</span>${c.type==='affiliate'?'<span class="disclosure">We may earn a commission.</span>':''}<b>Explore →</b></div></a>`;
  }).join('');
  return html(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>TreeMeliority advertising</title><style>*{box-sizing:border-box}body{margin:0;font:14px Arial,sans-serif}.ad{display:flex;${format==='square'?'flex-direction:column;':''}align-items:center;gap:12px;min-height:${format==='square'?250:110}px;padding:12px;color:#fff;text-decoration:none;border-radius:8px;margin-bottom:4px}.copy{display:flex;flex-direction:column;gap:5px;min-width:0;overflow-wrap:anywhere}small{font-size:9px;letter-spacing:1.5px}strong{font-size:18px}span,b{font-size:13px}.disclosure{font-size:10px}.ad:hover{filter:brightness(1.15)}img{width:${format==='square'?'100%':'82px'};height:${format==='square'?'110px':'82px'};object-fit:contain;flex-shrink:0}</style></head><body>${cards}</body></html>`);
}
export default {
 async fetch(req,env,ctx){
  const u=new URL(req.url), path=u.pathname.replace(/\/$/,'')||'/';
  const admin=path===`${BASE}/admin`||path.startsWith(`${BASE}/admin/`);
  try{
   if(admin){
    if(u.protocol!=='https:')return response('HTTPS required.',403,ADMIN_H);
    if(!await authorised(req,env))return loginRequired(env);
    if((req.method==='GET'&&path===`${BASE}/admin`)||(req.method==='POST'&&path===`${BASE}/admin/campaign`))await ensureMarketSchema(env);
    if(req.method==='GET'&&path===`${BASE}/admin`)return await dashboard(req,env,u);
    if(req.method==='POST'&&path===`${BASE}/admin/campaign`)return await saveCampaign(req,env,u);
    return response('Not found.',404,ADMIN_H);
   }
   // A broad zone route may exist; leave the existing marketplace and other origins alone.
   if(!path.startsWith(`${BASE}/`) && !(path==='/'&&u.hostname.endsWith('.workers.dev')))return fetch(req);
   if(req.method!=='GET')return response('Method not allowed.',405,{'Allow':'GET'});
   if(path===`${BASE}/catalogue`)return await catalogue(env);
   const site=siteId(u);
   if(path===`${BASE}/click`){
    const id=u.searchParams.get('id')||''; if(!IDENTIFIER.test(id))return response('Campaign unavailable.',404);
    const c=await env.DB.prepare('SELECT * FROM ad_campaigns WHERE id=? AND active=1').bind(id).first();
    if(!c||!trackable(c)||!validURL(c.url))return response('Campaign unavailable.',404);
    ctx.waitUntil(event(env,c.id,site,'click'));
    return response(null,302,{Location:c.url});
   }
   const preview=path===`${BASE}/preview`;
   const format=path==='/'?'banner':path.slice(BASE.length+1);
   if(!preview&&!FORMATS.includes(format))return response('Not found.',404);
   const {results=[]}=await env.DB.prepare('SELECT * FROM ad_campaigns WHERE active=1 AND weight>0 ORDER BY id').all();
   const eligible=results.filter(c=>validURL(c.url));
   const selected=preview?eligible:[choose(eligible)].filter(Boolean);
   if(!preview&&selected.length)ctx.waitUntil(event(env,selected[0].id,site,'impression'));
   return renderAds(selected,u,site,format,preview);
  }catch(e){console.error('Worker failure',String(e));return response('Service temporarily unavailable. Check Worker logs and D1 migration.',503,admin?ADMIN_H:{});}
 }
};
