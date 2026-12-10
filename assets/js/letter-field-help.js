/* Kontextové nápovědy pro formuláře dopisů. Bez změny formulářových hodnot či exportu. */
(function(){
'use strict';
const hints=Object.freeze({
 spolecnost:'Vyberte dodavatele, za kterého dopis vystavujete. Volba určuje značku, kontakty a příslušnou šablonu.',
 pohlavi:'Zvolte typ adresáta podle jeho údajů. Volba ovlivňuje automatické oslovení.',
 pohlavi_adresata:'Zvolte pohlaví adresáta dopisu. Podle něj se upravuje oslovení a související formulace.',
 pohlavi_zemreleho:'Zvolte pohlaví zůstavitele podle podkladů. Používá se pro správné skloňování a formulace.',
 pohlavi_zakaznika:'Zvolte, zda šlo o zákazníka, nebo zákaznici. Podle volby se upraví odpovídající slovní tvary.',
 pohlavi_zakaznika_raw:'Zvolte pohlaví zůstavitele podle podkladů pro správné slovní tvary v dopisu.',
 pohlavi_vyplaceneho:'Zvolte pohlaví osoby, které byl přeplatek vyplacen, kvůli skloňování.',
 jmeno:'Uveďte jméno adresáta v základním tvaru; u firmy zadejte její název, pokud to umožňuje zvolený typ adresáta.',
 prijmeni:'Uveďte příjmení adresáta v základním tvaru. U firmy se řiďte zvoleným typem adresáta.',
 jmeno_notar:'Jméno notáře v základním tvaru, podle záhlaví došlé žádosti. Např. Jan.',
 prijmeni_notar:'Příjmení notáře v základním tvaru, podle záhlaví došlé žádosti. Např. Novák.',
 osloveni_notare_formalne:'Vyberte formální oslovení podle titulu a pohlaví notáře, například Vážený pane magistře.',
 osloveniCustom:'Pokud běžné oslovení nevyhovuje, zadejte vlastní formální oslovení. Zkontrolujte náhled dopisu.',
 osloveniDisplay:'Oslovení se vytváří automaticky podle typu adresáta a jeho jména. Zkontrolujte zobrazený tvar.',
 ulice_trvala:'Ulice a číslo popisné, případně orientační, na doručovací adrese adresáta. Např. Lipová 123/4.',
 mesto_trvala:'Obec nebo město doručovací adresy adresáta. Např. Praha.',
 psc_trvala:'PSČ doručovací adresy v českém formátu, například 110 00.',
 ulice_sidlo:'Ulice a číslo sídla notářské kanceláře podle došlé žádosti.',
 mesto_sidlo:'Město sídla notářské kanceláře podle došlé žádosti.',
 psc_sidlo:'PSČ sídla notářské kanceláře. Např. 110 00.',
 datum:'Datum vystavení dopisu. Vyberte z kalendáře, případně zadejte datum do pole.',
 datum_dopisu:'Datum vyhotovení dopisu, které bude uvedeno v jeho záhlaví.',
 datum_prijeti:'Datum, kdy byla žádost notáře přijata, nikoliv datum jejího vyhotovení.',
 spis_ND:'Vaše značka notářské kanceláře (ND). Opisujte přesně z doručené žádosti včetně lomítek a případných přípon.',
 spis_D:'Soudní spisová značka dědického řízení (D). Opisujte přesně z doručené žádosti.',
 druh:'Vyberte, čeho se žádost týká (např. přeplatků, plateb nebo faktur), podle jejího obsahu.',
 jmeno_zemreleho:'Jméno zůstavitele v základním tvaru podle žádosti nebo usnesení. Skloňování doplní generátor.',
 prijmeni_zemreleho:'Příjmení zůstavitele v základním tvaru podle žádosti nebo usnesení. Skloňování doplní generátor.',
 jmeno_zemreleho_tvar:'Zkontrolujte či doplňte jméno ve správném pádu podle věty v náhledu.',
 prijmeni_zemreleho_tvar:'Zkontrolujte či doplňte příjmení ve správném pádu podle věty v náhledu.',
 datum_narozeni:'Datum narození zůstavitele podle podkladů. Nezaměňujte s datem úmrtí.',
 datum_umrti:'Datum úmrtí zůstavitele podle žádosti, usnesení nebo ověřeného dokladu.',
 bydliste_zemreleho:'Poslední známé bydliště zůstavitele podle podkladů: ulice, číslo, obec a případně PSČ.',
 soud:'Název příslušného soudu uvedeného v usnesení nebo písemnosti. Např. Okresní soud v Trutnově.',
 jednaci_cislo:'Číslo jednací nebo spisová značka uvedená v příslušném usnesení; přepište ji včetně lomítek a přípon.',
 ean:'EAN odběrného místa elektřiny (18 číslic). Ověřte v ZIS, na smlouvě nebo faktuře.',
 eic:'EIC odběrného místa plynu (16 alfanumerických znaků). Ověřte v ZIS, na smlouvě nebo faktuře.',
 zakazniky_ucet:'Číslo zákaznického účtu (ZÚ) ze ZIS. Nejde o číslo smlouvy ani variabilní symbol.',
 zakaznicky_ucet:'Číslo zákaznického účtu (ZÚ) ze ZIS. Nejde o číslo smlouvy ani variabilní symbol.',
 komodita:'Vyberte komoditu, které se dopis týká: elektřina, plyn, případně obě podle dostupných možností.',
 cislo_smlouvy:'Číslo konkrétní smlouvy ze ZIS. Nezaměňujte s číslem ZÚ, EAN ani EIC.',
 format_souboru:'Vyberte PDF pro tisk či odeslání, nebo Word (DOCX) pro případnou další editaci.',
 'pdf-file-upload':'Volitelně vyberte PDF s textovou vrstvou od notáře. Načtené údaje před generováním zkontrolujte; čistý sken nemusí být čitelný.',
 'fullname-input':'Příjmení a jméno zákazníka v tomto pořadí pro předmět doprovodné zprávy. Zkontrolujte automaticky doplněnou hodnotu.',
 'data-box-input':'ID datové schránky adresáta (7 písmen nebo číslic). Ověřte podle žádosti nebo oficiálního seznamu datových schránek.',
 vyse_preplatku:'Celkový přeplatek v Kč podle aktuálního stavu zákaznického účtu. Zadejte kladnou částku před výpočtem zápočtu.',
 vyse_nedoplatku:'Celkový nedoplatek v Kč podle aktuálního stavu zákaznického účtu. Zadejte kladnou částku před výpočtem zápočtu.',
 castka_preplatek:'Částka přeplatku v Kč, která byla vyplacena. Ověřte podle evidence platby.',
 datum_vyplaceni:'Datum skutečného vyplacení přeplatku podle evidence plateb.',
 jmeno_vyplaceneho:'Jméno osoby, které byl přeplatek vyplacen, v základním tvaru.',
 prijmeni_vyplaceneho:'Příjmení osoby, které byl přeplatek vyplacen, v základním tvaru.',
 pocet_dedicu:'Celkový počet dědiců, mezi které se částka rozděluje rovným dílem podle usnesení. Zadejte celé kladné číslo.',
 podil:'Podíl konkrétního dědice podle usnesení vyjádřený v procentech. Např. 25 pro jednu čtvrtinu.',
 vyse_podilu:'Podíl adresáta podle usnesení vyjádřený v procentech. Např. 50 pro jednu polovinu.',
 splatnost_faktury:'Datum splatnosti příslušné faktury, uvedené na daňovém dokladu.',
 splatnost_kofa:'Datum splatnosti konečné faktury podle dokladu. Nezadávejte datum jejího vystavení.',
 dluh:'Výše evidovaného dluhu v Kč ke dni kontroly zákaznického účtu. Zadejte kladnou částku.',
 dluh_kofa:'Dlužná částka z konečné faktury v Kč. Ověřte aktuální zůstatek podle evidence úhrad.',
 vs:'Variabilní symbol určený k úhradě podle faktury nebo platebního předpisu. Opisujte všechny číslice.',
 cislo_sipo:'Spojovací číslo SIPO zákazníka podle jeho údajů nebo dokladu SIPO. Zachovejte všechny číslice.',
 bankovni_ucet:'Číslo bankovního účtu klienta určeného pro inkaso, včetně kódu banky a případného předčíslí. Ověřte v evidenci.',
 typ_identifikace:'Zvolte typ identifikátoru, který následně zadáte podle příslušného odběrného místa či smlouvy.',
 cislo_identifikace:'Zadejte identifikátor odpovídající zvolenému typu (EAN, EIC nebo jinému nabízenému údaji).',
 typ_om:'Vyberte typ odběrného místa nebo identifikátoru podle dostupných možností.',
 cislo_om:'Identifikační číslo odběrného místa odpovídající zvolenému typu. Ověřte v ZIS nebo na dokladu.',
 adresa_om:'Adresa odběrného místa, nikoliv automaticky trvalé bydliště zákazníka. Uveďte ulici, číslo a obec.',
 adresa_odberneho_mista:'Adresa odběrného místa, kterého se změna týká. Ověřte v ZIS nebo ve smlouvě.',
 odst_start:'Datum a čas začátku plánované odstávky podle oznámení distributora.',
 odst_end:'Datum a čas konce plánované odstávky podle oznámení distributora.',
 datum_prepisu:'Datum přepisu odběrného místa uvedené v podkladech k přepisu.',
 datum_uzavreni_smlouvy:'Datum uzavření dotčené smlouvy podle smluvní dokumentace v ZIS.',
 predmet_dopisu:'Stručný předmět dopisu, například Žádost o doplnění údajů. Bude uveden v dokumentu.',
 text_dopisu_editor:'Napište vlastní text dopisu. Lze použít odstavce, tučné písmo a seznamy; před exportem zkontrolujte náhled.',
 vraceni_dokumentu:'Zaškrtněte, pokud má dopis obsahovat pokyny pro vrácení dokumentů zákazníkem.',
 'c-cislo':'Číslo této konkrétní smlouvy ze ZIS. Každou další smlouvu přidejte samostatně.',
 'c-podpis':'Datum podpisu příslušné smlouvy podle smluvních podkladů.',
 'c-zahajeni':'Datum skutečného zahájení dodávek na této smlouvě podle ZIS.',
 'c-trvani':'Datum, do kterého smlouva trvá, nebo datum jejího ukončení podle názvu pole a stavu v ZIS.',
 'c-prolong':'Vyberte sjednanou délku prolongace podle podmínek této smlouvy.',
 'c-stav':'Vyberte odpovídající stav konkrétní smlouvy nebo fakturace podle nabízených možností a evidence.',
 'c-fakt':'Datum vystavení příslušné faktury podle daňového dokladu.',
 'c-castka':'Částka uvedená u této faktury v Kč podle názvu pole. Nezaměňujte ji s celkovým zůstatkem zákaznického účtu.',
 'c-ned':'Evidovaný nedoplatek této smlouvy v Kč podle aktuálního stavu. Zadejte kladnou částku.',
 'c-pre':'Evidovaný přeplatek této smlouvy v Kč podle aktuálního stavu. Zadejte kladnou částku.'
});
const norm=s=>String(s||'').trim().toLowerCase();
function fieldHint(field,label){
 const key=norm(field.name||field.id);
 const labelText=norm(label);
 if(key==='komodita'&&field.tagName==='INPUT')return hints.cislo_identifikace;
 if(key==='pohlavi'&&labelText.includes('pohlaví'))return hints.pohlavi_adresata;
 if(key==='jmeno'&&!labelText.includes('název')&&!labelText.includes('firma'))return 'Jméno adresáta dopisu v základním tvaru podle podkladů. Např. Jan.';
 if(key==='prijmeni'&&location.pathname.includes('/dedicke-rizeni/'))return 'Příjmení adresáta dopisu v základním tvaru podle podkladů. Např. Novák.';
 if(field.classList.contains('c-trvani')&&/ukončení|konec trvání/.test(labelText))return 'Datum ukončení této smlouvy nebo konce její platnosti podle evidence v ZIS.';
 if(field.classList.contains('c-castka')&&labelText.includes('přeplatek'))return 'Přeplatek z této faktury v Kč. Zadejte kladnou částku podle faktury a evidence.';
 if(hints[field.name])return hints[field.name];
 if(hints[key])return hints[key];
 if(hints[field.id])return hints[field.id];
 for(const c of field.classList)if(hints[c])return hints[c];
 if(field.type==='date')return 'Zadejte datum odpovídající údaji „'+label+'“ podle podkladů.';
 if(field.type==='datetime-local')return 'Zadejte datum a čas podle údaje „'+label+'“.';
 if(field.tagName==='SELECT')return 'Vyberte odpovídající možnost pro „'+label+'“ podle podkladů.';
 if(field.type==='checkbox')return 'Zaškrtněte, pokud se možnost „'+label+'“ vztahuje k tomuto případu.';
 if(field.readOnly)return 'Tento údaj je vypočtený nebo doplněný automaticky; zkontrolujte jeho správnost.';
 return 'Vyplňte údaj „'+label+'“ podle podkladů. Zkontrolujte jeho správnost v náhledu.';
}
const CSS=`
.field-help-icon{display:inline-flex!important;vertical-align:middle;align-items:center;justify-content:center;box-sizing:border-box;width:16px;height:16px;min-width:16px;margin-inline:5px 2px;padding:0!important;border:1px solid #a4afbd;border-radius:50%;background:#fff;color:#607185;cursor:help;user-select:none;position:relative;font:700 11px/1 Arial,sans-serif!important;letter-spacing:0;text-transform:none;flex:none}
.field-help-icon::before{content:"i"}
.field-help-icon:hover,.field-help-icon:focus-visible{background:var(--dn-pale,var(--accent-soft,#f1f5f9));color:var(--dn-brand-dark,var(--accent-dark,#334155));border-color:var(--dn-brand,var(--brand-color,#64748b));outline:none}
.field-help-icon:focus-visible{outline:2px solid var(--dn-brand,var(--brand-color,#64748b));outline-offset:2px}
.field-help-popup{position:fixed;z-index:2147483647;max-width:min(310px,calc(100vw - 20px));width:max-content;padding:10px 12px;border-radius:9px;background:#24364a;color:#fff;box-shadow:0 6px 22px #172b4540;font:400 12px/1.5 Inter,system-ui,sans-serif;text-align:left;overflow-wrap:anywhere;pointer-events:none;white-space:normal}
.field-help-popup[hidden],.d-none+.field-help-icon,[hidden]+.field-help-icon{display:none!important}
@media print{.field-help-icon,.field-help-popup{display:none!important}}
`;
function start(){
 if(document.getElementById('letter-field-help-style'))return;
 const forms=Array.from(document.querySelectorAll('form'));if(!forms.length)return;
 const correspondence=document.body.hasAttribute('data-ko-template');
 const style=document.createElement('style');style.id='letter-field-help-style';style.textContent=CSS;document.head.append(style);
 const popup=document.createElement('div');popup.id='letter-field-help-popup';popup.className='field-help-popup';popup.setAttribute('role','tooltip');popup.hidden=true;document.body.append(popup);
 const attached=new WeakSet(), usedAnchors=new WeakSet();let active=null;
 function place(){if(!active||!active.isConnected||!active.getClientRects().length){hide();return;}const r=active.getBoundingClientRect();const w=popup.offsetWidth,h=popup.offsetHeight;const x=Math.max(8,Math.min(r.left+r.width/2-w/2,window.innerWidth-w-8));const y=r.top>h+12?r.top-h-8:Math.min(r.bottom+8,Math.max(8,window.innerHeight-h-8));popup.style.left=x+'px';popup.style.top=y+'px';}
 function hide(){if(active){active.removeAttribute('aria-describedby');active=null;}popup.hidden=true;}
 function show(icon,help){if(active&&active!==icon)active.removeAttribute('aria-describedby');active=icon;popup.textContent=help;popup.hidden=false;icon.setAttribute('aria-describedby',popup.id);place();}
 function add(anchor,label,help,inside){
  const icon=document.createElement('span');icon.className='field-help-icon';icon.tabIndex=0;icon.setAttribute('role','button');icon.setAttribute('aria-label','Nápověda: '+label+'. '+help);
  if(inside)anchor.append(icon);else anchor.insertAdjacentElement('afterend',icon);
  icon.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')show(icon,help)});
  icon.addEventListener('pointerleave',()=>{if(active===icon&&document.activeElement!==icon)hide()});
  icon.addEventListener('focus',()=>show(icon,help));icon.addEventListener('blur',()=>{if(active===icon)hide()});
  icon.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();show(icon,help)});
  icon.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();show(icon,help)}else if(e.key==='Escape'){e.preventDefault();hide()}});
  usedAnchors.add(anchor);
 }
 function previousLabel(field,form){
  const exact=Array.from(field.labels||[]).find(l=>!l.classList.contains('visually-hidden'));
  if(exact&&!exact.matches('.company-card,.company-card-label'))return exact;
  // In correspondence, the decorative icon precedes the field inside its wrapper.
  // Resolve the label outside that wrapper rather than treating the icon as a boundary.
  if(correspondence){
   const wrapper=field.closest('.input-wrapper');
   let preceding=wrapper?.previousElementSibling;
   while(preceding?.matches('.field-help-icon'))preceding=preceding.previousElementSibling;
   if(preceding?.tagName==='LABEL'&&!preceding.matches('.company-card,.company-card-label,.visually-hidden'))return preceding;
  }
  let node=field;
  for(let depth=0;depth<4&&node&&node!==form;depth++,node=node.parentElement){
   let prev=node.previousElementSibling;
   while(prev&&(prev.matches('.field-help-icon')||(correspondence&&prev.matches('.input-icon'))))prev=prev.previousElementSibling;
   if(prev&&prev.tagName==='LABEL'&&!prev.matches('.company-card,.company-card-label,.visually-hidden'))return prev;
   if(prev&&!prev.matches('.form-text,.input-group-text'))break;
  }
  return null;
 }
 function company(form){
  for(const group of form.querySelectorAll('.company-select-wrapper')){
   if(attached.has(group))continue;
   const anchor=group.previousElementSibling;
   if(anchor&&/společnost/i.test(anchor.textContent)&&!usedAnchors.has(anchor)){add(anchor,'Společnost',hints.spolecnost,anchor.tagName!=='LABEL');attached.add(group);}
   else{add(group,'Společnost',hints.spolecnost,false);attached.add(group);}
  }
 }
 function scan(form){
  company(form);
  for(const field of form.querySelectorAll('input,select,textarea')){
   if(attached.has(field)||field.closest('.preview-box,.dn-letter-frame,.ck-toolbar,.fallback-editor-toolbar')||['hidden','submit','button','reset','image'].includes(field.type)||field.name==='spolecnost')continue;
   if(field.id==='text_dopisu'){
    const heading=document.getElementById('bodyHeading');
    if(heading&&!usedAnchors.has(heading)){add(heading,'Text dopisu',hints.text_dopisu_editor,true);attached.add(field);continue;}
   }
   let label=previousLabel(field,form);
   if(label&&usedAnchors.has(label))label=null;
   const caption=(label?.textContent||field.getAttribute('aria-label')||field.getAttribute('placeholder')||field.name||field.id||'Údaj').trim().replace(/\s+/g,' ');
   const help=fieldHint(field,caption);
   const anchor=label||(correspondence&&field.closest('.input-wrapper'))||field;
   add(anchor,caption,help,Boolean(correspondence&&label));attached.add(field);
  }
 }
 for(const form of forms){
  scan(form);
  let queued=false;
  new MutationObserver(records=>{
   if(queued||!records.some(r=>Array.from(r.addedNodes).some(n=>n.nodeType===1&&(n.matches('input,select,textarea,.company-select-wrapper')||n.querySelector('input,select,textarea,.company-select-wrapper')))))return;
   queued=true;queueMicrotask(()=>{queued=false;scan(form)});
  }).observe(form,{childList:true,subtree:true});
 }
 document.addEventListener('pointerdown',e=>{if(!e.target.closest?.('.field-help-icon'))hide()},true);
 document.addEventListener('keydown',e=>{if(e.key==='Escape')hide()});
 window.addEventListener('resize',()=>{if(active)place()});
 window.addEventListener('scroll',()=>{if(active)place()},true);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
