/* TreeMeliority product table. Parsing and staging are local; no AI service. */
const ORDER = ['title','description','url','image_url','price','merchant','category'];
const EXPORT = ['id',...ORDER,'active','visible'];
const INPUT_LABELS = {title:'Title',description:'Description',url:'Affiliate link',image_url:'Image URL',price:'Price',merchant:'Shop',category:'Category'};
const LIMITS = {title:120,description:240,url:4000,image_url:2000,price:40,merchant:60};
const aliases = {
  id:'id', 'campaign id':'id', title:'title', name:'title', 'product title':'title','product name':'title',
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
function newId(){return 'product-'+crypto.randomUUID().slice(0,18);}
function makeDraft(fields={}){
  const row={id:fields.id||newId(),title:'',description:'',url:'',image_url:'',price:'',merchant:'',category:'fun',active:false,visible:true,revision:null};
  for(const k of ORDER)if(fields[k]!=null)row[k]=String(fields[k]).trim();
  row.category=normalizedCategory(row.category);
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
  const matrix=parseDelimited(text);if(!matrix.length)return [];
  const possible=matrix[0].map(v=>aliases[normalizeKey(v)]);
  const hasHeader=possible.includes('title')&&possible.includes('url');
  const keys=hasHeader?possible:ORDER;
  if(hasHeader&&new Set(keys.filter(Boolean)).size!==keys.filter(Boolean).length)throw Error('The header contains duplicate columns.');
  const lines=hasHeader?matrix.slice(1):matrix;
  if(lines.length>100)throw Error('Paste at most 100 rows at once.');
  return lines.map((cells,n)=>{
    if(cells.length>keys.length)throw Error('Row '+(n+1)+' has too many columns. Use a header or quote cells containing commas.');
    const raw={};cells.forEach((cell,j)=>{const k=keys[j];if(k)raw[k]=cell.trim();});
    // Do not infer a title or URL from arbitrary pasted fields.
    if(!raw.title)throw Error('Row '+(n+1)+' needs a title.');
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
  const fields={},others=[],links=[];
  for(let n=0;n<lines.length;n++){
    const line=lines[n];const match=line.match(/^([^:]{1,50}):\s*(.*)$/);
    const field=match?aliases[normalizeKey(match[1])]:aliases[normalizeKey(line)];
    if(field){
      const val=match&&match[2]?match[2]:lines[n+1]||'';
      if(!(match&&match[2])&&n+1<lines.length)n++;
      if(val)fields[field]=val;
    }else if(validURL(line))links.push(line);
    else others.push(line);
  }
  if(!fields.title&&others.length)fields.title=others.shift();
  if(!fields.title)throw Error('No product title found. Add a title to the listing.');
  const images=links.filter(x=>/\.(?:png|jpe?g|webp|gif|avif)(?:[?#]|$)/i.test(x));
  const destinations=links.filter(x=>!images.includes(x));
  if(!fields.url&&destinations.length===1)fields.url=destinations[0];
  if(!fields.image_url&&images.length===1)fields.image_url=images[0];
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
    for(const key of ['activate-selected','pause-selected','publish-selected','hide-selected','discard-selected'])document.getElementById(key).disabled=loading||saving||selected.size===0;
  }
  function element(tag,text){const e=document.createElement(tag);if(text!=null)e.textContent=text;return e;}
  function visibleRows(){const q=query.value.trim().toLowerCase();return rows.filter(r=>!q||[r.id,r.title,r.merchant,r.description].join(' ').toLowerCase().includes(q));}
  function render(){
    box.replaceChildren();const shown=visibleRows();
    for(const r of shown){
      const tr=element('tr');const sel=element('td');const cb=element('input');cb.type='checkbox';cb.checked=selected.has(r.id);cb.setAttribute('aria-label','Select '+(r.title||r.id));
      cb.addEventListener('change',()=>{if(cb.checked)selected.add(r.id);else selected.delete(r.id);updateState();});sel.append(cb);tr.append(sel);
      for(const key of ORDER){
        const td=element('td');let input;
        if(key==='category'){input=element('select');for(const [value,label] of [['useful','Useful Things'],['fun','Fun Finds']]){const opt=element('option',label);opt.value=value;input.append(opt);}}
        else if(key==='description'){input=element('textarea');input.rows=2;input.maxLength=LIMITS[key];}
        else{input=element('input');input.type=key==='url'||key==='image_url'?'url':'text';input.maxLength=LIMITS[key];}
        input.value=r[key];input.setAttribute('aria-label',INPUT_LABELS[key]+' for '+(r.title||r.id));
        input.addEventListener('input',()=>{r[key]=input.value;tr.classList.toggle('changed-row',dirty(r));updateState();});
        td.append(input);
        if(key==='title'){const small=element('small',r.id);td.append(small);}
        tr.append(td);
      }
      for(const [key,label] of [['active','Active'],['visible','Show in Market']]){
        const td=element('td');const cb=element('input');cb.type='checkbox';cb.checked=r[key];cb.setAttribute('aria-label',label+' for '+(r.title||r.id));
        cb.addEventListener('change',()=>{r[key]=cb.checked;tr.classList.toggle('changed-row',dirty(r));updateState();});td.append(cb);tr.append(td);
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
  function applySelected(key,value){if(loading||saving)return;for(const r of rows)if(selected.has(r.id))r[key]=value;render();}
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
    try{stage(parseListing(paste.value));query.value='';render();say('Product staged. Check its title, specifications and affiliate link before saving.');}catch(e){say(e.message,true);}
  });
  document.getElementById('activate-selected').addEventListener('click',()=>applySelected('active',true));
  document.getElementById('pause-selected').addEventListener('click',()=>applySelected('active',false));
  document.getElementById('publish-selected').addEventListener('click',()=>applySelected('visible',true));
  document.getElementById('hide-selected').addEventListener('click',()=>applySelected('visible',false));
  document.getElementById('discard-selected').addEventListener('click',()=>{
    if(loading||saving)return;
    rows=rows.filter(r=>!selected.has(r.id)||baseline.has(r.id)).map(r=>selected.has(r.id)?{...baseline.get(r.id)}:r);selected.clear();render();say('Selected unsaved edits discarded.');
  });
  document.getElementById('export-rows').addEventListener('click',()=>{
    if(loading||saving)return;
    const url=URL.createObjectURL(new Blob([csv(rows)],{type:'text/csv;charset=utf-8'}));const a=element('a');a.href=url;a.download='treemeliority-products.csv';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
  });
  function reviewPending(){
    const list=pending();
    if(!list.length)return;
    for(const r of list){
      const label=r.title||r.id;
      if(!r.title.trim()||!validURL(r.url)){say('Check '+label+': a title and HTTPS affiliate link are required.',true);return;}
      if(r.image_url&&!validURL(r.image_url)){say('Check the image URL for '+label+'.',true);return;}
      for(const [key,n] of Object.entries(LIMITS))if(r[key].length>n){say('Check '+label+': '+INPUT_LABELS[key]+' is too long.',true);return;}
    }
    reviewList.replaceChildren();
    for(const r of list){const old=baseline.get(r.id);const changes=old?EXPORT.filter(k=>k!=='id'&&r[k]!==old[k]).map(k=>INPUT_LABELS[k]||k).join(', '):'New product';
      const item=element('li',r.title+' — '+changes+' · '+(r.active?'Active':'Paused')+' · '+(r.active&&r.visible?'Listed in Market':'Not listed'));reviewList.append(item);}
    dialog.showModal();
  }
  review.addEventListener('click',reviewPending);
  document.getElementById('cancel-review').addEventListener('click',()=>{if(!saving)dialog.close();});
  dialog.addEventListener('cancel',e=>{if(saving)e.preventDefault();});
  window.addEventListener('beforeunload',e=>{if(!saving&&pending().length){e.preventDefault();e.returnValue='';}});
  save.addEventListener('click',async()=>{
    if(saving)return;const changes=pending();saving=true;save.disabled=true;updateState();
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
          if(row)Object.assign(row,clean);
        }
        savedCount+=data.saved;
      }
      dialog.close();say(savedCount+' products saved.');
    }catch(e){dialog.close();say((savedCount?savedCount+' products saved. Remaining edits are staged. ':'')+e.message,true);}
    finally{saving=false;save.disabled=false;save.textContent='Save changes';render();}
  });
  updateState();load();
})();
