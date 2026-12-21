// TreeMeliority Ads v0.7. Requires DB (D1) and ADMIN_PASSWORD (secret).
const BASE = '/ads';
const FORMATS = ['banner', 'square', 'native'];
const IDENTIFIER = /^[a-zA-Z0-9_-]{1,64}$/;
const COLOR = /^#[0-9a-fA-F]{6}$/;
const E = v => String(v ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const CHECK = v => v ? ' checked' : '';
const SEL = (a,b) => a === b ? ' selected' : '';
const H = {'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'};
const ADMIN_H = {...H,'Referrer-Policy':'same-origin','X-Frame-Options':'DENY','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; script-src 'self'; connect-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'"};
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
function layout(title,body){return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${E(title)}</title><style>${STYLE}</style></head><body><main><header><div><div class="eyebrow">TREEMELIORITY / MARKET</div><h1>${E(title)}</h1></div><small>ADS ENGINE · v0.7</small></header>${body}</main></body></html>`;}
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
<label>Campaign ID<input name="${edit?'display_id':'id'}" value="${E(c.id)}" ${edit?'disabled':'pattern="[a-zA-Z0-9_-]{1,64}" maxlength="64" placeholder="Automatic if blank"'}></label>
<label>Type<select name="type"><option value="affiliate"${SEL(c.type,'affiliate')}>Affiliate</option><option value="internal"${SEL(c.type,'internal')}>Internal promotion</option></select></label>
<label>Title<input name="title" required maxlength="120" value="${E(c.title)}"></label>
<label>Description<input name="description" maxlength="240" value="${E(c.description)}"></label>
<label>Destination URL (HTTPS)<input name="url" type="url" required maxlength="4000" value="${E(c.url)}"></label>
<label>Creative image URL (optional, HTTPS)<input name="image_url" type="url" maxlength="2000" value="${E(c.image_url)}"></label>
<label>Product category<select name="market_category"><option value="useful"${SEL(c.market_category,'useful')}>Useful Things</option><option value="fun"${SEL(c.market_category,'fun')}>Fun Finds</option></select></label>
<label>Shop name (optional)<input name="market_merchant" list="shop-options" maxlength="60" value="${E(c.market_merchant)}" placeholder="Choose or type a shop"><datalist id="shop-options"><option value="Temu"><option value="AliExpress"></datalist></label>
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
  const publicProducts=cs.filter(c=>c.type==='affiliate'&&c.active&&c.market_visible&&c.weight>0&&validURL(c.url));
  const requested=u.searchParams.get('selection')||'all';
  const chosenProduct=requested.startsWith('item:')?publicProducts.find(c=>c.id===requested.slice(5)):null;
  const selection=requested==='products'?'products':chosenProduct?'item:'+chosenProduct.id:'all';
  const embedUrl=new URL(`${BASE}/${f}`,u.origin);
  embedUrl.searchParams.set('site',s);
  if(selection==='products')embedUrl.searchParams.set('pool','products');
  if(chosenProduct)embedUrl.searchParams.set('product',chosenProduct.id);
  const adUrl=embedUrl.href;
  const snippet=`<iframe src="${E(adUrl)}" width="${f==='square'?'300':'100%'}" height="${f==='square'?'270':'150'}" title="Advertisement" style="border:0;" loading="lazy"></iframe>`;
  const tablerows=(rows,key)=>rows.map(r=>`<tr><td>${E(r[key])}</td>${numberCells(r)}</tr>`).join('')||'<tr><td colspan="4">No events in this period.</td></tr>';
  return html(layout('Advertising console',`
<nav><a href="#overview">Overview</a><a href="#publishers">Publishers</a><a href="#campaigns">Campaigns</a><a href="/ads/admin/products">Products</a><a href="#integration">Integration</a><a href="${BASE}/preview" target="_blank" rel="noopener">Preview active ads ↗</a></nav>
${u.searchParams.has('saved')?'<p class="note">Campaign saved.</p>':''}
<section id="overview"><h2>Overview</h2><form method="get" action="${BASE}/admin"><label>Reporting period<select name="days">${['7','30','90','all'].map(d=>`<option value="${d}"${SEL(days,d)}>${d==='all'?'All time':'Last '+d+' days'}</option>`).join('')}</select></label><button>Apply</button></form><div class="grid" style="margin-top:15px"><div class="metric"><strong>${fmt(t.impressions)}</strong><span>Ad deliveries</span></div><div class="metric"><strong>${fmt(t.clicks)}</strong><span>Tracked clicks</span></div><div class="metric"><strong>${ctr(t)}</strong><span>Tracked CTR</span></div><div class="metric"><strong>${fmt(t.sites)}</strong><span>Reporting publishers</span></div><div class="metric"><strong>${cs.filter(c=>c.active).length}</strong><span>Active campaigns now</span></div></div><p>Deliveries are not verified views. Clicks exclude direct affiliate links; no bot or duplicate filtering. UTC reporting.</p></section>
<section id="publishers"><h2>Publisher performance</h2><div class="scroll"><table><thead><tr><th>Publisher</th><th>Deliveries</th><th>Tracked clicks</th><th>CTR</th></tr></thead><tbody>${tablerows(ps,'site_id')}</tbody></table></div><p>Top 200 by deliveries. Publisher IDs are self-declared.</p></section>
<section><h2>Campaign performance</h2><div class="scroll"><table><thead><tr><th>Campaign ID</th><th>Deliveries</th><th>Tracked clicks</th><th>CTR</th></tr></thead><tbody>${tablerows(bc,'campaign_id')}</tbody></table></div><p>Top 200 by deliveries.</p></section>
<section id="campaigns"><h2>Campaign registry</h2><a class="button secondary" href="/ads/admin/products">Open product table</a><div class="scroll"><table><thead><tr><th>ID / Title</th><th>Type</th><th>Status</th><th>Weight</th><th>Click tracking</th><th>Market</th><th>Manage</th></tr></thead><tbody>${cs.map(c=>`<tr><td><strong>${E(c.id)}</strong><br><small>${E(c.title)}</small></td><td>${E(c.type)}</td><td class="${c.active?'status':'inactive'}">${c.active?'Active':'Paused'}</td><td>${c.weight}</td><td>${trackable(c)?'Redirect':'Direct'}</td><td>${c.type==='affiliate'&&c.active&&c.market_visible?'Listed':'—'}</td><td><a href="${BASE}/admin?days=${days}&amp;edit=${encodeURIComponent(c.id)}#campaign-editor">Edit</a></td></tr>`).join('')||'<tr><td colspan="7">No campaigns yet.</td></tr>'}</tbody></table></div><p>To pause a campaign, edit it and uncheck Active. Historical events remain intact.</p></section>
<section id="campaign-editor">${campaignForm(edit)}</section>
<section id="integration"><h2>Embed code generator</h2><form method="get" action="${BASE}/admin#integration"><input type="hidden" name="days" value="${days}"><div class="formgrid"><label>Publisher identifier<input name="publisher" value="${E(s)}" required maxlength="64" pattern="[a-zA-Z0-9_-]{1,64}"></label><label>Format<select name="format">${FORMATS.map(x=>`<option${SEL(f,x)}>${x}</option>`).join('')}</select></label><label>What to display<select name="selection"><option value="all"${SEL(selection,'all')}>All active ads</option><option value="products"${SEL(selection,'products')}>Random Market products only</option>${publicProducts.map(c=>`<option value="item:${E(c.id)}"${SEL(selection,'item:'+c.id)}>${E(c.title)} (${E(c.id)})</option>`).join('')}</select></label></div><button>Generate</button></form><label>Copy this HTML into your website<textarea readonly rows="4">${E(snippet)}</textarea></label><p>Each new publisher only needs a unique identifier. No registration required.</p></section>
<section><h2>Revenue & creative storage</h2><p>Revenue import and image upload are not yet implemented. Use approved HTTPS creative URLs above and retain the merchant's own conversion reports.</p></section>`),200,true);
}
async function saveCampaign(req,env,u){
  if(req.headers.get('Origin')!==u.origin || !/^application\/x-www-form-urlencoded(?:;|$)/i.test(req.headers.get('Content-Type')||''))return response('Forbidden origin or content type.',403,ADMIN_H);
  const length=Number(req.headers.get('Content-Length')||0); if(length>16000)return response('Form too large.',413,ADMIN_H);
  const body=await req.text(); if(body.length>16000)return response('Form too large.',413,ADMIN_H);
  const p=new URLSearchParams(body), get=k=>(p.get(k)||'').trim();
  const mode=get('mode'), type=get('type');
  const id=get('id')||(mode==='new'?(type==='affiliate'?'product-':'campaign-')+crypto.randomUUID():'');
  const title=get('title'), description=get('description'), url=get('url'), color=get('color'), image=get('image_url'), weight=Number(get('weight')), active=get('active')==='1'?1:0, track=get('track_redirect')==='1'?1:0;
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
const BULK_MAX = 20;
const BULK_SELECT = `SELECT c.id,c.title,c.description,c.url,c.image_url,c.active,c.updated_at AS revision,
 COALESCE(p.category,'fun') AS category, COALESCE(p.merchant,'') AS merchant,
 COALESCE(p.price,'') AS price, COALESCE(p.visible,0) AS visible
 FROM ad_campaigns c LEFT JOIN market_products p ON p.campaign_id=c.id`;
function bulkJSON(payload,status=200) {
 return response(JSON.stringify(payload),status,{...ADMIN_H,'Content-Type':'application/json; charset=utf-8'});
}
async function bulkData(env) {
 const {results=[]}=await env.DB.prepare(BULK_SELECT+" WHERE c.type='affiliate' ORDER BY c.updated_at DESC,c.id").all();
 return bulkJSON({products:results});
}
async function bulkSave(req,env,u) {
 if(req.headers.get('Origin')!==u.origin||!/^application\/json(?:;|$)/i.test(req.headers.get('Content-Type')||''))return bulkJSON({error:'Forbidden origin or content type.'},403);
 if(Number(req.headers.get('Content-Length')||0)>150000)return bulkJSON({error:'The batch is too large.'},413);
 const text=await req.text();if(text.length>150000)return bulkJSON({error:'The batch is too large.'},413);
 let payload;try{payload=JSON.parse(text);}catch{return bulkJSON({error:'Invalid request.'},400);}
 const list=payload?.products;
 if(!Array.isArray(list)||list.length<1||list.length>BULK_MAX)return bulkJSON({error:'Save 1–20 products per request.'},400);
 const cleaned=[], ids=new Set();
 for(const item of list){
  if(!item||typeof item!=='object'||Array.isArray(item))return bulkJSON({error:'Invalid product.'},400);
  const field=k=>typeof item[k]==='string'?item[k].trim():'';
  const p={id:field('id'),title:field('title'),description:field('description'),url:field('url'),image_url:field('image_url'),price:field('price'),merchant:field('merchant'),category:field('category'),active:item.active===true,visible:item.visible===true,revision:item.revision??null};
  const label=p.title||p.id||'Product';
  if(!IDENTIFIER.test(p.id)||ids.has(p.id)||!p.title||p.title.length>120||p.description.length>240||!validURL(p.url)||p.url.length>4000||(p.image_url&&!validURL(p.image_url))||p.image_url.length>2000||p.price.length>40||p.merchant.length>60||!['useful','fun'].includes(p.category)||typeof item.active!=='boolean'||typeof item.visible!=='boolean'||(p.revision!==null&&typeof p.revision!=='string'))return bulkJSON({error:'Check product: '+label+'. A unique ID, title, valid HTTPS URLs and category are required.'},400);
  ids.add(p.id);cleaned.push(p);
 }
 const keys=[...ids], marks=keys.map(()=>'?').join(',');
 const {results=[]}=await env.DB.prepare(`SELECT id,type,updated_at FROM ad_campaigns WHERE id IN (${marks})`).bind(...keys).all();
 const existing=new Map(results.map(x=>[x.id,x]));
 for(const p of cleaned){
  const old=existing.get(p.id);
  if(old&&old.type!=='affiliate')return bulkJSON({error:'Campaign ID '+p.id+' belongs to an internal promotion. Choose a different ID.'},409);
  if(old&&p.revision!==old.updated_at)return bulkJSON({error:'Product '+p.id+' changed since the table was opened. Reload before editing it.'},409);
  if(!old&&p.revision!==null)return bulkJSON({error:'Product '+p.id+' no longer exists.'},409);
 }
 const statements=[];
 for(const p of cleaned){
  if(existing.has(p.id)){
    // Preserve ad settings, but disable an approved redirect if the destination changes.
    statements.push(env.DB.prepare(`UPDATE ad_campaigns SET title=?,description=?,track_redirect=CASE WHEN url=? THEN track_redirect ELSE 0 END,url=?,image_url=?,active=?,updated_at=STRFTIME('%Y-%m-%d %H:%M:%f','now') WHERE id=? AND type='affiliate'`).bind(p.title,p.description,p.url,p.url,p.image_url,p.active?1:0,p.id));
  }else{
    statements.push(env.DB.prepare(`INSERT INTO ad_campaigns (id,type,title,description,url,image_url,color,weight,active,track_redirect,updated_at) VALUES (?,'affiliate',?,?,?,?, '#263d32',50,?,0,STRFTIME('%Y-%m-%d %H:%M:%f','now'))`).bind(p.id,p.title,p.description,p.url,p.image_url,p.active?1:0));
  }
  statements.push(env.DB.prepare(`INSERT INTO market_products (campaign_id,category,merchant,price,visible) VALUES (?,?,?,?,?) ON CONFLICT(campaign_id) DO UPDATE SET category=excluded.category,merchant=excluded.merchant,price=excluded.price,visible=excluded.visible`).bind(p.id,p.category,p.merchant,p.price,p.visible?1:0));
 }
 await env.DB.batch(statements);
 const saved=await env.DB.prepare(BULK_SELECT+` WHERE c.type='affiliate' AND c.id IN (${marks})`).bind(...keys).all();
 return bulkJSON({saved:cleaned.length,products:saved.results||[]});
}
function bulkPage(){
 return html(layout('Products',`
 <style>
 [hidden]{display:none!important}
 .row-actions{display:flex;gap:5px;flex-wrap:wrap;margin-top:6px}.row-actions button{margin-top:0;font-size:12px;padding:6px 10px}.row-actions button:disabled{opacity:.45;cursor:not-allowed}.product-state{color:#c7e6a2;font-weight:700}
 .product-id{font:11px/1.4 ui-monospace,monospace;overflow-wrap:anywhere;color:#a5b7aa}.item-page-link{font-size:12px;padding:6px 4px;align-self:center}
 .product-tools{display:flex;align-items:center;flex-wrap:wrap;gap:8px;margin-block:10px}
 .product-tools button,.product-tools .button,.review-footer button{margin-top:0}
 .product-tools button:disabled{opacity:.45;cursor:not-allowed}
 .product-tools input[type=search]{margin:0;max-width:260px}
 .bulk-paste{width:100%;min-height:120px;resize:vertical}
 .bulk-table{width:100%;min-width:1550px;border-collapse:separate;border-spacing:0;font-size:13px}
 .bulk-table th{white-space:nowrap;background:#19251f;position:sticky;top:0;z-index:1}
 .bulk-table td,.bulk-table th{padding:8px 6px}
 .bulk-table input:not([type=checkbox]),.bulk-table select,.bulk-table textarea{margin:0;font-size:13px;padding:8px;min-width:110px}
 .bulk-table td:nth-child(2){min-width:240px}.bulk-table td:nth-child(3){min-width:250px}
 .bulk-table td:nth-child(4),.bulk-table td:nth-child(5){min-width:220px}
 .bulk-table td:nth-child(6){min-width:100px}.bulk-table td:nth-child(7){min-width:155px}
 .bulk-table td:nth-child(8){min-width:135px}
 .bulk-table td small{display:block;margin-top:4px}.bulk-table input[type=checkbox]{width:18px;height:18px}
 .changed-row td{background:#263a2c}.bulk-scroll{overflow:auto;max-height:65vh;overscroll-behavior:contain;border:1px solid #34463b;border-radius:8px}
 #bulk-review{background:#19251f;color:#e9eee9;border:1px solid #526557;border-radius:12px;padding:24px;max-width:min(600px,calc(100% - 32px))}
 #bulk-review::backdrop{background:#0009}#bulk-review-list{max-height:50vh;overflow:auto;padding-left:20px}
 #bulk-review-list li{margin-bottom:8px}.review-footer{display:flex;gap:10px;flex-wrap:wrap}
 @media(max-width:550px){.product-tools button{font-size:13px;padding:9px 11px}}
 </style>
 <nav><a href="/ads/admin">Overview</a><a href="/ads/admin#campaigns">Campaigns</a><a href="/ads/admin/products" aria-current="page">Products</a><a href="/" target="_blank" rel="noopener">View Market ↗</a></nav>
 <section><h2>Paste products</h2>
 <label for="bulk-paste">Paste a product listing, a Markdown table, or spreadsheet rows (Title, Description, Affiliate link, Image URL, Price, Shop, Category).</label>
 <textarea id="bulk-paste" class="bulk-paste" placeholder="Paste your data here"></textarea>
 <div class="product-tools"><input id="import-file" type="file" accept=".csv,.tsv,text/csv,text/tab-separated-values" hidden><button id="choose-file" class="secondary" type="button">Choose CSV/TSV file</button><button id="import-rows" type="button">Import rows</button><button id="quick-paste" class="secondary" type="button">Quick Paste listing</button><button id="add-row" class="secondary" type="button">Add blank row</button></div>
 <small>Each product receives a permanent ID. Publish it to start showing ads and unlock its shareable item link.</small>
 </section>
 <section><h2>Product table</h2><p id="bulk-status" class="note" role="status" hidden></p>
 <div class="product-tools"><input id="bulk-search" type="search" placeholder="Search products" aria-label="Search products"><button id="export-rows" class="secondary" type="button">Export CSV</button><button id="review-changes" type="button" disabled>Review changes</button></div>
 <div class="product-tools"><span id="selection-count" class="muted">0 selected</span><button id="publish-selected" type="button" disabled>Publish selected</button><button id="unpublish-selected" class="secondary" type="button" disabled>Unpublish selected</button><button id="discard-selected" class="secondary" type="button" disabled>Discard edits</button></div>
 <div class="bulk-scroll"><table class="bulk-table"><thead><tr><th><input id="select-all" type="checkbox" aria-label="Select all visible products"></th><th>Title</th><th>Description</th><th>Affiliate link</th><th>Image URL</th><th>Price</th><th>Shop</th><th>Category</th></tr></thead><tbody id="bulk-rows"></tbody></table></div>
 </section>
 <dialog id="bulk-review"><h2>Review changes</h2><ul id="bulk-review-list"></ul><div class="review-footer"><button id="commit-changes" type="button">Save changes</button><button id="cancel-review" class="secondary" type="button">Back</button></div></dialog>
 <script src="/ads/admin/products.js" defer></script>
 `),200,true);
}
const BULK_CLIENT = "/* TreeMeliority product table. Parsing and staging are local; no AI service. */\nconst ORDER = ['title','description','url','image_url','price','merchant','category'];\nconst EXPORT = ['id',...ORDER,'active','visible'];\nconst INPUT_LABELS = {title:'Title',description:'Description',url:'Affiliate link',image_url:'Image URL',price:'Price',merchant:'Shop',category:'Category'};\nconst LIMITS = {title:120,description:240,url:4000,image_url:2000,price:40,merchant:60};\nconst aliases = {\n  id:'id', 'campaign id':'id', 'product id':'id', 'item id':'id', title:'title', name:'title', 'product title':'title','product name':'title',\n  description:'description', note:'description', 'promotional text':'description',\n  url:'url', link:'url', 'affiliate url':'url','affiliate link':'url','product link':'url','product url':'url','destination url':'url',\n  image:'image_url', photo:'image_url', 'image url':'image_url','photo url':'image_url','creative image url':'image_url',\n  price:'price', shop:'merchant', merchant:'merchant','shop name':'merchant',store:'merchant',\n  category:'category',shelf:'category',active:'active',live:'active',visible:'visible',market:'visible','show in market':'visible','publish':'visible'\n};\nfunction normalizeKey(s){return String(s).replace(/^\\uFEFF/,'').trim().toLowerCase().replace(/[_-]+/g,' ').replace(/\\s+/g,' ');}\nfunction normalizedCategory(v){return /^(useful(?: things)?|essentials)$/i.test(String(v).trim())?'useful':'fun';}\nfunction flag(v, fallback){const s=String(v??'').trim().toLowerCase();if(['1','true','yes','active','on','checked','✓'].includes(s))return true;if(['0','false','no','paused','off','unchecked'].includes(s))return false;return fallback;}\nfunction validURL(v){try{const u=new URL(v);return u.protocol==='https:'&&!u.username&&!u.password;}catch{return false;}}\nfunction newId(){return 'product-'+crypto.randomUUID();}\nfunction cleanCell(v){\n  let t=String(v??'').replace(/<br\\s*\\/?\\s*>/gi,' ').trim();\n  const link=t.match(/^\\[([^\\]]*)\\]\\((https:\\/\\/.+)\\)$/i);\n  if(link&&validURL(link[2]))t=link[2];\n  return t.replace(/^\\*\\*([\\s\\S]+)\\*\\*$/,'$1').trim();\n}\nfunction merchantName(v){\n  const t=String(v??'').trim();\n  if(/^temu$/i.test(t))return 'Temu';\n  if(/^ali\\s*express$/i.test(t))return 'AliExpress';\n  return t;\n}\nfunction inferMerchant(url){\n  try{\n    const h=new URL(url).hostname.toLowerCase();\n    if(['temu.com','temu.to'].some(d=>h===d||h.endsWith('.'+d)))return 'Temu';\n    if(['aliexpress.com','aliexpress.ru','ali.ski'].some(d=>h===d||h.endsWith('.'+d)))return 'AliExpress';\n  }catch(_){}\n  return '';\n}\nfunction isPriceLine(v){\n  const unit='(?:US\\\\$|CA\\\\$|AU\\\\$|\\\\$|USD|EUR|GBP|KZT|₸|€|£|тг\\\\.?|₽|RUB|CNY|¥)';\n  const number='(?:\\\\d+(?:[ ,.]\\\\d+)*|\\\\d*\\\\.\\\\d+)';\n  return new RegExp('^(?:'+unit+'\\\\s*'+number+'|'+number+'\\\\s*'+unit+')$','i').test(String(v).trim());\n}\nfunction isMarkdownTable(text){\n  return String(text).split(/\\r?\\n/).some(line=>/^\\s*\\|.+\\|\\s*$/.test(line));\n}\nfunction parseMarkdownTable(text){\n  const rows=[];\n  for(const line of String(text).split(/\\r?\\n/)){\n    const t=line.trim();if(!t.startsWith('|')||!t.endsWith('|'))continue;\n    const cells=[];let cell='';\n    for(let n=1;n<t.length-1;n++){\n      const ch=t[n];\n      if(ch==='\\\\'&&t[n+1]==='|'){cell+='|';n++;}\n      else if(ch==='|'){cells.push(cleanCell(cell));cell='';}\n      else cell+=ch;\n    }\n    cells.push(cleanCell(cell));\n    if(cells.every(c=>/^:?-{3,}:?$/.test(c)))continue;\n    if(cells.some(c=>c!==''))rows.push(cells);\n  }\n  return rows;\n}\nfunction makeDraft(fields={}){\n  const row={id:fields.id||newId(),title:'',description:'',url:'',image_url:'',price:'',merchant:'',category:'fun',active:false,visible:true,revision:null};\n  for(const k of ORDER)if(fields[k]!=null)row[k]=String(fields[k]).trim();\n  row.category=normalizedCategory(row.category);\n  row.merchant=merchantName(row.merchant)||inferMerchant(row.url);\n  row.active=flag(fields.active,row.active);row.visible=flag(fields.visible,row.visible);\n  return row;\n}\nfunction parseDelimited(text){\n  const input=String(text).replace(/^\\uFEFF/,'').replace(/^[\\r\\n]+|[\\r\\n]+$/g,'');\n  if(!input)return [];\n  let quote=false, tabs=0, commas=0;\n  for(let n=0;n<input.length;n++){const c=input[n];if(c==='\"'){if(quote&&input[n+1]==='\"')n++;else quote=!quote;}else if(!quote){if(c==='\\n'||c==='\\r')break;if(c==='\\t')tabs++;if(c===',')commas++;}}\n  const sep=tabs?'\\t':',';const rows=[];let row=[],cell='',quoted=false,atStart=true;\n  for(let n=0;n<input.length;n++){\n    const c=input[n];\n    if(c==='\"'&&atStart&&!quoted){quoted=true;atStart=false;}\n    else if(c==='\"'&&quoted){if(input[n+1]==='\"'){cell+='\"';n++;}else quoted=false;}\n    else if(!quoted&&c===sep){row.push(cell);cell='';atStart=true;}\n    else if(!quoted&&(c==='\\n'||c==='\\r')){if(c==='\\r'&&input[n+1]==='\\n')n++;row.push(cell);if(row.some(x=>x.trim()))rows.push(row);row=[];cell='';atStart=true;}\n    else{cell+=c;atStart=false;}\n  }\n  if(quoted)throw Error('A quoted cell is unfinished.');\n  row.push(cell);if(row.some(x=>x.trim()))rows.push(row);\n  return rows;\n}\nfunction parseImport(text){\n  const matrix=isMarkdownTable(text)?parseMarkdownTable(text):parseDelimited(text);if(!matrix.length)return [];\n  const possible=matrix[0].map(v=>aliases[normalizeKey(v)]);\n  const hasHeader=possible.includes('title')&&possible.includes('url');\n  const keys=hasHeader?possible:ORDER;\n  if(hasHeader&&new Set(keys.filter(Boolean)).size!==keys.filter(Boolean).length)throw Error('The header contains duplicate columns.');\n  const lines=hasHeader?matrix.slice(1):matrix;\n  if(lines.length>100)throw Error('Paste at most 100 rows at once.');\n  return lines.map((cells,n)=>{\n    if(cells.length>keys.length)throw Error('Row '+(n+1)+' has too many columns. Use a header or quote cells containing commas.');\n    const raw={};cells.forEach((cell,j)=>{const k=keys[j];if(k)raw[k]=cleanCell(cell);});\n    // Do not infer a title or URL from arbitrary pasted fields.\n    if(!raw.title)throw Error('Row '+(n+1)+' needs a title.');\n    if(raw.merchant)raw.merchant=merchantName(raw.merchant);\n    else if(inferMerchant(raw.url))raw.merchant=inferMerchant(raw.url);\n    return raw;\n  });\n}\nfunction shortText(v,limit){\n  v=String(v||'').trim();if(v.length<=limit)return v;\n  const sub=v.slice(0,limit);const end=sub.lastIndexOf(' ');return end>limit*0.65?sub.slice(0,end):sub;\n}\nfunction parseListing(text){\n  const lines=String(text).replace(/\\r/g,'').split('\\n').map(x=>x.replace(/^\\s*#+\\s+/,'').replace(/\\*\\*/g,'').replace(/\\\\$/,'').trim()).filter(Boolean);\n  if(!lines.length)throw Error('Paste a product listing first.');\n  const fields={},others=[],links=[],prices=[];\n  for(let n=0;n<lines.length;n++){\n    const line=lines[n];const match=line.match(/^([^:]{1,50}):\\s*(.*)$/);\n    const field=match?aliases[normalizeKey(match[1])]:aliases[normalizeKey(line)];\n    if(field){\n      const val=match&&match[2]?match[2]:lines[n+1]||'';\n      if(!(match&&match[2])&&n+1<lines.length)n++;\n      if(val)fields[field]=cleanCell(val);\n    }else if(validURL(cleanCell(line)))links.push(cleanCell(line));\n    else if(/^(temu|ali\\s*express)$/i.test(line))fields.merchant=merchantName(line);\n    else if(isPriceLine(line))prices.push(line);\n    else others.push(cleanCell(line));\n  }\n  if(!fields.title&&others.length)fields.title=others.shift();\n  if(!fields.title)throw Error('No product title found. Add a title to the listing.');\n  const images=links.filter(x=>/\\.(?:png|jpe?g|webp|gif|avif)(?:[?#]|$)/i.test(x));\n  const destinations=links.filter(x=>!images.includes(x));\n  if(!fields.url&&destinations.length===1)fields.url=destinations[0];\n  if(!fields.image_url&&images.length===1)fields.image_url=images[0];\n  if(!fields.price&&prices.length===1)fields.price=prices[0];\n  fields.merchant=merchantName(fields.merchant)||inferMerchant(fields.url);\n  if(!fields.description&&others.length)fields.description=others.slice(0,6).join(' · ');\n  fields.title=shortText(fields.title,LIMITS.title);fields.description=shortText(fields.description,LIMITS.description);\n  return fields;\n}\n// RFC-style CSV, neutralizing spreadsheet formula prefixes in exported data.\nfunction csvCell(value){let s=String(value??'');if(/^\\s*[=+@-]/.test(s))s=\"'\"+s;return '\"'+s.replace(/\"/g,'\"\"')+'\"';}\nfunction csv(rows){return EXPORT.map(csvCell).join(',')+'\\r\\n'+rows.map(r=>EXPORT.map(k=>csvCell(r[k])).join(',')).join('\\r\\n');}\n\n(() => {\n  const box=document.getElementById('bulk-rows');\n  if(!box)return;\n  const paste=document.getElementById('bulk-paste'), status=document.getElementById('bulk-status'), query=document.getElementById('bulk-search');\n  const review=document.getElementById('review-changes'), dialog=document.getElementById('bulk-review'), reviewList=document.getElementById('bulk-review-list'), save=document.getElementById('commit-changes');\n  const selected=new Set();\n  let baseline=new Map(), rows=[], loading=true, saving=false;\n  function say(message,error=false){status.textContent=message;status.className=error?'note error':'note';status.hidden=!message;}\n  function fieldValues(r){return EXPORT.map(k=>r[k]);}\n  function dirty(r){const old=baseline.get(r.id);return !old||JSON.stringify(fieldValues(r))!==JSON.stringify(fieldValues(old));}\n  function pending(){return rows.filter(dirty);}\n  function updateState(){\n    const n=pending().length;review.textContent=n?'Review '+n+' change'+(n===1?'':'s'):'Review changes';\n    review.disabled=loading||saving||n===0;\n    document.getElementById('selection-count').textContent=selected.size+' selected';\n    const shown=visibleRows(), selectAll=document.getElementById('select-all');\n    selectAll.checked=shown.length>0&&shown.every(r=>selected.has(r.id));\n    selectAll.indeterminate=!selectAll.checked&&shown.some(r=>selected.has(r.id));\n    for(const key of ['publish-selected','unpublish-selected','discard-selected'])document.getElementById(key).disabled=loading||saving||selected.size===0;\n  }\n  function element(tag,text){const e=document.createElement(tag);if(text!=null)e.textContent=text;return e;}\n  function visibleRows(){const q=query.value.trim().toLowerCase();return rows.filter(r=>!q||[r.id,r.title,r.merchant,r.description].join(' ').toLowerCase().includes(q));}\n  async function copyValue(value,label){\n    try{await navigator.clipboard.writeText(value);say(label+' copied.');}\n    catch(_){window.prompt('Copy '+label.toLowerCase()+':',value);}\n  }\n  function render(){\n    box.replaceChildren();const shown=visibleRows();\n    for(const r of shown){\n      const tr=element('tr');const sel=element('td');const cb=element('input');cb.type='checkbox';cb.checked=selected.has(r.id);cb.setAttribute('aria-label','Select '+(r.title||r.id));\n      cb.addEventListener('change',()=>{if(cb.checked)selected.add(r.id);else selected.delete(r.id);updateState();});sel.append(cb);tr.append(sel);\n      for(const key of ORDER){\n        const td=element('td');let input;\n        if(key==='merchant'){\n          const shop=element('select');shop.setAttribute('aria-label','Shop for '+(r.title||r.id));\n          for(const [value,label] of [['','Choose shop'],['Temu','Temu'],['AliExpress','AliExpress'],['other','Other…']]){\n            const opt=element('option',label);opt.value=value;shop.append(opt);\n          }\n          const current=merchantName(r.merchant);\n          shop.value=current==='Temu'||current==='AliExpress'||!current?current:'other';\n          const custom=element('input');custom.type='text';custom.maxLength=60;custom.placeholder='Shop name';custom.value=shop.value==='other'?current:'';custom.hidden=shop.value!=='other';custom.setAttribute('aria-label','Custom shop name');\n          const changed=()=>{tr.classList.toggle('changed-row',dirty(r));updateState();};\n          shop.addEventListener('change',()=>{custom.hidden=shop.value!=='other';r.merchant=shop.value==='other'?custom.value:shop.value;changed();if(!custom.hidden)custom.focus();});\n          custom.addEventListener('input',()=>{r.merchant=custom.value;changed();});\n          td.append(shop,custom);tr.append(td);continue;\n        }\n        if(key==='category'){input=element('select');for(const [value,label] of [['useful','Useful Things'],['fun','Fun Finds']]){const opt=element('option',label);opt.value=value;input.append(opt);}}\n        else if(key==='description'){input=element('textarea');input.rows=2;input.maxLength=LIMITS[key];}\n        else{input=element('input');input.type=key==='url'||key==='image_url'?'url':'text';input.maxLength=LIMITS[key];}\n        input.value=r[key];input.setAttribute('aria-label',INPUT_LABELS[key]+' for '+(r.title||r.id));\n        input.addEventListener('input',()=>{r[key]=input.value;tr.classList.toggle('changed-row',dirty(r));updateState();});\n        td.append(input);\n        if(key==='title'){\n          const old=baseline.get(r.id), state=element('small',!old?'Draft':old.active&&old.visible?'Published':old.active?'Ads only':'Unpublished');\n          state.className='product-state';td.append(state);\n          const idLabel=element('small','ID: '+r.id);idLabel.className='product-id';td.append(idLabel);\n          const actions=element('div');actions.className='row-actions';\n          const publish=element('button',old?.active&&old.visible?'Update & publish':'Publish');publish.type='button';publish.disabled=saving||loading;publish.addEventListener('click',()=>publishRows([r]));actions.append(publish);\n          if(old?.active||old?.visible){const unpublish=element('button','Unpublish');unpublish.type='button';unpublish.className='secondary';unpublish.disabled=saving||loading;unpublish.addEventListener('click',()=>unpublishRows([r]));actions.append(unpublish);}\n          const copyId=element('button','Copy ID');copyId.type='button';copyId.className='secondary';copyId.addEventListener('click',()=>copyValue(r.id,'Product ID'));actions.append(copyId);\n          if(old?.active&&old.visible){\n            const itemUrl=new URL('/item/',location.origin);itemUrl.searchParams.set('id',r.id);\n            const view=element('a','Item page ↗');view.href=itemUrl.href;view.target='_blank';view.rel='noopener';view.className='item-page-link';actions.append(view);\n            const copyLink=element('button','Copy link');copyLink.type='button';copyLink.className='secondary';copyLink.addEventListener('click',()=>copyValue(itemUrl.href,'Item link'));actions.append(copyLink);\n          }\n          td.append(actions);\n        }\n        tr.append(td);\n      }\n      tr.classList.toggle('changed-row',dirty(r));box.append(tr);\n    }\n    updateState();\n  }\n  function stage(fields) {\n    if(loading||saving)throw Error('Wait for the product table to finish loading.');\n    const id=String(fields.id||'').trim();if(id&&!/^[a-zA-Z0-9_-]{1,64}$/.test(id))throw Error('Invalid campaign ID: '+id);\n    if(id&&rows.some(r=>r.id===id)){\n      const current=rows.find(r=>r.id===id);\n      for(const key of ORDER)if(key in fields)current[key]=key==='category'?normalizedCategory(fields[key]):String(fields[key]).trim();\n      for(const key of ['active','visible'])if(key in fields)current[key]=flag(fields[key],current[key]);\n      selected.add(id);return;\n    }\n    const r=makeDraft({...fields,id:id||undefined});rows.unshift(r);selected.add(r.id);\n  }\n  async function load(){\n    loading=true;\n    try{\n      const r=await fetch('/ads/admin/products/data',{cache:'no-store'});\n      if(!r.ok)throw Error('Could not open the product table.');\n      const data=await r.json();if(!Array.isArray(data.products))throw Error('Invalid product data.');\n      rows=data.products.map(x=>({...x,active:!!x.active,visible:!!x.visible}));\n      baseline=new Map(rows.map(x=>[x.id,{...x}]));selected.clear();loading=false;render();\n    }catch(e){say(e.message,true);loading=true;updateState();}\n  }\n  function selectedRows(){return rows.filter(r=>selected.has(r.id));}\n  document.getElementById('select-all').addEventListener('change',e=>{for(const r of visibleRows())if(e.target.checked)selected.add(r.id);else selected.delete(r.id);render();});\n  query.addEventListener('input',render);\n  document.getElementById('add-row').addEventListener('click',()=>{try{stage({});query.value='';render();}catch(e){say(e.message,true);}});\n  const filePicker=document.getElementById('import-file');\n  document.getElementById('choose-file').addEventListener('click',()=>filePicker.click());\n  filePicker.addEventListener('change',async()=>{\n    const file=filePicker.files?.[0];if(!file)return;\n    if(file.size>1000000){say('Choose a CSV or TSV file under 1 MB.',true);filePicker.value='';return;}\n    try{paste.value=await file.text();say('File loaded. Click Import rows to review it.');}catch(e){say('Could not open that file.',true);}\n    filePicker.value='';\n  });\n  document.getElementById('import-rows').addEventListener('click',()=>{\n    try{\n      const imported=parseImport(paste.value);if(!imported.length)throw Error('Paste some spreadsheet rows first.');\n      const ids=imported.map(r=>r.id).filter(Boolean);if(new Set(ids).size!==ids.length)throw Error('A campaign ID appears twice.');\n      if(ids.some(id=>!/^[a-zA-Z0-9_-]{1,64}$/.test(id)))throw Error('One or more campaign IDs are invalid.');\n      for(const fields of imported)stage(fields);\n      query.value='';render();say(imported.length+' rows staged. Review before saving.');\n    }catch(e){say(e.message,true);}\n  });\n  document.getElementById('quick-paste').addEventListener('click',()=>{\n    try{\n      const items=isMarkdownTable(paste.value)?parseImport(paste.value):[parseListing(paste.value)];\n      if(!items.length)throw Error('Paste a product listing first.');\n      const ids=items.map(r=>r.id).filter(Boolean);if(new Set(ids).size!==ids.length||ids.some(id=>!/^[a-zA-Z0-9_-]{1,64}$/.test(id)))throw Error('Check campaign IDs.');\n      for(const item of items)stage(item);\n      query.value='';render();say(items.length+' product'+(items.length===1?'':'s')+' ready. Check the details and click Publish.');\n    }catch(e){say(e.message,true);}\n  });\n  document.getElementById('publish-selected').addEventListener('click',()=>publishRows(selectedRows()));\n  document.getElementById('unpublish-selected').addEventListener('click',()=>unpublishRows(selectedRows()));\n  document.getElementById('discard-selected').addEventListener('click',()=>{\n    if(loading||saving)return;\n    rows=rows.filter(r=>!selected.has(r.id)||baseline.has(r.id)).map(r=>selected.has(r.id)?{...baseline.get(r.id)}:r);selected.clear();render();say('Selected unsaved edits discarded.');\n  });\n  document.getElementById('export-rows').addEventListener('click',()=>{\n    if(loading||saving)return;\n    const url=URL.createObjectURL(new Blob([csv(rows)],{type:'text/csv;charset=utf-8'}));const a=element('a');a.href=url;a.download='treemeliority-products.csv';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);\n  });\n  function validateRows(list){\n    for(const r of list){\n      const label=r.title||r.id;\n      if(!r.title.trim()||!validURL(r.url)){say('Check '+label+': a title and HTTPS affiliate link are required.',true);return false;}\n      if(r.image_url&&!validURL(r.image_url)){say('Check the image URL for '+label+'.',true);return false;}\n      for(const [key,n] of Object.entries(LIMITS))if(r[key].length>n){say('Check '+label+': '+INPUT_LABELS[key]+' is too long.',true);return false;}\n    }\n    return true;\n  }\n  function reviewPending(){\n    const list=pending();\n    if(!list.length||!validateRows(list))return;\n    reviewList.replaceChildren();\n    for(const r of list){const old=baseline.get(r.id);const changes=old?EXPORT.filter(k=>k!=='id'&&r[k]!==old[k]).map(k=>INPUT_LABELS[k]||k).join(', '):'New product';\n      const item=element('li',r.title+' — '+changes+' · '+(r.active?'Active':'Paused')+' · '+(r.active&&r.visible?'Listed in Market':'Not listed'));reviewList.append(item);}\n    dialog.showModal();\n  }\n  review.addEventListener('click',reviewPending);\n  document.getElementById('cancel-review').addEventListener('click',()=>{if(!saving)dialog.close();});\n  dialog.addEventListener('cancel',e=>{if(saving)e.preventDefault();});\n  window.addEventListener('beforeunload',e=>{if(!saving&&pending().length){e.preventDefault();e.returnValue='';}});\n  async function publishRows(list){\n    if(!list.length||loading||saving)return;\n    const changes=list.map(r=>({...r,active:true,visible:true}));\n    if(validateRows(changes))await saveRows(changes,'publish');\n  }\n  async function unpublishRows(list){\n    if(loading||saving)return;\n    const changes=list.map(r=>baseline.get(r.id)).filter(Boolean).map(r=>({...r,active:false,visible:false}));\n    if(!changes.length){say('No saved products selected.');return;}\n    await saveRows(changes,'unpublish');\n  }\n  async function saveRows(changes,mode='save'){\n    if(saving||loading||!changes.length)return;saving=true;save.disabled=true;render();\n    const past=mode==='publish'?'published':mode==='unpublish'?'unpublished':'saved';\n    let savedCount=0;\n    try{\n      for(let start=0;start<changes.length;start+=20){\n        const batch=changes.slice(start,start+20);\n        save.textContent='Saving '+savedCount+'/'+changes.length+'…';\n        const r=await fetch('/ads/admin/products/save',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({products:batch})});\n        let data;try{data=await r.json();}catch{throw Error('The server could not save your products.');}\n        if(!r.ok)throw Error(data.error||'The server could not save your products.');\n        if(!Array.isArray(data.products)||data.products.length!==batch.length)throw Error('Could not verify the saved batch. Reload and check before retrying.');\n        for(const returned of data.products){\n          const clean={...returned,active:!!returned.active,visible:!!returned.visible};\n          baseline.set(clean.id,{...clean});\n          const row=rows.find(x=>x.id===clean.id);\n          if(row){if(mode==='unpublish')Object.assign(row,{active:clean.active,visible:clean.visible,revision:clean.revision});else Object.assign(row,clean);}\n        }\n        savedCount+=data.saved;\n      }\n      if(dialog.open)dialog.close();say(savedCount+' product'+(savedCount===1?'':'s')+' '+past+'.');\n    }catch(e){if(dialog.open)dialog.close();say((savedCount?savedCount+' products '+past+'. Remaining edits are staged. ':'')+e.message,true);}\n    finally{saving=false;save.disabled=false;save.textContent='Save changes';render();}\n  }\n  save.addEventListener('click',()=>saveRows(pending(),'save'));\n  updateState();load();\n})();\n";
export default {
 async fetch(req,env,ctx){
  const u=new URL(req.url), path=u.pathname.replace(/\/$/,'')||'/';
  const admin=path===`${BASE}/admin`||path.startsWith(`${BASE}/admin/`);
  try{
   if(admin){
    if(u.protocol!=='https:')return response('HTTPS required.',403,ADMIN_H);
    if(!await authorised(req,env))return loginRequired(env);
    if(req.method==='GET'&&path===`${BASE}/admin/products.js`)return response(BULK_CLIENT,200,{...ADMIN_H,'Content-Type':'application/javascript; charset=utf-8'});
    if((req.method==='GET'&&[`${BASE}/admin`,`${BASE}/admin/products`,`${BASE}/admin/products/data`].includes(path))||(req.method==='POST'&&[`${BASE}/admin/campaign`,`${BASE}/admin/products/save`].includes(path)))await ensureMarketSchema(env);
    if(req.method==='GET'&&path===`${BASE}/admin/products`)return bulkPage();
    if(req.method==='GET'&&path===`${BASE}/admin/products/data`)return await bulkData(env);
    if(req.method==='POST'&&path===`${BASE}/admin/products/save`)return await bulkSave(req,env,u);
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
   const pool=u.searchParams.get('pool'), product=u.searchParams.get('product'), products=u.searchParams.get('products');
   if(pool!==null&&!['all','products'].includes(pool))return response('Unknown ad pool.',400);
   if(product!==null&&products!==null)return response('Choose product or products, not both.',400);
   const ids=product!==null?[product]:products!==null?products.split(','):null;
   if(ids&&(ids.length>100||ids.some(id=>!IDENTIFIER.test(id))))return response('Invalid product IDs.',400);
   const productPool=pool==='products'||ids!==null;
   const sql=productPool
     ? "SELECT c.* FROM ad_campaigns c JOIN market_products p ON p.campaign_id=c.id WHERE c.active=1 AND c.weight>0 AND c.type='affiliate' AND p.visible=1 ORDER BY c.id"
     : 'SELECT * FROM ad_campaigns WHERE active=1 AND weight>0 ORDER BY id';
   const {results=[]}=await env.DB.prepare(sql).all();
   const eligible=results.filter(c=>validURL(c.url)&&(!ids||ids.includes(c.id)));
   const selected=preview?eligible:[choose(eligible)].filter(Boolean);
   if(!preview&&selected.length)ctx.waitUntil(event(env,selected[0].id,site,'impression'));
   return renderAds(selected,u,site,format,preview);
  }catch(e){console.error('Worker failure',String(e));return response('Service temporarily unavailable. Check Worker logs and D1 migration.',503,admin?ADMIN_H:{});}
 }
};
