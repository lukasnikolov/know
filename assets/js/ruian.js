/* Shared RÚIAN lookup. Only explicit searches; no storage or background requests. */
(function(root){
'use strict';
const endpoint='https://ags.cuzk.gov.cz/arcgis/rest/services/RUIAN/MapServer/exts/GeocodeSOE/tables/1/findAddressCandidates';
const clean=v=>String(v??'').trim().replace(/\s+/g,' ');
function parseAddress(address){const m=clean(address).match(/^(.+),\s*(\d{3})\s*(\d{2})\s+([^,]+)$/u);return m?{street:m[1].trim(),postal:m[2]+' '+m[3],city:m[4].trim()}:null;}
function candidates(data){if(!data||data.error||!Array.isArray(data.candidates))throw Error('Neočekávaná odpověď ČÚZK.');const seen=new Set(),out=[];for(const item of data.candidates){if(!item)continue;const text=clean(item.address||item.attributes?.Match_addr),type=clean(item.attributes?.Type);if(!text||seen.has(text)||(type&&!/^adresn[ií]\s*m[ií]sto$/iu.test(type)))continue;seen.add(text);out.push(text);}return out.slice(0,8);}
function requestUrl(value){const q=clean(value);if(q.length<4||q.length>100)throw Error('Zadejte adresu v délce 4 až 100 znaků.');return endpoint+'?SingleLine='+encodeURIComponent(q)+'&maxLocations=8&outFields=Type%2CMatch_addr%2CScore&f=json';}
async function search(value,signal,fetcher=root.fetch.bind(root)){const r=await fetcher(requestUrl(value),{method:'GET',mode:'cors',credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',signal});if(!r.ok)throw Error('Služba ČÚZK je nedostupná.');return candidates(await r.json());}
root.ZnalostkaRuian={parseAddress,candidates,requestUrl,search};
if(typeof document==='undefined')return;
const d=document;
const css='.zr-launch{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin:7px 0 9px}.zr-btn{font:600 12px/1.4 system-ui,sans-serif;border:1px solid #d5dfbc;border-radius:8px;background:#fff;color:#405719;padding:7px 11px;cursor:pointer;min-height:32px}.zr-btn:hover{border-color:#94c11f}.zr-btn:focus-visible,.zr-dialog input:focus-visible{outline:2px solid #9362d6;outline-offset:2px}.zr-btn:disabled{opacity:.5;cursor:default}.zr-primary{background:#94c11f;border-color:#94c11f;color:#22320c}.zr-dialog{box-sizing:border-box;width:min(560px,calc(100% - 24px));max-height:90vh;overflow:auto;border:1px solid #dce5ec;border-radius:16px;padding:20px;color:#1e293b;background:#fff;font:14px/1.5 system-ui,sans-serif;box-shadow:0 12px 50px #0f172a26}.zr-dialog::backdrop{background:#172a3d66}.zr-dialog h2{font-size:20px;line-height:1.25;margin:0 0 8px;letter-spacing:-.02em}.zr-dialog label{display:block;font-size:12px;font-weight:650;margin:10px 0 4px}.zr-dialog input{box-sizing:border-box;display:block;width:100%;border:1px solid #cbd5e1;border-radius:8px;background:#fff;color:#1e293b;padding:9px 10px;font:inherit}.zr-dialog p,.zr-hint{font-size:12px;color:#64748b;margin:7px 0}.zr-accent{height:4px;border-radius:4px;background:linear-gradient(90deg,#94c11f 0 50%,#f99f1c 50%);margin-bottom:14px}.zr-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}.zr-results{display:grid;gap:6px;margin-top:10px}.zr-result{display:block;width:100%;text-align:left;border:1px solid #dce5ec;background:#fff;border-radius:8px;padding:10px;color:#26364a;font:inherit;cursor:pointer}.zr-result:hover,.zr-result[aria-pressed=true]{border-color:#94c11f;background:#f5f9e9}.zr-status{font-size:12px;color:#526174;overflow-wrap:anywhere;margin-top:7px}.zr-confirm{border-top:1px solid #e2e8f0;margin-top:12px;padding-top:8px}.zr-dialog [hidden]{display:none!important}.zr-launch [data-zr-status]{font-size:11px;color:#64748b}.zr-dialog .zr-caution{color:#8b4c08}';
function node(tag,text,cls){const e=d.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e;}
function button(text,primary=false){const e=node('button',text,'zr-btn'+(primary?' zr-primary':''));e.type='button';return e;}
function field(label,id){const box=node('div'),lab=node('label',label),input=node('input');lab.htmlFor=id;input.id=id;input.type='text';input.autocomplete='off';box.append(lab,input);return {box,input};}
function init(){
 if(d.getElementById('zr-styles')||!d.body)return;
 const dialog=node('dialog',null,'zr-dialog');if(typeof dialog.showModal!=='function')return;
 const style=node('style',css);style.id='zr-styles';d.head.append(style);
 dialog.setAttribute('aria-labelledby','zr-title');
 const title=node('h2','Ověření adresy v RÚIAN');title.id='zr-title';
 const intro=node('p','Vyhledávání v českém registru adres ČÚZK. Odesílá se pouze text v poli níže. Nezadávejte jméno, EAN, EIC ani další osobní údaje.');
 const query=field('Hledaná adresa','zr-query');query.input.maxLength=100;
 const actions=node('div',null,'zr-actions'),go=button('Vyhledat v RÚIAN',true),close=button('Zavřít');actions.append(go,close);
 const status=node('div',null,'zr-status');status.setAttribute('role','status');status.setAttribute('aria-live','polite');
 const results=node('div',null,'zr-results'),confirm=node('div',null,'zr-confirm');confirm.hidden=true;
 const candidateText=node('p'),help=node('p',null,'zr-caution');
 const street=field('Ulice a číslo / část obce','zr-street'),city=field('Město / obec','zr-city'),postal=field('PSČ','zr-postal'),full=field('Celá adresa','zr-full');
 const apply=button('Použít adresu ve formuláři',true),ca=node('div',null,'zr-actions');ca.append(apply);
 confirm.append(candidateText,help,street.box,city.box,postal.box,full.box,ca);
 dialog.append(node('div',null,'zr-accent'),title,intro,query.box,actions,status,results,confirm);d.body.append(dialog);
 let target=null,selected=null,controller=null,version=0;
 function invalidate(){version++;controller?.abort();controller=null;go.disabled=false;results.replaceChildren();confirm.hidden=true;selected=null;status.textContent='';}
 function open(t){target=t;invalidate();title.textContent='Ověření adresy · '+t.label;query.input.value=clean(t.fields.map(e=>e.value).filter(Boolean).join(', ')).slice(0,100);dialog.showModal();query.input.focus();}
 close.addEventListener('click',()=>dialog.close());
 dialog.addEventListener('close',()=>{invalidate();target=null;query.input.value='';[street,city,postal,full].forEach(x=>x.input.value='');});
 query.input.addEventListener('input',invalidate);
 query.input.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();go.click();}});
 go.addEventListener('click',async()=>{
  invalidate();const v=version,c=new AbortController();controller=c;go.disabled=true;status.textContent='Vyhledávám v RÚIAN…';const timer=setTimeout(()=>c.abort(),10000);
  try{const list=await search(query.input.value,c.signal);if(v!==version||!dialog.open)return;
   status.textContent=list.length?'Vyberte odpovídající adresní místo. Výsledek nemusí přesně odpovídat zadání.':'Nebyla nalezena odpovídající adresa. Upravte dotaz nebo pokračujte ručně.';
   for(const row of list){const b=node('button',row,'zr-result');b.type='button';b.setAttribute('aria-pressed','false');
    b.addEventListener('click',()=>{selected=row;for(const btn of results.children)btn.setAttribute('aria-pressed',String(btn===b));candidateText.textContent='Vybráno z RÚIAN: '+row;
     const split=target.fields.length===3;[street,city,postal].forEach(x=>x.box.hidden=!split);full.box.hidden=split;
     const p=parseAddress(row);if(split){street.input.value=p?.street||'';city.input.value=p?.city||'';postal.input.value=p?.postal||'';help.textContent=p?'Zkontrolujte rozdělení adresy do polí. Případně je upravte před potvrzením.':'Adresu nelze spolehlivě rozdělit. Vyplňte části ručně podle vybraného výsledku.';}else{full.input.value=row;help.textContent='Zkontrolujte výslednou adresu před vložením.';}confirm.hidden=false;apply.focus();
    });results.append(b);
   }
  }catch(e){if(v===version&&dialog.open)status.textContent=e.name==='AbortError'?'ČÚZK neodpověděl včas. Ruční zadání zůstává dostupné.':(e.message?.startsWith('Zadejte')?e.message:'Ověření nyní není dostupné (síť nebo omezení prohlížeče). Pokračujte ručně.');}finally{clearTimeout(timer);if(v===version)go.disabled=false;}
 });
 apply.addEventListener('click',()=>{
  if(!target||!selected)return;const split=target.fields.length===3;const values=split?[clean(street.input.value),clean(city.input.value),clean(postal.input.value)]:[clean(full.input.value)];
  if(split){const digits=values[2].replace(/\s/g,'');if(!values[0]||!values[1]||!/^\d{5}$/.test(digits)){help.textContent='Doplňte ulici / část obce s číslem, město a pětimístné PSČ.';return;}values[2]=digits.slice(0,3)+' '+digits.slice(3);}else if(!values[0]){help.textContent='Doplňte celou adresu.';return;}
  if(target.fields.some((el,i)=>!el.isConnected||el.disabled||el.readOnly||(el.maxLength>=0&&values[i].length>el.maxLength))){help.textContent='Některé pole nelze bezpečně vyplnit. Vložte údaje ručně.';return;}
  target.fields.forEach((el,i)=>el.value=values[i]);target.fields.forEach(el=>{el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));});target.status.textContent='Adresa vložena po výběru z RÚIAN. Zkontrolujte správnost.';dialog.close();
 });
 function add(fields,label){const first=fields[0];if(!first||first.dataset.zrAttached)return;first.dataset.zrAttached='1';const wrap=node('div',null,'zr-launch'),b=button('Ověřit adresu · RÚIAN'),st=node('span');st.setAttribute('data-zr-status','');st.setAttribute('role','status');wrap.append(b,st);const anchor=first.closest('form[data-rekap]')?(first.closest('.has-icon')||first):(first.closest('body[data-ko-template] .input-wrapper')||first.closest('.form-floating')||first);anchor.insertAdjacentElement('afterend',wrap);const t={fields,label,status:st};b.addEventListener('click',()=>open(t));fields.forEach(el=>el.addEventListener('input',()=>{st.textContent='';}));}
 const selector='input:not([type=hidden]):not([type=checkbox]):not([type=radio]),textarea';
 for(const form of d.querySelectorAll('form')){const find=name=>Array.from(form.querySelectorAll(selector)).find(e=>e.name===name&&!e.disabled&&!e.readOnly);
  const groups=form.hasAttribute('data-rekap')?[['trvala','trvalá adresa zákazníka'],['sidlo','sídlo firmy'],['odber','adresa odběrného místa']]:[['trvala','adresa adresáta'],['sidlo','sídlo notáře'],['korespondencni','korespondenční adresa']];
  for(const [suffix,label] of groups){const fields=['ulice_','mesto_','psc_'].map(p=>find(p+suffix));if(fields.every(Boolean))add(fields,label);}
  for(const [name,label] of [['bydliste_zemreleho','bydliště zůstavitele'],['adresa_OM','odběrné místo'],['adresa_odberneho_mista','odběrné místo']]){const e=find(name);if(e)add([e],label);}
 }
}
if(d.readyState==='loading')d.addEventListener('DOMContentLoaded',init,{once:true});else init();
})(typeof window==='undefined'?globalThis:window);
