/* TreeMeliority product table. Parsing and staging are local; no AI service. */
const ORDER = ['title','description','url','image_url','price','merchant','category'];
const EXPORT = ['id',...ORDER,'active','visible'];
const INPUT_LABELS = {title:'Title',description:'Description',url:'Affiliate link',image_url:'Image URL',price:'Price',merchant:'Shop',category:'Category'};
const LIMITS = {title:120,description:240,url:4000,image_url:2000,price:40,merchant:60};
const aliases = {
  id:'id', 'campaign id':'id', 'product id':'id', 'item id':'id', title:'title', name:'title', 'product title':'title','product name':'title',
  description:'description', note:'description', 'promotional text':'description',
  url:'url', link:'url', 'affiliate url':'url','affiliate link':'url','product link':'url','product url':'url','destination url':'url',
  image:'image_url', photo:'image_url', 'image url':'image_url','photo url':'image_url','creative image url':'image_url',
  price:'price', shop:'merchant', merchant:'merchant','shop name':'merchant',store:'merchant',
  category:'category',shelf:'category',active:'active',live:'active',visible:'visible',market:'visible','show in market':'visible','publish':'visible'
};
function normalizeKey(s){return String(s).replace(/^\uFEFF/,'').trim().toLowerCase().replace(/[_-]+/g,' ').replace(/\s+/g,' ');}
function normalizedCategory(v){return /^(useful(?: things)?|essentials)$/i.test(String(v).trim())?'useful':'fun';}
function flag(v, fallback){const s=String(v??'').trim().toLowerCase();if(['1','true','yes','active','on','checked','✓'].includes(s))return true;if(['0','false','no','paused','off','unchecked'].includes(s))return false;return fallback;}
function validURL(v){try{const u=new URL(v);return u.protocol==='https:'&&!u.username&&!u.password;}catch{return false;}}
function newId(){return 'product-'+crypto.randomUUID();}
function cleanCell(v){
  let t=String(v??'').replace(/<br\s*\/?\s*>/gi,' ').trim();
  const link=t.match(/^\[([^\]]*)\]\((https:\/\/.+)\)$/i);
  if(link&&validURL(link[2]))t=link[2];
  return t.replace(/^\*\*([\s\S]+)\*\*$/,'$1').trim();
}
function merchantName(v){
  const t=String(v??'').trim();
  if(/^temu$/i.test(t))return 'Temu';
  if(/^ali\s*express$/i.test(t))return 'AliExpress';
  return t;
}
function inferMerchant(url){
  try{
    const h=new URL(url).hostname.toLowerCase();
    if(['temu.com','temu.to'].some(d=>h===d||h.endsWith('.'+d)))return 'Temu';
    if(['aliexpress.com','aliexpress.ru','ali.ski'].some(d=>h===d||h.endsWith('.'+d)))return 'AliExpress';
  }catch(_){}
  return '';
}
function isPriceLine(v){
  const unit='(?:US\\$|CA\\$|AU\\$|\\$|USD|EUR|GBP|KZT|₸|€|£|тг\\.?|₽|RUB|CNY|¥)';
  const number='(?:\\d+(?:[ ,.]\\d+)*|\\d*\\.\\d+)';
  return new RegExp('^(?:'+unit+'\\s*'+number+'|'+number+'\\s*'+unit+')$','i').test(String(v).trim());
}
function isMarkdownTable(text){
  return String(text).split(/\r?\n/).some(line=>/^\s*\|.+\|\s*$/.test(line));
}
function parseMarkdownTable(text){
  const rows=[];
  for(const line of String(text).split(/\r?\n/)){
    const t=line.trim();if(!t.startsWith('|')||!t.endsWith('|'))continue;
    const cells=[];let cell='';
    for(let n=1;n<t.length-1;n++){
      const ch=t[n];
      if(ch==='\\'&&t[n+1]==='|'){cell+='|';n++;}
      else if(ch==='|'){cells.push(cleanCell(cell));cell='';}
      else cell+=ch;
    }
    cells.push(cleanCell(cell));
    if(cells.every(c=>/^:?-{3,}:?$/.test(c)))continue;
    if(cells.some(c=>c!==''))rows.push(cells);
  }
  return rows;
}
function makeDraft(fields={}){
  const row={id:fields.id||newId(),title:'',description:'',url:'',image_url:'',price:'',merchant:'',category:'fun',active:false,visible:true,revision:null};
  for(const k of ORDER)if(fields[k]!=null)row[k]=String(fields[k]).trim();
  row.category=normalizedCategory(row.category);
  row.merchant=merchantName(row.merchant)||inferMerchant(row.url);
  row.active=flag(fields.active,row.active);row.visible=flag(fields.visible,row.visible);
  return row;
}
function parseDelimited(text){
  const input=String(text).replace(/^\uFEFF/,'').replace(/^[\r\n]+|[\r\n]+$/g,'');
  if(!input)return [];
  let quote=false, tabs=0, commas=0;
  for(let n=0;n<input.length;n++){const c=input[n];if(c==='"'){if(quote&&input[n+1]==='"')n++;else quote=!quote;}else if(!quote){if(c==='\n'||c==='\r')break;if(c==='\t')tabs++;if(c===',')commas++;}}
  const sep=tabs?'\t':',';const rows=[];let row=[],cell='',quoted=false,atStart=true;
  for(let n=0;n<input.length;n++){
    const c=input[n];
    if(c==='"'&&atStart&&!quoted){quoted=true;atStart=false;}
    else if(c==='"'&&quoted){if(input[n+1]==='"'){cell+='"';n++;}else quoted=false;}
    else if(!quoted&&c===sep){row.push(cell);cell='';atStart=true;}
    else if(!quoted&&(c==='\n'||c==='\r')){if(c==='\r'&&input[n+1]==='\n')n++;row.push(cell);if(row.some(x=>x.trim()))rows.push(row);row=[];cell='';atStart=true;}
    else{cell+=c;atStart=false;}
  }
  if(quoted)throw Error('A quoted cell is unfinished.');
  row.push(cell);if(row.some(x=>x.trim()))rows.push(row);
  return rows;
}
function parseImport(text){
  const matrix=isMarkdownTable(text)?parseMarkdownTable(text):parseDelimited(text);if(!matrix.length)return [];
  const possible=matrix[0].map(v=>aliases[normalizeKey(v)]);
  const hasHeader=possible.includes('title')&&possible.includes('url');
  const keys=hasHeader?possible:ORDER;
  if(hasHeader&&new Set(keys.filter(Boolean)).size!==keys.filter(Boolean).length)throw Error('The header contains duplicate columns.');
  const lines=hasHeader?matrix.slice(1):matrix;
  if(lines.length>100)throw Error('Paste at most 100 rows at once.');
  return lines.map((cells,n)=>{
    if(cells.length>keys.length)throw Error('Row '+(n+1)+' has too many columns. Use a header or quote cells containing commas.');
    const raw={};cells.forEach((cell,j)=>{const k=keys[j];if(k)raw[k]=cleanCell(cell);});
    // Do not infer a title or URL from arbitrary pasted fields.
    if(!raw.title)throw Error('Row '+(n+1)+' needs a title.');
    if(raw.merchant)raw.merchant=merchantName(raw.merchant);
    else if(inferMerchant(raw.url))raw.merchant=inferMerchant(raw.url);
    return raw;
  });
}
function shortText(v,limit){
  v=String(v||'').trim();if(v.length<=limit)return v;
  const sub=v.slice(0,limit);const end=sub.lastIndexOf(' ');return end>limit*0.65?sub.slice(0,end):sub;
}
function parseListing(text){
  const lines=String(text).replace(/\r/g,'').split('\n').map(x=>x.replace(/^\s*#+\s+/,'').replace(/\*\*/g,'').replace(/\\$/,'').trim()).filter(Boolean);
  if(!lines.length)throw Error('Paste a product listing first.');
  const fields={},others=[],links=[],prices=[];
  for(let n=0;n<lines.length;n++){
    const line=lines[n];const match=line.match(/^([^:]{1,50}):\s*(.*)$/);
    const field=match?aliases[normalizeKey(match[1])]:aliases[normalizeKey(line)];
    if(field){
      const val=match&&match[2]?match[2]:lines[n+1]||'';
      if(!(match&&match[2])&&n+1<lines.length)n++;
      if(val)fields[field]=cleanCell(val);
    }else if(validURL(cleanCell(line)))links.push(cleanCell(line));
    else if(/^(temu|ali\s*express)$/i.test(line))fields.merchant=merchantName(line);
    else if(isPriceLine(line))prices.push(line);
    else others.push(cleanCell(line));
  }
  if(!fields.title&&others.length)fields.title=others.shift();
  if(!fields.title)throw Error('No product title found. Add a title to the listing.');
  const images=links.filter(x=>/\.(?:png|jpe?g|webp|gif|avif)(?:[?#]|$)/i.test(x));
  const destinations=links.filter(x=>!images.includes(x));
  if(!fields.url&&destinations.length===1)fields.url=destinations[0];
  if(!fields.image_url&&images.length===1)fields.image_url=images[0];
  if(!fields.price&&prices.length===1)fields.price=prices[0];
  fields.merchant=merchantName(fields.merchant)||inferMerchant(fields.url);
  if(!fields.description&&others.length)fields.description=others.slice(0,6).join(' · ');
  fields.title=shortText(fields.title,LIMITS.title);fields.description=shortText(fields.description,LIMITS.description);
  return fields;
}
// RFC-style CSV, neutralizing spreadsheet formula prefixes in exported data.
function csvCell(value){let s=String(value??'');if(/^\s*[=+@-]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"';}
function csv(rows){return EXPORT.map(csvCell).join(',')+'\r\n'+rows.map(r=>EXPORT.map(k=>csvCell(r[k])).join(',')).join('\r\n');}

(() => {
  const box=document.getElementById('bulk-rows');
  if(!box)return;
  const paste=document.getElementById('bulk-paste'), status=document.getElementById('bulk-status'), query=document.getElementById('bulk-search');
  const review=document.getElementById('review-changes'), dialog=document.getElementById('bulk-review'), reviewList=document.getElementById('bulk-review-list'), save=document.getElementById('commit-changes');
  const selected=new Set();
  let baseline=new Map(), rows=[], loading=true, saving=false;
  function say(message,error=false){status.textContent=message;status.className=error?'note error':'note';status.hidden=!message;}
  function fieldValues(r){return EXPORT.map(k=>r[k]);}
  function dirty(r){const old=baseline.get(r.id);return !old||JSON.stringify(fieldValues(r))!==JSON.stringify(fieldValues(old));}
  function pending(){return rows.filter(dirty);}
  function updateState(){
    const n=pending().length;review.textContent=n?'Review '+n+' change'+(n===1?'':'s'):'Review changes';
    review.disabled=loading||saving||n===0;
    document.getElementById('selection-count').textContent=selected.size+' selected';
    const shown=visibleRows(), selectAll=document.getElementById('select-all');
    selectAll.checked=shown.length>0&&shown.every(r=>selected.has(r.id));
    selectAll.indeterminate=!selectAll.checked&&shown.some(r=>selected.has(r.id));
    for(const key of ['publish-selected','unpublish-selected','discard-selected'])document.getElementById(key).disabled=loading||saving||selected.size===0;
  }
  function element(tag,text){const e=document.createElement(tag);if(text!=null)e.textContent=text;return e;}
  function visibleRows(){const q=query.value.trim().toLowerCase();return rows.filter(r=>!q||[r.id,r.title,r.merchant,r.description].join(' ').toLowerCase().includes(q));}
  async function copyValue(value,label){
    try{await navigator.clipboard.writeText(value);say(label+' copied.');}
    catch(_){window.prompt('Copy '+label.toLowerCase()+':',value);}
  }
  function render(){
    box.replaceChildren();const shown=visibleRows();
    for(const r of shown){
      const tr=element('tr');const sel=element('td');const cb=element('input');cb.type='checkbox';cb.checked=selected.has(r.id);cb.setAttribute('aria-label','Select '+(r.title||r.id));
      cb.addEventListener('change',()=>{if(cb.checked)selected.add(r.id);else selected.delete(r.id);updateState();});sel.append(cb);tr.append(sel);
      for(const key of ORDER){
        const td=element('td');let input;
        if(key==='merchant'){
          const shop=element('select');shop.setAttribute('aria-label','Shop for '+(r.title||r.id));
          for(const [value,label] of [['','Choose shop'],['Temu','Temu'],['AliExpress','AliExpress'],['other','Other…']]){
            const opt=element('option',label);opt.value=value;shop.append(opt);
          }
          const current=merchantName(r.merchant);
          shop.value=current==='Temu'||current==='AliExpress'||!current?current:'other';
          const custom=element('input');custom.type='text';custom.maxLength=60;custom.placeholder='Shop name';custom.value=shop.value==='other'?current:'';custom.hidden=shop.value!=='other';custom.setAttribute('aria-label','Custom shop name');
          const changed=()=>{tr.classList.toggle('changed-row',dirty(r));updateState();};
          shop.addEventListener('change',()=>{custom.hidden=shop.value!=='other';r.merchant=shop.value==='other'?custom.value:shop.value;changed();if(!custom.hidden)custom.focus();});
          custom.addEventListener('input',()=>{r.merchant=custom.value;changed();});
          td.append(shop,custom);tr.append(td);continue;
        }
        if(key==='category'){input=element('select');for(const [value,label] of [['useful','Useful Things'],['fun','Fun Finds']]){const opt=element('option',label);opt.value=value;input.append(opt);}}
        else if(key==='description'){input=element('textarea');input.rows=2;input.maxLength=LIMITS[key];}
        else{input=element('input');input.type=key==='url'||key==='image_url'?'url':'text';input.maxLength=LIMITS[key];}
        input.value=r[key];input.setAttribute('aria-label',INPUT_LABELS[key]+' for '+(r.title||r.id));
        input.addEventListener('input',()=>{r[key]=input.value;tr.classList.toggle('changed-row',dirty(r));updateState();});
        td.append(input);
        if(key==='title'){
          const old=baseline.get(r.id), state=element('small',!old?'Draft':old.active&&old.visible?'Published':old.active?'Ads only':'Unpublished');
          state.className='product-state';td.append(state);
          const idLabel=element('small','ID: '+r.id);idLabel.className='product-id';td.append(idLabel);
          const actions=element('div');actions.className='row-actions';
          const publish=element('button',old?.active&&old.visible?'Update & publish':'Publish');publish.type='button';publish.disabled=saving||loading;publish.addEventListener('click',()=>publishRows([r]));actions.append(publish);
          if(old?.active||old?.visible){const unpublish=element('button','Unpublish');unpublish.type='button';unpublish.className='secondary';unpublish.disabled=saving||loading;unpublish.addEventListener('click',()=>unpublishRows([r]));actions.append(unpublish);}
          const copyId=element('button','Copy ID');copyId.type='button';copyId.className='secondary';copyId.addEventListener('click',()=>copyValue(r.id,'Product ID'));actions.append(copyId);
          if(old?.active&&old.visible){
            const itemUrl=new URL('/item/',location.origin);itemUrl.searchParams.set('id',r.id);
            const view=element('a','Item page ↗');view.href=itemUrl.href;view.target='_blank';view.rel='noopener';view.className='item-page-link';actions.append(view);
            const copyLink=element('button','Copy link');copyLink.type='button';copyLink.className='secondary';copyLink.addEventListener('click',()=>copyValue(itemUrl.href,'Item link'));actions.append(copyLink);
          }
          td.append(actions);
        }
        tr.append(td);
      }
      tr.classList.toggle('changed-row',dirty(r));box.append(tr);
    }
    updateState();
  }
  function stage(fields) {
    if(loading||saving)throw Error('Wait for the product table to finish loading.');
    const id=String(fields.id||'').trim();if(id&&!/^[a-zA-Z0-9_-]{1,64}$/.test(id))throw Error('Invalid campaign ID: '+id);
    if(id&&rows.some(r=>r.id===id)){
      const current=rows.find(r=>r.id===id);
      for(const key of ORDER)if(key in fields)current[key]=key==='category'?normalizedCategory(fields[key]):String(fields[key]).trim();
      for(const key of ['active','visible'])if(key in fields)current[key]=flag(fields[key],current[key]);
      selected.add(id);return;
    }
    const r=makeDraft({...fields,id:id||undefined});rows.unshift(r);selected.add(r.id);
  }
  async function load(){
    loading=true;
    try{
      const r=await fetch('/ads/admin/products/data',{cache:'no-store'});
      if(!r.ok)throw Error('Could not open the product table.');
      const data=await r.json();if(!Array.isArray(data.products))throw Error('Invalid product data.');
      rows=data.products.map(x=>({...x,active:!!x.active,visible:!!x.visible}));
      baseline=new Map(rows.map(x=>[x.id,{...x}]));selected.clear();loading=false;render();
    }catch(e){say(e.message,true);loading=true;updateState();}
  }
  function selectedRows(){return rows.filter(r=>selected.has(r.id));}
  document.getElementById('select-all').addEventListener('change',e=>{for(const r of visibleRows())if(e.target.checked)selected.add(r.id);else selected.delete(r.id);render();});
  query.addEventListener('input',render);
  document.getElementById('add-row').addEventListener('click',()=>{try{stage({});query.value='';render();}catch(e){say(e.message,true);}});
  const filePicker=document.getElementById('import-file');
  document.getElementById('choose-file').addEventListener('click',()=>filePicker.click());
  filePicker.addEventListener('change',async()=>{
    const file=filePicker.files?.[0];if(!file)return;
    if(file.size>1000000){say('Choose a CSV or TSV file under 1 MB.',true);filePicker.value='';return;}
    try{paste.value=await file.text();say('File loaded. Click Import rows to review it.');}catch(e){say('Could not open that file.',true);}
    filePicker.value='';
  });
  document.getElementById('import-rows').addEventListener('click',()=>{
    try{
      const imported=parseImport(paste.value);if(!imported.length)throw Error('Paste some spreadsheet rows first.');
      const ids=imported.map(r=>r.id).filter(Boolean);if(new Set(ids).size!==ids.length)throw Error('A campaign ID appears twice.');
      if(ids.some(id=>!/^[a-zA-Z0-9_-]{1,64}$/.test(id)))throw Error('One or more campaign IDs are invalid.');
      for(const fields of imported)stage(fields);
      query.value='';render();say(imported.length+' rows staged. Review before saving.');
    }catch(e){say(e.message,true);}
  });
  document.getElementById('quick-paste').addEventListener('click',()=>{
    try{
      const items=isMarkdownTable(paste.value)?parseImport(paste.value):[parseListing(paste.value)];
      if(!items.length)throw Error('Paste a product listing first.');
      const ids=items.map(r=>r.id).filter(Boolean);if(new Set(ids).size!==ids.length||ids.some(id=>!/^[a-zA-Z0-9_-]{1,64}$/.test(id)))throw Error('Check campaign IDs.');
      for(const item of items)stage(item);
      query.value='';render();say(items.length+' product'+(items.length===1?'':'s')+' ready. Check the details and click Publish.');
    }catch(e){say(e.message,true);}
  });
  document.getElementById('publish-selected').addEventListener('click',()=>publishRows(selectedRows()));
  document.getElementById('unpublish-selected').addEventListener('click',()=>unpublishRows(selectedRows()));
  document.getElementById('discard-selected').addEventListener('click',()=>{
    if(loading||saving)return;
    rows=rows.filter(r=>!selected.has(r.id)||baseline.has(r.id)).map(r=>selected.has(r.id)?{...baseline.get(r.id)}:r);selected.clear();render();say('Selected unsaved edits discarded.');
  });
  document.getElementById('export-rows').addEventListener('click',()=>{
    if(loading||saving)return;
    const url=URL.createObjectURL(new Blob([csv(rows)],{type:'text/csv;charset=utf-8'}));const a=element('a');a.href=url;a.download='treemeliority-products.csv';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
  });
  function validateRows(list){
    for(const r of list){
      const label=r.title||r.id;
      if(!r.title.trim()||!validURL(r.url)){say('Check '+label+': a title and HTTPS affiliate link are required.',true);return false;}
      if(r.image_url&&!validURL(r.image_url)){say('Check the image URL for '+label+'.',true);return false;}
      for(const [key,n] of Object.entries(LIMITS))if(r[key].length>n){say('Check '+label+': '+INPUT_LABELS[key]+' is too long.',true);return false;}
    }
    return true;
  }
  function reviewPending(){
    const list=pending();
    if(!list.length||!validateRows(list))return;
    reviewList.replaceChildren();
    for(const r of list){const old=baseline.get(r.id);const changes=old?EXPORT.filter(k=>k!=='id'&&r[k]!==old[k]).map(k=>INPUT_LABELS[k]||k).join(', '):'New product';
      const item=element('li',r.title+' — '+changes+' · '+(r.active?'Active':'Paused')+' · '+(r.active&&r.visible?'Listed in Market':'Not listed'));reviewList.append(item);}
    dialog.showModal();
  }
  review.addEventListener('click',reviewPending);
  document.getElementById('cancel-review').addEventListener('click',()=>{if(!saving)dialog.close();});
  dialog.addEventListener('cancel',e=>{if(saving)e.preventDefault();});
  window.addEventListener('beforeunload',e=>{if(!saving&&pending().length){e.preventDefault();e.returnValue='';}});
  async function publishRows(list){
    if(!list.length||loading||saving)return;
    const changes=list.map(r=>({...r,active:true,visible:true}));
    if(validateRows(changes))await saveRows(changes,'publish');
  }
  async function unpublishRows(list){
    if(loading||saving)return;
    const changes=list.map(r=>baseline.get(r.id)).filter(Boolean).map(r=>({...r,active:false,visible:false}));
    if(!changes.length){say('No saved products selected.');return;}
    await saveRows(changes,'unpublish');
  }
  async function saveRows(changes,mode='save'){
    if(saving||loading||!changes.length)return;saving=true;save.disabled=true;render();
    const past=mode==='publish'?'published':mode==='unpublish'?'unpublished':'saved';
    let savedCount=0;
    try{
      for(let start=0;start<changes.length;start+=20){
        const batch=changes.slice(start,start+20);
        save.textContent='Saving '+savedCount+'/'+changes.length+'…';
        const r=await fetch('/ads/admin/products/save',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({products:batch})});
        let data;try{data=await r.json();}catch{throw Error('The server could not save your products.');}
        if(!r.ok)throw Error(data.error||'The server could not save your products.');
        if(!Array.isArray(data.products)||data.products.length!==batch.length)throw Error('Could not verify the saved batch. Reload and check before retrying.');
        for(const returned of data.products){
          const clean={...returned,active:!!returned.active,visible:!!returned.visible};
          baseline.set(clean.id,{...clean});
          const row=rows.find(x=>x.id===clean.id);
          if(row){if(mode==='unpublish')Object.assign(row,{active:clean.active,visible:clean.visible,revision:clean.revision});else Object.assign(row,clean);}
        }
        savedCount+=data.saved;
      }
      if(dialog.open)dialog.close();say(savedCount+' product'+(savedCount===1?'':'s')+' '+past+'.');
    }catch(e){if(dialog.open)dialog.close();say((savedCount?savedCount+' products '+past+'. Remaining edits are staged. ':'')+e.message,true);}
    finally{saving=false;save.disabled=false;save.textContent='Save changes';render();}
  }
  save.addEventListener('click',()=>saveRows(pending(),'save'));
  updateState();load();
})();
