/* Redakční editor: společný bezpečný HTML obsah pro zdrojový i vizuální režim. */
(() => {
'use strict';
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const standardColors={success:'#94C11F',primary:'#2563EB',warning:'#F99F1C',danger:'#DC2626',purple:'#9362D6',info:'#0891B2',dark:'#1E293B',secondary:'#64748B',light:'#64748B'};
const hex=s=>/^#[0-9a-f]{6}$/i.test(String(s||''))?String(s).toUpperCase():null;
const colorOf=s=>hex(s)||(Object.hasOwn(standardColors,s)?standardColors[s]:standardColors.success);
const palette=[['#94C11F','epet'],['#F99F1C','Dobrá Energie'],['#9362D6','Fialová'],['#2563EB','Modrá'],['#0891B2','Tyrkysová'],['#DC2626','Červená'],['#475569','Břidlicová'],['#0D9488','Petrolejová'],['#DB2777','Růžová'],['#6366F1','Indigo'],['#B45309','Jantarová'],['#1E293B','Tmavá'],['#65A30D','Limetková'],['#16A34A','Zelená'],['#EA580C','Oranžová'],['#0284C7','Azurová'],['#7C3AED','Fialová sytá'],['#BE123C','Karmínová'],['#78716C','Teplá šedá'],['#CA8A04','Zlatá']];
const groups={
 'Obecné':'newspaper:Noviny|megaphone:Oznámení|bell:Upozornění|info-circle:Informace|exclamation-triangle:Varování|exclamation-circle:Důležité|check-circle:Potvrzení|x-circle:Zrušení|patch-check:Ověřeno|stars:Novinka|lightbulb:Nápad|pin-angle:Připnutí|calendar3:Kalendář|clock:Čas|clock-history:Historie|flag:Priorita|bookmark:Záložka|search:Vyhledávání|question-circle:Nápověda|arrow-repeat:Aktualizace',
 'Energetika':'lightning-charge:Elektřina|fuel-pump-diesel:Plyn a palivo|fire:Plyn plamen|sun:Fotovoltaika FVE|house-gear:Tepelné čerpadlo|plug:Připojení OM|speedometer:Měření elektroměr plynoměr|thermometer-half:Vytápění|battery-charging:Baterie|lightbulb-fill:Osvětlení|ev-station:Dobíjení|power:Zapnutí vypnutí|building-gear:Distribuce|diagram-3:Síť|house:Domácnost',
 'Dokumenty a smlouvy':'file-earmark-text:Dopis dokument|file-earmark-word:Word|file-earmark-pdf:PDF|journal-check:Manuál|book:Pracovní postup|book-half:Školení|journal-code:Kód|journal-richtext:Text|clipboard-check:Kontrola|list-check:Úkoly|file-earmark-plus:Nový dokument|file-earmark-diff:Změna dokumentu|pencil-square:Úprava|file-earmark-ruled:Smlouva|pen:Podpis|person-badge:Identifikace|people:Dědicové|person-exclamation:Zákazník|building:Firma|briefcase:Firemní agenda|folder2-open:Složka',
 'Finance a fakturace':'receipt:Faktura|receipt-cutoff:Vyúčtování|tags:Ceníky sazby|tags-fill:Cena|wallet2:Platby|piggy-bank:Přeplatky|cash-coin:Úhrada|credit-card:Karta|bank:Banka|calculator:Výpočty kalkulačka|graph-up-arrow:Prolongace index|graph-down-arrow:Pokles|bar-chart:Statistika|currency-exchange:Měna|percent:Procenta|coin:Nedoplatek',
 'Komunikace':'envelope:E-mail|envelope-paper:Dopis pošta|envelope-paper-heart:Korespondence|send:Odeslání|mailbox:Datová schránka|chat-dots:SMS chat|chat-left-text:Zpráva|telephone:Telefon|headset:Zákaznická linka|inbox:Příchozí zpráva',
 'Technologie a média':'camera-video:Video návod|play-circle:Přehrát|mic:Zvuk podcast|volume-up:Audio|tv:HDO vysílání|youtube:YouTube|camera-reels:Video|monitor:Obrazovka|window:Portál aplikace|gear:Nastavení|sliders2:Nastavení filtrů|tools:Nástroje|wrench:Oprava|motherboard-fill:Technika|code-slash:HTML|shield-check:Bezpečnost|lock:Ochrana|link-45deg:Odkaz|cloud-download:Stažení|box-arrow-up-right:Externí odkaz|globe:Web|grid:Rozcestník|layout-text-window:Rozhraní'
};
const icons=Object.entries(groups).flatMap(([group,items])=>items.split('|').map(x=>{const [key,label]=x.split(':');return {value:'bi bi-'+key,label,group,key}}));
const labels=Object.fromEntries(Object.entries(NewsroomTaxonomy.categories).map(([k,v])=>[k,v[0]]));
const statuses={new:'Novinka',updated:'Aktualizováno',warning:'Upozornění',correction:'Oprava',normal:'Sdělení'};
const brands={epet:'epet',de:'Dobrá Energie',both:'Oba dodavatelé'};
const iso=s=>/^\d{4}-\d{2}-\d{2}$/.test(String(s||''))?String(s):'';
const dateLabel=s=>iso(s)?s.split('-').reverse().join('. '):'';
function today(){const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function flagsHTML(item,includeStatus){
 const list=[];
 if(includeStatus&&Object.hasOwn(statuses,item.status))list.push('<span class="news-status news-status--'+item.status+'">'+statuses[item.status]+'</span>');
 if(item.priority==='critical'||item.priority==='important')list.push('<span class="news-extra-flag '+item.priority+'">'+(item.priority==='critical'?'Kritická':'Důležitá')+'</span>');
 if(item.brand!=='both'&&Object.hasOwn(brands,item.brand))list.push('<span class="news-extra-flag">'+brands[item.brand]+'</span>');
 if(iso(item.effectiveFrom))list.push('<span class="news-extra-flag">Platnost od '+esc(dateLabel(item.effectiveFrom))+'</span>');
 return list.length?'<div class="news-extra-flags">'+list.join('')+'</div>':'';
}
// Rebuild parsed markup in an inert template. No script, event handlers, remote CSS,
// executable URLs, embedding, form controls, IDs, or arbitrary CSS positioning.
const allowed=new Set('a abbr b blockquote br caption code col colgroup dd del details div dl dt em figcaption figure font h1 h2 h3 h4 h5 h6 hr i img ins kbd li mark ol p pre s samp small span strong sub summary sup table tbody td th thead tfoot tr u ul'.split(' '));
const drop=new Set('script style link meta base iframe frame frameset object embed svg math form input textarea select button video audio source canvas noscript template'.split(' '));
const styles=new Set('color background-color font-weight font-style font-size font-family text-decoration text-decoration-line text-align line-height vertical-align white-space list-style-type border border-color border-style border-width border-top border-bottom border-left border-right border-radius padding padding-top padding-right padding-bottom padding-left margin margin-top margin-right margin-bottom margin-left width max-width height'.split(' '));
const safeClass=/^(?:nr-article-(?:path-heading|path|bullet)|nr-knowledge-link|news-block(?:-(?:warning|date|link|stop))?|ql-(?:align-(?:center|right|justify)|indent-[1-8]|size-(?:small|large|huge)|font-(?:serif|monospace)|direction-rtl|syntax)|ql-emojiblot|emoji|table(?:-bordered|-striped|-sm)?|text-(?:muted|success|danger|warning|primary|secondary|center|start|end)|fw-(?:bold|normal|semibold)|fst-italic|bi|bi-[a-z0-9-]+)$/;
function safeURL(value,kind){
 const v=String(value||'').trim();
 if(!v||/[\u0000-\u001f\u007f]/.test(v))return null;
 if(kind==='img'&&/^data:image\/(?:png|jpeg|gif|webp);base64,[a-z0-9+/=]+$/i.test(v)&&v.length<1800000)return v;
 try{const parsed=new URL(v,location.href);return (kind==='img'?['https:','http:']:['https:','http:','mailto:','tel:']).includes(parsed.protocol)?v:null}catch(_){return null}
}
function sanitize(raw){
 const input=document.createElement('template');input.innerHTML=String(raw||'');
 const out=document.createElement('template');let changed=0;
 function walk(node,parent){
  if(node.nodeType===3){parent.append(document.createTextNode(node.nodeValue));return}
  if(node.nodeType!==1){changed++;return}
  const tag=node.localName.toLowerCase();
  if(node.namespaceURI!=='http://www.w3.org/1999/xhtml'||drop.has(tag)){changed++;return}
  if(!allowed.has(tag)){changed++;for(const ch of node.childNodes)walk(ch,parent);return}
  const el=document.createElement(tag==='font'?'span':tag);
  for(const a of node.attributes){
   const n=a.name.toLowerCase(),v=a.value;
   if(n==='href'&&tag==='a'){const url=safeURL(v,'link');if(url)el.setAttribute('href',url);else changed++}
   else if(n==='src'&&tag==='img'){const url=safeURL(v,'img');if(url)el.setAttribute('src',url);else changed++}
   else if(n==='target'&&tag==='a'){if(v==='_blank'||v==='_self')el.setAttribute(n,v);else changed++}
   else if(n==='rel'&&tag==='a'){}
   else if(n==='class'){const safe=v.split(/\s+/).filter(x=>safeClass.test(x));if(safe.length)el.className=safe.join(' ');if(safe.join(' ')!==v.trim())changed++}
   else if(n==='style'){
    const parsed=node.style;
    if(parsed)for(const property of Array.from(parsed)){const val=parsed.getPropertyValue(property);if(styles.has(property)&&!/(?:url\s*\(|var\s*\(|expression\s*\(|@|\\|[<>])/i.test(val))el.style.setProperty(property,val);else changed++}
   }
   else if(n==='color'&&tag==='font'){if(/^(#[0-9a-f]{3,8}|[a-z]{3,20})$/i.test(v))el.style.color=v;else changed++}
   else if(n==='face'&&tag==='font'){if(/^[a-z0-9 ,'-]{1,60}$/i.test(v))el.style.fontFamily=v;else changed++}
   else if(n==='size'&&tag==='font'){if(/^[1-7]$/.test(v))el.style.fontSize=({1:'10px',2:'12px',3:'14px',4:'16px',5:'18px',6:'22px',7:'28px'})[v];else changed++}
   else if(['alt','title'].includes(n))el.setAttribute(n,v.slice(0,1000));
   else if((['colspan','rowspan','span','start','width','height'].includes(n))&&/^\d{1,4}%?$/.test(v))el.setAttribute(n,v);
   else if(n==='open'&&tag==='details')el.setAttribute('open','');
   else if(n==='data-name'&&v.length<100)el.setAttribute(n,v);
   else if(tag==='img'&&((n==='loading'&&v==='lazy')||(n==='referrerpolicy'&&v==='no-referrer')))el.setAttribute(n,v);
   else changed++;
  }
  if(tag==='a'&&el.getAttribute('target')==='_blank')el.setAttribute('rel','noopener noreferrer');
  if(tag==='img'){if(!el.hasAttribute('src')){changed++;return}el.setAttribute('loading','lazy');el.setAttribute('referrerpolicy','no-referrer')}
  parent.append(el);for(const ch of node.childNodes)walk(ch,el);
 }
 for(const node of input.content.childNodes)walk(node,out.content);
 return {html:out.innerHTML,changed};
}

const ribbonInfo=NewsroomTaxonomy.categories;
function ribbonsHTML(categories,interactive=false){
 const list=[...new Set((Array.isArray(categories)?categories:[categories]).filter(Boolean))];
 if(!list.length)return '';
 return '<div class="news-ribbons" aria-label="Kategorie článku">'+list.map(c=>{
  const [label,color,icon]=Object.hasOwn(ribbonInfo,c)?ribbonInfo[c]:[String(c),'#536275','bookmark'];
  const canFilter=interactive&&Object.hasOwn(ribbonInfo,c)&&c!=='obecne';
  const inner='<i class="bi bi-'+icon+'" aria-hidden="true"></i><span>'+esc(label)+'</span>';
  return canFilter?'<button type="button" class="news-ribbon" style="--ribbon:'+color+'" data-news-category="'+esc(c)+'" title="Filtrovat: '+esc(label)+'" aria-label="Filtrovat kategorii '+esc(label)+'">'+inner+'</button>':'<span class="news-ribbon" style="--ribbon:'+color+'">'+inner+'</span>';
 }).join('')+'</div>';
}
/* Author photos are resolved by normalized name, with initials always available. */
const authorPhotos=Object.freeze({
 lukas:'../novinky/authors/lukas-nikolov.webp',
 'lukas nikolov':'../novinky/authors/lukas-nikolov.webp'
});
function authorPhoto(author){
 const key=String(author||'').trim().normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\s+/g,' ');
 return (typeof profiles!=='undefined'&&Object.hasOwn(profiles,key)&&safePhoto(profiles[key]?.url))||(Object.hasOwn(authorPhotos,key)?authorPhotos[key]:'');
}
function avatarHTML(author,initials){
 const photo=authorPhoto(author);
 return '<span class="news-avatar" aria-hidden="true"><span class="news-avatar-initials">'+esc(initials)+'</span>'+(photo?'<img class="news-avatar-photo" src="'+esc(photo)+'" alt="" width="40" height="40" loading="lazy" decoding="async">':'')+'</span>';
}
function hideFailedAuthorPhoto(event){
 const target=event.target;
 if(target?.matches?.('img.news-avatar-photo'))target.hidden=true;
}
document.addEventListener('error',hideFailedAuthorPhoto,true);
function metaHTML(item){
 const author=String(item.author||'Redakce').trim()||'Redakce';
 const key=author.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\s+/g,' ');
 const displayAuthor=key==='lukas'||key==='lukas nikolov'?'Lukáš Nikolov':author;
 const initials=displayAuthor.split(/\s+/).slice(0,2).map(p=>Array.from(p)[0]||'').join('').toLocaleUpperCase('cs');
 const date=String(item.date||'');
 const changed=String(item.updatedAt||item.updatedDate||item.lastUpdated||'');
 const chip=(value,label,icon,cls)=>value?'<span class="news-date-chip '+cls+'"><i class="bi bi-'+icon+'" aria-hidden="true"></i><span class="news-date-label">'+label+':</span> <time'+(iso(value)?' datetime="'+esc(value)+'"':'')+'>'+esc(iso(value)?dateLabel(value):value)+'</time></span>':'';
 return '<div class="card-meta news-editorial-meta news-signature"><div class="news-byline">'+avatarHTML(author,initials)+'<div class="news-meta-copy"><strong>'+esc(displayAuthor)+'</strong><div class="news-date-chips">'+chip(date,'Zveřejněno','calendar3','news-date')+chip(changed,'Aktualizováno','arrow-clockwise','news-updated-at')+'</div></div></div></div>';
}


function classify(items){
 for(const u of items){
  const found=NewsroomTaxonomy.articles[String(u.id)];
  const p=Object.hasOwn(ribbonInfo,u.primaryCategory)?u.primaryCategory:found?.title===u.title?found.primaryCategory:'znalostka';
  u.legacyCategories=u.legacyCategories||u.category;u.primaryCategory=p;u.category=[p];u.tags=Array.isArray(u.tags)?u.tags:found?.title===u.title?found.tags.slice():[];
 }
 return items;
}
function tagsHTML(tags){return Array.isArray(tags)&&tags.length?'<div class="nr-tags">'+tags.map(t=>'<span>'+esc(t)+'</span>').join('')+'</div>':''}
const legacyHeadings={"3":["Co nástroj umí:"],"4":["🔍 Co materiál řeší:","🧩 Potřebné podklady dle distributora (zjednodušeně):","📝 Postup FO – shrnutí:","💡 Tipy:"],"7":["📨 Nová e-mailová šablona","ℹ️ Vysvětlení pojmu \"odchylka\"","⚠️ Pokuty za překročení rezervovaného příkonu","📊 Jak sledovat přetoky do sítě?"],"8":["▶️ Zpětné generování platebního kalendáře","▶️ Práce s duplicitními samoodečty"],"11":["✅ Co tím získáte:","🔗 Přímé odkazy na nové generátory:","⚙️ Jak to funguje:","⚠️ Před odesláním zákazníkovi:"],"1795292045172":["Co se změnilo?","Co zůstalo zachováno?","1. Jednotný a modernější vzhled manuálů","2. Přehlednější pracovní postupy","3. Vylepšené interaktivní funkce","4. Doplnění a zpřehlednění vybraných metodických informací"],"1776941440900":["Opravné faktury – Chybně navedené ceníky (epet & DE)","Metodika: Kauce (jistoty) a DPH"],"1775806363049":["🎯 K čemu manuál slouží?","📖 Co přesně v manuálu najdete?"],"1770365756524":["Smlouva za nulu","Smlouva za cenu","Pokud zákazník souhlasí:","Pokud zákazník nesouhlasí:"],"1770276791241":["Co strom řeší:","Základní pravidlo je následující","Šablony vysvětlují:"],"1768659237093":["Video pomůže pochopit:"],"1768551243955":["Co tento nástroj umí?"],"1766855450087":["Hlavní sekce a co dělají:","Co se změnilo:"],"1766854783210":["Co najdeš v jednotlivých sekcích:","Co se na webu změnilo:"],"1766480419334":["Fakturace","Samoodečty – závěr roku","Pravidla a odpovědnosti","Pohledávky a přerušení dodávek","Platby, SIPO a zálohy"]};

function legacyText(v){return String(v||'').replace(/[\u200b\ufeff]/g,'').replace(/\s+/g,' ').trim()}
function legacyRaw(raw){return String(raw||'').replace(/&lt;(\/?)(strong|b|em|i|h[2-4]|p|ul|ol|li|br)\s*&gt;/gi,'<$1$2>')}
function articleHTML(raw,id){
 const source=String(raw||'');
 const legacy=Object.hasOwn(NewsroomTaxonomy.articles,String(id));
 if(!legacy)return sanitize(source).html;
 const t=document.createElement('template');t.innerHTML=sanitize(legacyRaw(source)).html;
 const root=t.content;
 const headings=new Set((legacyHeadings[String(id)]||[]).map(legacyText));
 const blocks=new Set(['P','DIV','H1','H2','H3','H4','H5','H6','UL','OL','TABLE','BLOCKQUOTE','PRE','HR','DETAILS','FIGURE','DL']);
 const hasContent=n=>Boolean(legacyText(n.textContent)||n.querySelector?.('img,table,hr'));
 const hasBlock=n=>n.nodeType===1&&blocks.has(n.tagName);
 const isBreak=n=>n.nodeType===1&&n.tagName==='BR';
 // Legacy HTML contains arbitrary inline fonts and alignment. Keep meaningful emphasis and links.
 for(const el of root.querySelectorAll('[style]')){
  for(const k of ['font-family','font-size','line-height','text-align','background-color'])el.style.removeProperty(k);
  if(!el.getAttribute('style'))el.removeAttribute('style');
 }
 for(const el of [...root.querySelectorAll('b,i')]){
  const n=document.createElement(el.tagName==='B'?'strong':'em');for(const a of el.attributes)n.setAttribute(a.name,a.value);n.append(...el.childNodes);el.replaceWith(n);
 }
 // Rebuild loose inline content as paragraphs; break-separated historical lines become readable blocks.
 function arrange(parent){
  const sourceNodes=[...parent.childNodes], out=document.createDocumentFragment();
  let run=document.createDocumentFragment();
  function flush(){
   if(hasContent(run)){
    const value=legacyText(run.textContent);
    const heading=headings.has(value), path=/^(?:📂\s*)?(?:Stránk[uy]\s+(?:naleznete|najdete)|Kde\s+(?:nové|aktualizované)|📂\s*Otevřít)/iu.test(value);
    const p=document.createElement(heading&&!path?'h3':'p');
    if(path)p.className='nr-article-path-heading';
    p.append(run);out.append(p);
   }
   run=document.createDocumentFragment();
  }
  for(const node of sourceNodes){
   if(hasBlock(node)){flush();out.append(node)}
   else if(isBreak(node)){flush()}
   else run.append(node);
  }
  flush();parent.replaceChildren(out);
 }
 for(const el of [...root.querySelectorAll('div')].reverse()){
  if(el.closest('li,td,th,blockquote,pre,figure,details'))continue;
  arrange(el);
  el.replaceWith(...el.childNodes);
 }
 for(const p of [...root.querySelectorAll('p')]){
  if(p.closest('li,td,th,blockquote,pre,figure,details'))continue;
  if([...p.childNodes].some(isBreak)){
   const wrap=document.createElement('div');wrap.append(...p.childNodes);arrange(wrap);p.replaceWith(...wrap.childNodes);
  }
 }
 arrange(root);
 for(const p of [...root.querySelectorAll('p')]){
  if(p.closest('li,td,th,blockquote,pre,figure,details'))continue;
  const value=legacyText(p.textContent);
  if(!hasContent(p)){p.remove();continue}
  if(headings.has(value)&&!p.querySelector('a')){
   const h=document.createElement('h3');h.append(...p.childNodes);p.replaceWith(h);continue;
  }
  if(/^(?:📂\s*)?(?:Stránk[uy]\s+(?:naleznete|najdete)|Kde\s+(?:nové|aktualizované)|📂\s*Otevřít)/iu.test(value)&&!p.querySelector('a'))p.classList.add('nr-article-path-heading');
  if(p.querySelector('a')&&(/^(?:🔗|📂)/u.test(value)||value.includes('⏩')))p.classList.add('nr-article-path');
  if(/^[•🔹✅❌]\s*/u.test(value)&&!p.querySelector('a'))p.classList.add('nr-article-bullet');
 }
 // The two old standalone bullet headings are genuine sections, not list items.
 for(const ul of [...root.querySelectorAll('ul')]){
  if(![...ul.children].some(li=>li.tagName==='LI'&&headings.has(legacyText(li.textContent))&&!li.querySelector('ul,ol')))continue;
  const fragment=document.createDocumentFragment();let segment=ul.cloneNode(false);
  for(const node of [...ul.childNodes]){
   if(node.nodeType===1&&node.tagName==='LI'&&headings.has(legacyText(node.textContent))&&!node.querySelector('ul,ol')){
    if(segment.children.length)fragment.append(segment);
    segment=ul.cloneNode(false);
    const h=document.createElement('h3');h.append(...node.childNodes);fragment.append(h);
   }else segment.append(node);
  }
  if(segment.children.length)fragment.append(segment);
  ul.replaceWith(fragment);
 }
 // Existing path labels are kept verbatim. No invented URLs or link labels.
 for(const a of root.querySelectorAll('a[href]')){
  a.setAttribute('target','_blank');a.setAttribute('rel','noopener noreferrer');
  a.style.removeProperty('color');if(!a.getAttribute('style'))a.removeAttribute('style');
  if(legacyText(a.textContent)==='Znalostní báze')a.classList.add('nr-knowledge-link');
 }
 return t.innerHTML;
}


window.NewsEditor=Object.freeze({sanitize,colorOf,flagsHTML,safeURL,ribbonsHTML,metaHTML,classify,tagsHTML,articleHTML});
const knowledgeBase='https://sites.google.com/view/znalostn-bze/';
function anchorHTML(url,label,bold=false){return '<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+(bold?'<strong>':'')+esc(label)+(bold?'</strong>':'')+'</a>'}
function pathBlock(url='',label='Název aktualizované stránky'){
 return '<div class="news-block news-block-link"><p>📂 <strong>Stránku naleznete zde:</strong></p><p>🔗 '+anchorHTML(knowledgeBase,'Znalostní báze',true)+' ⏩ '+(url?anchorHTML(url,label,true):'<strong>'+esc(label)+'</strong>')+'</p></div><p><br></p>';
}
const blocks=[
 ['new','Co je nového?','bi-stars','<div class="news-block"><p>✨ <strong>Co je nového?</strong></p><ul><li>Doplňte přehled provedených změn.</li></ul></div>'],
 ['warning','Důležité upozornění','bi-exclamation-triangle','<div class="news-block news-block-warning"><p>⚠️ <strong>Důležité upozornění:</strong></p><p>Doplňte informaci, které je nutné věnovat pozornost.</p></div>'],
 ['date','Platnost od','bi-calendar3','<div class="news-block news-block-date"><p>📅 <strong>Platnost od:</strong> Doplňte datum účinnosti.</p><p>Doplňte případné podmínky.</p></div>'],
 ['link','Kde změnu najdete?','bi-link-45deg',pathBlock()],
 ['stop','Co již neplatí?','bi-x-circle','<div class="news-block news-block-stop"><p>❌ <strong>Co již neplatí?</strong></p><ul><li>Doplňte nahrazený nebo neplatný postup.</li></ul></div>']
];
const block=k=>blocks.find(x=>x[0]===k)[3];
const templates={
 app:'<p>V rámci rozvoje Znalostky jsme aktualizovali…</p>'+block('new')+'<h3>Co zůstalo zachováno?</h3><p>Doplňte informace o zachovaných funkcích.</p>'+block('link'),
 manual:'<p>Ve Znalostce je nově k dispozici pracovní postup…</p><h3>Kdy postup použít?</h3><p>Doplňte podmínky.</p><h3>Jak postupovat?</h3><ol><li>Doplňte první krok.</li><li>Doplňte další krok.</li></ol>'+block('warning')+block('link'),
 price:'<p>Dochází ke změně cen nebo distribučních sazeb.</p>'+block('date')+'<h3>Přehled změn</h3><table><thead><tr><th>Položka</th><th>Původní</th><th>Nová</th></tr></thead><tbody><tr><td>Doplňte</td><td>–</td><td>–</td></tr></tbody></table>'+block('link'),
 law:'<p>Doplňte právní předpis a stručný popis změny.</p>'+block('date')+'<h3>Dopad na pracovní postup</h3><p>Doplňte praktické dopady.</p>'+block('stop')+block('link'),
 warning:block('warning')+'<h3>Koho se změna týká?</h3><p>Doplňte okruh případů.</p><h3>Jak postupovat?</h3><p>Doplňte postup a kontaktní místo.</p>'+block('date'),
 blank:''
};
let ready=false,mode='visual',range=null,draftId=null,selectedColor='#94C11F',linkState=null;
function contentRaw(){return mode==='source'?$('admHTML').value:$('editor-container').innerHTML}
function readDraft(clean){
 const status=$('admType').value, date=$('admDate').value;
 const node={id:draftId,title:$('admTitle').value.trim(),date,category:[$('admPrimary').value],primaryCategory:$('admPrimary').value,tags:[...new Set($('admTags').value.split(',').map(t=>t.trim()).filter(Boolean))],icon:$('admIcon').value,color:selectedColor,author:$('admAuthor').value.trim()||'Redakce',isNew:status==='new',status,priority:$('admPriority').value,brand:$('admBrand').value,content:clean.html};
 if($('admSummary').value.trim())node.summary=$('admSummary').value.trim();
 if(iso($('admEffective').value))node.effectiveFrom=$('admEffective').value;
 if(status==='updated'||status==='correction')node.updatedAt=$('admUpdated').value||date;
 if($('admPinned').checked)node.pinned=true;
 return node;
}
function refresh(){
 const clean=sanitize(contentRaw()),n=readDraft(clean);
 $('draftTitle').textContent=n.title||'Nadpis aktualizace';
 $('draftIcon').style.setProperty('--article-color',colorOf(n.color));
 $('draftIcon').innerHTML='<i class="'+(icons.some(x=>x.value===n.icon)?n.icon:'bi bi-newspaper')+'" aria-hidden="true"></i>';
 $('draftFlags').innerHTML=flagsHTML(n,true)+(n.pinned?'<span class="news-extra-flag"><i class="bi bi-pin-angle-fill"></i> Připnuto</span>':'');
 $('draftCategories').innerHTML=ribbonsHTML(n.category);
 $('draftMeta').innerHTML=metaHTML(n);
 $('draftContent').innerHTML=clean.html;
 const temp=document.createElement('template');temp.innerHTML=clean.html.replace(/<\/(?:p|li|div|h[1-6]|tr)>|<br\s*\/?>/gi,'$& ');
 $('draftSummary').textContent=n.summary||(temp.content.textContent||'').replace(/\s+/g,' ').trim();
 $('editorMessage').textContent=clean.changed?'Některé nepodporované nebo nebezpečné prvky byly v náhledu odfiltrovány. Bezpečný obsah se použije v zápisu.':'';
 $('updatedDateWrap').hidden=!['updated','correction'].includes(n.status);
 $('generatedCode').style.display='none';$('copyNewsCode').hidden=true;$('copyNewsStatus').textContent='';
}
const norm=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function renderIcons(){
 const q=norm($('iconSearch').value.trim()), selected=$('admIcon').value;
 const matching=icons.filter(x=>norm(x.label+' '+x.group+' '+x.key).includes(q));
 $('iconGrid').replaceChildren(...matching.map(x=>{const b=document.createElement('button');b.type='button';b.title=x.label+' · '+x.group;b.setAttribute('aria-label',x.label);b.setAttribute('aria-pressed',String(x.value===selected));b.innerHTML='<i class="'+x.value+'" aria-hidden="true"></i>';b.addEventListener('click',()=>{$('admIcon').value=x.value;renderIcons();refresh()});return b}));
 if(!matching.length)$('iconGrid').textContent='Žádné odpovídající ikony.';
 const x=icons.find(x=>x.value===selected);$('iconSelection').textContent='Vybráno: '+(x?.label||'Noviny')+' · '+icons.length+' ikon';
}
function renderPalette(){
 $('colorPalette').replaceChildren(...palette.map(([v,name])=>{const b=document.createElement('button');b.type='button';b.className='red-swatch';b.style.backgroundColor=v;b.title=name+' '+v;b.setAttribute('aria-label',b.title);b.setAttribute('aria-pressed',String(v===selectedColor));b.addEventListener('click',()=>setColor(v));return b}));
}
function setColor(v){const c=hex(v);if(!c){$('colorError').textContent='Zadejte HEX ve formátu #RRGGBB.';return false}selectedColor=c;$('admColor').value=c;$('customColor').value=c;$('colorError').textContent='';renderPalette();refresh();return true}
function saveRange(){const s=window.getSelection();if(s&&s.rangeCount&&$('editor-container').contains(s.getRangeAt(0).commonAncestorContainer))range=s.getRangeAt(0).cloneRange()}
function restoreRange(){const editor=$('editor-container');editor.focus();const s=window.getSelection();if(!s)return;let r=range;if(!r||!editor.contains(r.commonAncestorContainer)){r=document.createRange();r.selectNodeContents(editor);r.collapse(false)}s.removeAllRanges();s.addRange(r)}
function insert(html){const safe=sanitize(html).html;if(mode==='source'){const e=$('admHTML');e.setRangeText(safe,e.selectionStart,e.selectionEnd,'end');refresh();return}restoreRange();if(!document.execCommand('insertHTML',false,safe)){const s=window.getSelection(),r=s.getRangeAt(0),f=r.createContextualFragment(safe);r.deleteContents();const last=f.lastChild;r.insertNode(f);if(last){r.setStartAfter(last);r.collapse(true);s.removeAllRanges();s.addRange(r)}}saveRange();refresh()}
function command(name,value){if(mode!=='visual')return;restoreRange();document.execCommand(name,false,value??null);saveRange();refresh()}

// Inline link form works even when browser dialogs are restricted in embedded pages.
function normalizeLink(value){
 let v=String(value||'').trim();
 if(/^www\./i.test(v))v='https://'+v;
 if(!/^(?:https?:\/\/|mailto:|tel:|\/(?!\/)|#)/i.test(v))return null;
 return safeURL(v,'link');
}
function selectedAnchor(r,editor){
 if(!r)return null;
 const n=r.commonAncestorContainer,el=n.nodeType===1?n:n.parentElement;
 const a=el?.closest('a');return a&&editor.contains(a)?a:null;
}
function openLink(kind='link'){
 const editor=$('editor-container');
 let selected='',existing=null,snapshot=null,sourceStart=0,sourceEnd=0;
 if(mode==='visual'){
  const selection=window.getSelection();
  if(selection?.rangeCount&&editor.contains(selection.getRangeAt(0).commonAncestorContainer))saveRange();
  snapshot=range&&editor.contains(range.commonAncestorContainer)?range.cloneRange():null;
  if(kind==='link'){existing=selectedAnchor(snapshot,editor);selected=existing?existing.textContent:(snapshot?.toString()||'');}
 }else{
  const area=$('admHTML');sourceStart=area.selectionStart;sourceEnd=area.selectionEnd;
  if(kind==='link'){const t=document.createElement('template');t.innerHTML=area.value.slice(sourceStart,sourceEnd);selected=t.content.textContent||'';}
 }
 linkState={kind,mode,snapshot,existing,sourceStart,sourceEnd,selected};
 $('linkPanelTitle').textContent=kind==='path'?'Odkaz na aktualizovanou stránku':existing?'Upravit odkaz':'Vložit odkaz';
 $('linkLabel').value=selected;
 $('linkURL').value=existing?.getAttribute('href')||'';
 $('linkLabel').placeholder=kind==='path'?'Název aktualizované stránky':'Text odkazu (volitelné)';
 $('linkError').textContent='';
 $('linkPanel').hidden=false;
 $('linkURL').focus();
}
function closeLink(){const state=linkState;linkState=null;$('linkPanel').hidden=true;$('linkError').textContent='';if(!state)return;if(state.mode==='visual'){range=state.snapshot;restoreRange();}else{$('admHTML').focus();$('admHTML').setSelectionRange(state.sourceStart,state.sourceEnd);}}
function submitLink(){
 const state=linkState;if(!state)return;
 const url=normalizeLink($('linkURL').value),label=$('linkLabel').value.trim();
 if(!url){$('linkError').textContent='Zadejte platnou adresu odkazu (např. https://…).';$('linkURL').focus();return;}
 if(state.kind==='path'&&!label){$('linkError').textContent='Doplňte název aktualizované stránky.';$('linkLabel').focus();return;}
 closeLink();
 if(state.kind==='path'){insert(pathBlock(url,label));return;}
 const editor=$('editor-container');
 if(state.mode==='visual'&&state.existing&&editor.contains(state.existing)){
  const a=state.existing;a.setAttribute('href',url);a.setAttribute('target','_blank');a.setAttribute('rel','noopener noreferrer');
  if(label&&label!==state.selected)a.textContent=label;
  const r=document.createRange();r.setStartAfter(a);r.collapse(true);range=r;restoreRange();refresh();return;
 }
 if(state.mode==='visual'&&state.snapshot&&!state.snapshot.collapsed&&(!label||label===state.selected)){
  // Preserve inline formatting of the selected text when the browser supports linking.
  restoreRange();
  if(document.execCommand('createLink',false,url)){
   for(const a of editor.querySelectorAll('a'))if(a.getAttribute('href')===url||a.href===url){a.setAttribute('target','_blank');a.setAttribute('rel','noopener noreferrer');}
   saveRange();refresh();return;
  }
 }
 insert(anchorHTML(url,label||state.selected||url));
}

function switchMode(next){
 if(linkState)closeLink();
 if(mode===next)return;
 if(next==='source')$('admHTML').value=$('editor-container').innerHTML;
 else{const clean=sanitize($('admHTML').value);$('editor-container').innerHTML=clean.html;range=null}
 mode=next;$('visualPanel').hidden=mode!=='visual';$('sourcePanel').hidden=mode!=='source';$('visualMode').setAttribute('aria-pressed',String(mode==='visual'));$('sourceMode').setAttribute('aria-pressed',String(mode==='source'));refresh();
}
function initialize(){
 if(ready)return;ready=true;draftId=Date.now();$('admDate').value=today();$('admUpdated').value=today();
 const editor=$('editor-container');document.addEventListener('selectionchange',saveRange);
 editor.addEventListener('input',refresh);
 editor.addEventListener('paste',e=>{e.preventDefault();const html=e.clipboardData?.getData('text/html');insert(html||esc(e.clipboardData?.getData('text/plain')||'').replace(/\r?\n/g,'<br>'))});
 editor.addEventListener('drop',e=>e.preventDefault());
 $('admHTML').addEventListener('input',refresh);
 $('sourceLink').addEventListener('click',()=>openLink());
 $('linkConfirm').addEventListener('click',submitLink);
 $('linkCancel').addEventListener('click',closeLink);
 $('linkPanel').addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();closeLink()}else if(e.key==='Enter'&&e.target.matches('input')){e.preventDefault();submitLink()}});
 editor.addEventListener('click',e=>{if(e.target.closest('a'))e.preventDefault()});
 for(const id of ['admTitle','admSummary','admType','admPriority','admBrand','admAuthor','admDate','admEffective','admUpdated','admPinned','admPrimary','admTags'])$(id).addEventListener('input',refresh);
 $('catCheckboxes').addEventListener('change',refresh);$('iconSearch').addEventListener('input',renderIcons);
 $('customColor').addEventListener('input',()=>setColor($('customColor').value));
 $('admColor').addEventListener('input',()=>{const v=$('admColor').value;if(hex(v))setColor(v);else $('colorError').textContent='Zadejte HEX ve formátu #RRGGBB.'});
 $('visualMode').addEventListener('click',()=>switchMode('visual'));$('sourceMode').addEventListener('click',()=>switchMode('source'));
 $('applyTemplate').addEventListener('click',()=>{if(contentRaw().trim()&&!confirm('Nahradit dosavadní obsah zvolenou šablonou?'))return;const t=templates[$('admTemplate').value]||'';if(mode==='source')$('admHTML').value=t;else editor.innerHTML=sanitize(t).html;range=null;refresh()});
 $('redBlocks').replaceChildren(...blocks.map(([key,label,icon,html])=>{const b=document.createElement('button');b.type='button';b.innerHTML='<i class="bi '+icon+'"></i> '+esc(label);b.addEventListener('mousedown',e=>e.preventDefault());b.addEventListener('click',()=>key==='link'?openLink('path'):insert(html));return b}));
 $('redToolbar').addEventListener('mousedown',e=>{if(e.target.closest('button'))e.preventDefault()});
 $('redToolbar').addEventListener('click',e=>{const b=e.target.closest('button[data-command]');if(!b)return;const cmd=b.dataset.command;
  if(cmd==='createLink'){openLink();}
  else if(cmd==='insertImage'){const url=prompt('URL obrázku (https://…)');if(!url)return;const safe=safeURL(url,'img');if(!safe){alert('Tento typ odkazu není podporován.');return}insert('<img src="'+esc(safe)+'" alt="Obrázek">');}
  else if(cmd==='insertTable'){insert('<table><thead><tr><th>Nadpis 1</th><th>Nadpis 2</th></tr></thead><tbody><tr><td>Údaj</td><td>Údaj</td></tr><tr><td>Údaj</td><td>Údaj</td></tr></tbody></table><p><br></p>')}
  else command(cmd);
 });
 $('redHeading').addEventListener('change',()=>command('formatBlock',$('redHeading').value));
 $('textColor').addEventListener('change',()=>command('foreColor',$('textColor').value));
 $('highlightColor').addEventListener('change',()=>command('hiliteColor',$('highlightColor').value));
 $('redEmoji').addEventListener('change',()=>{if($('redEmoji').value)insert(esc($('redEmoji').value));$('redEmoji').value=''});
 renderIcons();renderPalette();refresh();
}

const draftKey='znalostka_newsroom_drafts_v1';
let drafts={};try{const d=JSON.parse(localStorage.getItem(draftKey)||'{}');if(d&&typeof d==='object'&&!Array.isArray(d))drafts=d}catch(_){}
function published(){return typeof updates!=='undefined'?updates:[]}
function loadDraft(u){
 initialize();if(linkState)closeLink();mode='visual';$('visualPanel').hidden=false;$('sourcePanel').hidden=true;$('visualMode').setAttribute('aria-pressed','true');$('sourceMode').setAttribute('aria-pressed','false');
 draftId=u?.id||Date.now();range=null;
 const values={admTitle:u?.title||'',admSummary:u?.summary||'',admType:Object.hasOwn(statuses,u?.status)?u.status:u?.isNew?'new':'normal',admPriority:u?.priority||'normal',admBrand:u?.brand||'both',admAuthor:u?.author||'Lukáš',admDate:u?.date||today(),admEffective:u?.effectiveFrom||'',admUpdated:u?.updatedAt||today(),admPrimary:u?.primaryCategory||'znalostka',admTags:(u?.tags||[]).join(', '),admIcon:u?.icon||'bi bi-newspaper'};
 for(const [k,v] of Object.entries(values))$(k).value=v;
 $('admPinned').checked=Boolean(u?.pinned);$('editor-container').innerHTML=articleHTML(u?.content||'',u?.id);$('admHTML').value=$('editor-container').innerHTML;
 setColor(colorOf(u?.color));renderIcons();refresh();$('adminEditor').style.display='block';$('adminEditor').scrollIntoView({behavior:'smooth'});
}
function listAdmin(){
 const q=norm($('nrAdminSearch').value);const all=[...published(),...Object.values(drafts).filter(d=>!published().some(u=>String(u.id)===String(d.id)))];
 const items=all.filter(u=>norm(u.title+' '+(drafts[String(u.id)]?.title||'')).includes(q));
 $('nrAdminList').replaceChildren(...items.map(u=>{
  const d=drafts[String(u.id)],row=document.createElement('div');row.className='nr-admin-row';
  const info=document.createElement('div');const title=document.createElement('strong');title.textContent=(d||u).title||'Bez názvu';const sub=document.createElement('small');sub.textContent=((labels[(d||u).primaryCategory]||'Znalostka')+' · '+((d||u).date||'')+' · '+(d?'Koncept':'Publikováno'));info.append(title,sub);
  const b=document.createElement('button');b.type='button';b.className='btn btn-sm btn-outline-secondary';b.textContent='Upravit';b.addEventListener('click',()=>loadDraft(d||u));row.append(info,b);
  if(d){const del=document.createElement('button');del.type='button';del.className='btn btn-sm btn-outline-danger';del.textContent='Zahodit koncept';del.addEventListener('click',()=>{if(confirm('Zahodit pouze lokální koncept?')){delete drafts[String(u.id)];persistDrafts();listAdmin()}});row.append(del)}
  return row
 }));
}
function persistDrafts(){try{localStorage.setItem(draftKey,JSON.stringify(drafts));$('nrDraftStatus').textContent='Koncepty uloženy v tomto prohlížeči.'}catch(_){$('nrDraftStatus').textContent='Místní úložiště není dostupné. Koncept zůstává pouze do zavření stránky; použijte export.'}}

const profileKey='znalostka_newsroom_authors_v1',historyKey='znalostka_newsroom_history_v1';
function localObject(key){try{const a=JSON.parse(localStorage.getItem(key)||'{}');return a&&typeof a==='object'&&!Array.isArray(a)?a:{}}catch(_){return {}}}
const profiles=localObject(profileKey), history=localObject(historyKey);
const authorKey=s=>String(s||'').trim().normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\s+/g,' ');
function safePhoto(v){try{const u=new URL(String(v||''));return u.protocol==='https:'?u.href:''}catch(_){return ''}}
function storeSettings(key,value){try{localStorage.setItem(key,JSON.stringify(value));return true}catch(_){return false}}
function renderSettings(){
 const box=$('nrCategorySettings');box.replaceChildren(...Object.entries(NewsroomTaxonomy.categories).map(([k,[name,color,icon]])=>{
  const row=document.createElement('div');row.className='nr-setting-row';row.dataset.category=k;
  const label=document.createElement('label');label.textContent='Rubrika '+name;
  const n=document.createElement('input');n.className='form-control';n.value=name;n.maxLength=60;n.setAttribute('aria-label','Název rubriky '+name);
  const c=document.createElement('input');c.type='color';c.value=color;c.setAttribute('aria-label','Barva rubriky '+name);
  row.append(label,n,c);return row;
 }));
 const list=$('nrAuthorList');list.replaceChildren(...Object.entries(profiles).map(([k,v])=>{const row=document.createElement('div');row.className='nr-setting-row';const label=document.createElement('span');label.textContent=v.name||k;const b=document.createElement('button');b.type='button';b.className='btn btn-sm btn-outline-secondary';b.textContent='Odebrat vlastní profil';b.addEventListener('click',()=>{delete profiles[k];storeSettings(profileKey,profiles);renderSettings();if(typeof renderNews==='function')renderNews()});row.append(label,b);return row}));
 const h=$('nrHistory');const entries=Object.entries(history).flatMap(([id,items])=>Array.isArray(items)?items.map(x=>({...x,id})):[]).sort((a,b)=>b.savedAt.localeCompare(a.savedAt));
 h.replaceChildren(...entries.slice(0,100).map(e=>{const row=document.createElement('div');row.className='nr-admin-row';const p=document.createElement('div');p.textContent=(e.article.title||'Bez názvu')+' · '+new Date(e.savedAt).toLocaleString('cs-CZ');const b=document.createElement('button');b.type='button';b.className='btn btn-sm btn-outline-secondary';b.textContent='Otevřít verzi';b.addEventListener('click',()=>loadDraft(e.article));row.append(p,b);return row}));
 if(!entries.length)h.textContent='Zatím žádná uložená historie.';
}
function rememberVersion(n){const k=String(n.id),list=Array.isArray(history[k])?history[k]:[];history[k]=[{savedAt:new Date().toISOString(),article:n},...list].slice(0,8);storeSettings(historyKey,history)}

function showAdmin(){$('nrAdmin').hidden=false;listAdmin();renderSettings();$('nrAdmin').scrollIntoView({behavior:'smooth'})}
document.addEventListener('DOMContentLoaded',()=>{
 $('nrNew').addEventListener('click',()=>loadDraft(null));
 $('nrSaveCategories').addEventListener('click',()=>{
  const changes={};for(const r of $('nrCategorySettings').querySelectorAll('[data-category]')){const [n,c]=r.querySelectorAll('input');if(n.value.trim()&&hex(c.value))changes[r.dataset.category]=[n.value.trim(),hex(c.value)];}
  if(!storeSettings('znalostka_newsroom_categories_v1',changes)){$('nrDraftStatus').textContent='Nastavení se nepodařilo uložit.';return}
  $('nrDraftStatus').textContent='Nastavení uloženo. Pro zobrazení nových barev obnovte stránku po uložení rozepsaného konceptu.';
 });
 $('nrSaveAuthor').addEventListener('click',()=>{const name=$('nrAuthorName').value.trim(),url=safePhoto($('nrAuthorPhoto').value);if(!name||!url){$('nrDraftStatus').textContent='Zadejte jméno a platnou HTTPS adresu fotografie.';return}profiles[authorKey(name)]={name,url};storeSettings(profileKey,profiles);renderSettings();if(typeof renderNews==='function')renderNews();$('nrDraftStatus').textContent='Profil autora uložen místně.';});
 $('nrCloseAdmin').addEventListener('click',()=>{$('nrAdmin').hidden=true;$('adminEditor').style.display='none'});
 $('nrAdminSearch').addEventListener('input',listAdmin);
 $('nrSaveDraft').addEventListener('click',()=>{const n=readDraft(sanitize(contentRaw()));if(!n.title)n.title='Rozpracovaný článek';drafts[String(n.id)]=n;rememberVersion(n);persistDrafts();listAdmin();renderSettings();$('copyNewsStatus').textContent='Koncept uložen.'});
 $('nrExport').addEventListener('click',()=>{const blob=new Blob([JSON.stringify({drafts:Object.values(drafts),categories:NewsroomTaxonomy.categories,authors:profiles,history},null,2)],{type:'application/json'});const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='znalostka-koncepty.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)});
});

window.showLogin=showAdmin;
window.checkLogin=showAdmin;
window.logout=()=>{if(linkState)closeLink();$('adminEditor').style.display='none'};
window.generateCode=()=>{
 initialize();
 if(!hex($('admColor').value)){alert('Zkontrolujte HEX kód barvy.');$('admColor').focus();return}
 const clean=sanitize(contentRaw()),node=readDraft(clean);
 if(!node.title){alert('Doplňte nadpis aktualizace.');$('admTitle').focus();return}
 if(!iso(node.date)){alert('Doplňte datum zveřejnění.');return}
 if(!node.category.length){alert('Vyberte alespoň jednu kategorii.');return}
 const t=document.createElement('template');t.innerHTML=clean.html;
 if(!(t.content.textContent||'').trim()&&!t.content.querySelector('img')){alert('Doplňte obsah aktualizace.');return}
 node.id=draftId;
 const res=$('generatedCode');res.style.display='block';res.innerText=JSON.stringify(node,null,2)+',';$('copyNewsCode').hidden=false;$('copyNewsStatus').textContent=clean.changed?'Zápis obsahuje bezpečné HTML po odfiltrování nepodporovaných prvků.':'Zápis je připraven ke zkopírování.';
};
})();