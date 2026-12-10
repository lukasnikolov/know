/* DINHE – shared Czech addressing and name declension. Input names remain unchanged. */
(function(root){
'use strict';
const clean=v=>String(v??'').trim();
const lower=v=>v.toLocaleLowerCase('cs-CZ');
const first={
 male:{
  'jan':['Jana','Janovi'],'petr':['Petra','Petrovi'],'pavel':['Pavla','Pavlovi'],'karel':['Karla','Karlovi'],'havel':['Havla','Havlovi'],'jiří':['Jiřího','Jiřímu'],'zdeněk':['Zdeňka','Zdeňkovi'],'luděk':['Luďka','Luďkovi'],'františek':['Františka','Františkovi'],'marek':['Marka','Markovi'],'michal':['Michala','Michalovi'],'martin':['Martina','Martinovi'],'tomáš':['Tomáše','Tomášovi'],'ondřej':['Ondřeje','Ondřejovi'],'lukáš':['Lukáše','Lukášovi'],'jakub':['Jakuba','Jakubovi'],'václav':['Václava','Václavovi'],'josef':['Josefa','Josefovi'],'jindřich':['Jindřicha','Jindřichovi'],'rené':['Reného','Renému'],'ivo':['Iva','Ivovi'],'otto':['Otta','Ottovi'],'hugo':['Huga','Hugovi'],'mikuláš':['Mikuláše','Mikulášovi'],'leoš':['Leoše','Leošovi'],'aleksandr':['Aleksandra','Aleksandrovi'],'alexandr':['Alexandra','Alexandrovi']},
 female:{
  'jana':['Jany','Janě'],'anna':['Anny','Anně'],'marie':['Marie','Marii'],'eva':['Evy','Evě'],'petra':['Petry','Petře'],'lenka':['Lenky','Lence'],'monika':['Moniky','Monice'],'veronika':['Veroniky','Veronice'],'lucie':['Lucie','Lucii'],'tereza':['Terezy','Tereze'],'kateřina':['Kateřiny','Kateřině'],'michaela':['Michaely','Michaele'],'simona':['Simony','Simoně'],'helena':['Heleny','Heleně'],'alena':['Aleny','Aleně'],'hana':['Hany','Haně'],'ivana':['Ivany','Ivaně'],'jiřina':['Jiřiny','Jiřině'],'jiřka':['Jiřky','Jiřce'],'zuzana':['Zuzany','Zuzaně'],'pavla':['Pavly','Pavle'],'martina':['Martiny','Martině'],'barbora':['Barbory','Barboře'],'klára':['Kláry','Kláře'],'šárka':['Šárky','Šárce'],'markéta':['Markéty','Markétě'],'dagmar':['Dagmar','Dagmar'],'ingrid':['Ingrid','Ingrid'],'nikola':['Nikoly','Nikole'],'natálie':['Natálie','Natálii'],'adéla':['Adély','Adéle'],'milada':['Milady','Miladě'],'věra':['Věry','Věře'],'božena':['Boženy','Boženě'],'dana':['Dany','Daně']}
};
const vocExceptions={'král':'Králi','švec':'Ševče','havel':'Havle','pavel':'Pavle','jaroš':'Jaroši','přikryl':'Přikryle','mráz':'Mrázi','kříž':'Kříži','němec':'Němče','souček':'Součku','zdeněk':'Zdeňku','konečný':'Konečný','danyi':'Danyi'};
const familyExceptions={'švec':['Ševce','Ševcovi'],'němec':['Němce','Němcovi'],'havel':['Havla','Havlovi'],'pavel':['Pavla','Pavlovi'],'král':['Krále','Královi'],'mráz':['Mráze','Mrázovi']};
function casing(raw,result){return raw===raw.toUpperCase()?result.toUpperCase():raw===raw.toLowerCase()?result.toLowerCase():result;}
function feminineA(p,c){if(c===2)return p.slice(0,-1)+(/[cgkhjrčšž]a$/i.test(p)?'y':/[ií]a$/i.test(p)?'e':'y');if(/ka$/i.test(p))return p.slice(0,-2)+'ce';if(/ha$/i.test(p))return p.slice(0,-2)+'ze';if(/cha$/i.test(p))return p.slice(0,-3)+'še';if(/ra$/i.test(p))return p.slice(0,-2)+'ře';if(/[cdnt]a$/i.test(p))return p.slice(0,-1)+'ě';if(/[jszčšžl]a$/i.test(p))return p.slice(0,-1)+'e';return p.slice(0,-1)+'ě';}
function automatic(raw,gender,role,c){
 const p=clean(raw);if(!p||!['male','female'].includes(gender))return p;
 if(/[\s-]/.test(p))return p; // compound/foreign names require human review
 const k=lower(p),idx=c===2?0:1;
 if(c===5){
  if(gender==='female')return p;
  if(Object.hasOwn(vocExceptions,k))return casing(p,vocExceptions[k]);
  if(/[ýí]$/i.test(p))return p;
  if(/a$/i.test(p))return p.slice(0,-1)+'o';
  if(/ek$/i.test(p))return p.slice(0,-2)+'ku';
  if(/ec$/i.test(p))return p.slice(0,-2)+'če';
  if(/el$/i.test(p))return p.slice(0,-2)+'le';
  if(/(ch|k|g|q)$/i.test(p))return p+'u';
  if(/(sch|[cčjřšžszx])$/i.test(p))return p+'i';
  if(/[bdďfhlmnňprtťvw]$/i.test(p))return p+'e';
  return p;
 }
 if(role==='first'&&Object.hasOwn(first[gender],k))return casing(p,first[gender][k][idx]);
 if(gender==='female'){
  if(role==='last'){
   if(/á$/i.test(p))return p.slice(0,-1)+'é';
   if(/[áéí]$/i.test(p)||!/[ae]$/i.test(p))return p;
   // Nepřechýlená / cizí příjmení bez jednoznačného tvaru se nemění.
   return p;
  }
  if(/ie$/i.test(p))return c===2?p:p.slice(0,-1)+'i';
  if(/a$/i.test(p))return feminineA(p,c);
  if(/e$/i.test(p))return c===2?p:p.slice(0,-1)+'i';
  return p;
 }
 if(role==='last'&&Object.hasOwn(familyExceptions,k))return casing(p,familyExceptions[k][idx]);
 if(/ý$/i.test(p))return p.slice(0,-1)+(c===2?'ého':'ému');
 if(/í$/i.test(p))return p+(c===2?'ho':'mu');
 if(/é$/i.test(p))return p+(c===2?'ho':'mu');
 if(/a$/i.test(p))return p.slice(0,-1)+(c===2?(/[kgch]a$/i.test(p)?'y':'y'):'ovi');
 if(/o$/i.test(p))return p.slice(0,-1)+(c===2?'a':'ovi');
 if(/ek$/i.test(p))return p.slice(0,-2)+(c===2?'ka':'kovi');
 if(/ec$/i.test(p))return p.slice(0,-2)+(c===2?'ce':'covi');
 if(/[bcčdďfghjklmnňpqrřsštťvwxzž]$/i.test(p))return p+(c===2?(/[cčjřšžďťňszx]$/i.test(p)?'e':'a'):'ovi');
 return p;
}
const doc=typeof document==='undefined'?null:document;
const key=(role,c)=>'dn-grammar-'+role+'-'+c;
function formValue(raw,gender,role,c,empty){
 const p=clean(raw);if(!p)return empty??'';
 const manual=doc?.getElementById(key(role,c));
 if(manual&&clean(manual.value))return clean(manual.value);
 return automatic(p,gender,role,c);
}
function notary(title,role){
 const t=clean(title),r=clean(role),female=/\b(?:notářka|komisařka)(?!\p{L})/iu.test(r),male=/\b(?:notář|komisař)(?!\p{L})/iu.test(r);
 if(female===male)return '';
 if(/^(?:JUDr|PhDr)\./i.test(t))return female?'Vážená paní doktorko':'Vážený pane doktore';
 if(/^Mgr\./i.test(t))return female?'Vážená paní magistro':'Vážený pane magistře';
 return '';
}
root.DinheGrammar={automatic,formValue,notary,normalizeGreeting:v=>clean(v).replace(/[\s,]+$/,'')};
if(!doc)return;
const cases=(doc.currentScript?.dataset.cases||'').split(',').map(Number).filter(x=>[2,3,5,6].includes(x));
const sync=doc.currentScript?.dataset.sync==='1';
function init(){
 const form=doc.querySelector('form');if(!form)return;
 const find=n=>form.querySelector('input:not([type=hidden])[name="'+n+'"],select[name="'+n+'"]');
 const recipient=find('prijmeni'),firstField=find('jmeno_zemreleho'),lastField=find('prijmeni_zemreleho');
 const genderZ=find('pohlavi_zemreleho')||find('pohlavi_zakaznika'),genderA=find('pohlavi_adresata')||find('pohlavi');
 const roleZ=find('pohlavi_zakaznika');
 if(sync&&genderZ&&roleZ&&genderZ!==roleZ){
   const align=()=>{roleZ.value=genderZ.value;};
   align();roleZ.setAttribute('aria-disabled','true');roleZ.tabIndex=-1;roleZ.style.pointerEvents='none';roleZ.style.backgroundColor='#f8fafc';roleZ.title='Automaticky převzato z pohlaví zůstavitele';const explanation=doc.createElement('small');explanation.className='text-muted d-block';explanation.textContent='Automaticky podle pohlaví zůstavitele.';roleZ.insertAdjacentElement('afterend',explanation);
   genderZ.addEventListener('input',align);genderZ.addEventListener('change',align);
   form.addEventListener('input',align,true);form.addEventListener('change',align,true);form.addEventListener('submit',align,true);
 }
 const nativeCustom=find('jmeno_zemreleho_tvar')&&find('prijmeni_zemreleho_tvar');
 function add(field,role,c,g){
  if(!field||doc.getElementById(key(role,c)))return;
  const wrap=doc.createElement('div');wrap.className='mt-2';
  const label=doc.createElement('label');label.className='form-label small';label.htmlFor=key(role,c);
  label.textContent=(role==='first'?'Jméno zůstavitele':role==='last'&&c===5?'Příjmení adresáta':'Příjmení zůstavitele')+' – '+c+'. pád (volitelná oprava)';
  const inp=doc.createElement('input');inp.type='text';inp.id=key(role,c);inp.className='form-control form-control-sm';inp.autocomplete='off';
  const refresh=()=>{inp.placeholder=automatic(field.value,g?.value,role,c)||'Automaticky';};
  let previous=field.value+'|'+(g?.value||'');
  function resetIfChanged(){const next=field.value+'|'+(g?.value||'');if(next!==previous){inp.value='';previous=next;}refresh();}
  field.addEventListener('input',resetIfChanged);g?.addEventListener('input',resetIfChanged);g?.addEventListener('change',resetIfChanged);
  inp.addEventListener('input',()=>{field.dispatchEvent(new Event('input',{bubbles:true}));});
  const note=doc.createElement('small');note.className='text-muted d-block';note.textContent='Automatický tvar zkontrolujte, zejména u neobvyklých a cizích jmen.';wrap.append(label,inp,note);field.insertAdjacentElement('afterend',wrap);refresh();
 }
 if(cases.includes(5))add(recipient,'last',5,genderA);
 if(!nativeCustom)for(const c of cases.filter(x=>x!==5)){add(firstField,'first',c,genderZ);add(lastField,'last',c,genderZ);}
 const sel=form.querySelector('select[name="osloveni_notare_formalne"]');
 if(sel){
   for(const text of ['Vážený pane notáři','Vážená paní notářko','Vážení'])if(!Array.from(sel.options).some(o=>o.value===text)){const op=new Option(text,text);const custom=Array.from(sel.options).find(o=>o.value==='__custom');sel.add(op,custom||null);}
   const custom=doc.getElementById('osloveniCustom');if(custom)custom.addEventListener('change',()=>{custom.value=root.DinheGrammar.normalizeGreeting(custom.value);custom.dispatchEvent(new Event('input',{bubbles:true}));});
 }
}
if(doc.readyState==='loading')doc.addEventListener('DOMContentLoaded',init,{once:true});else init();
})(typeof window==='undefined'?globalThis:window);
