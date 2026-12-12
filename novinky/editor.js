/* Veřejné novinky: bezpečné zobrazení obsahu, bez redakčních funkcí. */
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
 return (Object.hasOwn(authorPhotos,key)?authorPhotos[key]:'');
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
})();
