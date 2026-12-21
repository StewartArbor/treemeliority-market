(() => {
  const get = id => document.getElementById(id);
  const detail = get('item-detail'), status = get('item-status');
  if(!detail || !status)return;
  const id = new URLSearchParams(location.search).get('id') || '';
  const validId = /^[a-zA-Z0-9_-]{1,64}$/;
  const safeURL = value => {
    try {const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password?u.href:null;} catch(_){return null;}
  };
  function message(text){status.textContent=text;status.hidden=false;detail.hidden=true;}
  function setText(key,value){
    const el=get(key);
    const text=typeof value==='string'?value.trim():'';
    el.textContent=text;el.hidden=!text;
  }
  async function load(){
    if(!validId.test(id)){message('This item link is incomplete or invalid.');return;}
    try{
      const r=await fetch('/ads/catalogue',{cache:'no-store',credentials:'omit'});
      if(!r.ok)throw new Error('Could not load item');
      const data=await r.json();
      if(!Array.isArray(data.products))throw new Error('Invalid catalogue');
      const p=data.products.find(x=>x&&x.id===id);
      const url=p&&safeURL(p.url);
      if(!p||!url||typeof p.title!=='string'||!p.title.trim()){message('This item is not available right now. Explore other finds in Market.');return;}
      setText('item-title',p.title);
      setText('item-description',p.description);
      setText('item-merchant',p.merchant);
      setText('item-price',p.price);
      get('item-price-note').hidden=get('item-price').hidden;
      setText('item-category',p.category==='useful'?'Useful Things':'Fun Finds');
      document.title=p.title+' | TreeMeliority Market';
      const canonical=new URL('/item/',location.origin);
      canonical.searchParams.set('id',id);
      document.querySelector('link[rel="canonical"]')?.setAttribute('href',canonical.href);
      const shop=get('item-shop');
      shop.href=url;
      const merchant=String(p.merchant||'').trim();
      shop.textContent=/^temu$/i.test(merchant)?'View on Temu ↗':/^aliexpress$/i.test(merchant)?'View on AliExpress ↗':'View in shop ↗';
      const image=safeURL(p.image_url);
      if(image){
        const img=document.createElement('img');
        img.alt=p.title;img.decoding='async';img.referrerPolicy='no-referrer';
        const fallback=get('item-photo-fallback');
        img.addEventListener('error',()=>{img.remove();fallback.hidden=false;},{once:true});
        fallback.hidden=true;get('item-photo').append(img);img.src=image;
      }
      const share=get('item-share-url');
      share.value=canonical.href;
      get('copy-item-link').addEventListener('click',async()=>{
        try{await navigator.clipboard.writeText(share.value);get('copy-status').textContent='Link copied.';}
        catch(_){share.hidden=false;share.focus();share.select();get('copy-status').textContent='Copy the selected link.';}
      });
      status.hidden=true;detail.hidden=false;
    }catch(_){message('Could not load this item. Please refresh the page or return to Market.');}
  }
  load();
})();
