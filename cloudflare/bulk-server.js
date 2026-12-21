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
