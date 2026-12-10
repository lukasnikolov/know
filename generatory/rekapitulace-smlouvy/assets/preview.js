/* Stejné ovládání měřítka jako u DINHE. Obsah a export šablony se nemění. */
(()=>{'use strict';
const start=()=>{
 const panel=document.querySelector('.preview-body'),frame=document.getElementById('previewFrame');
 if(!panel||!frame||panel.querySelector('.rekap-preview-stage'))return;
 const W=794;let H=1123,zoom='75',innerObserver=null,revision=0,raf=0;
 const tools=document.createElement('div');tools.className='rekap-preview-tools';
 tools.innerHTML='<span>Měřítko náhledu:</span><button type="button" data-zoom="50" aria-pressed="false">50 %</button><button type="button" data-zoom="75" aria-pressed="true">75 %</button><button type="button" data-zoom="100" aria-pressed="false">100 %</button><button type="button" data-zoom="fit" aria-pressed="false">Celá stránka</button><span class="rekap-actual-scale" aria-live="polite"></span>';
 const stage=document.createElement('div');stage.className='rekap-preview-stage';
 panel.before(tools);panel.append(stage);stage.append(frame);frame.setAttribute('scrolling','no');
 const scaleLabel=tools.querySelector('.rekap-actual-scale');
 function fit(){
  const avail=Math.max(1,panel.clientWidth-20);
  if(!panel.clientWidth)return;
  const maxWidth=avail/W;
  const target=zoom==='fit'?Math.min(maxWidth,Math.max(260,window.innerHeight-120)/H,1):Number(zoom)/100;
  const scale=Math.min(target,maxWidth);
  stage.style.width=(W*scale)+'px';stage.style.height=(H*scale)+'px';
  frame.style.width=W+'px';frame.style.height=H+'px';frame.style.transform='scale('+scale+')';
  scaleLabel.textContent='('+Math.round(scale*100)+' % skutečně)';
 }
 function schedule(){if(!raf)raf=requestAnimationFrame(()=>{raf=0;fit();});}
 function prepare(){
  const ver=++revision;innerObserver?.disconnect();innerObserver=null;
  try{
   const doc=frame.contentDocument;if(!doc?.body)return;
   const page=doc.querySelector('#a4-sheet')||doc.querySelector('.page');if(!page)return;
   const firm=page.id==='a4-sheet';
   // Odstraňujeme jen okolní rám náhledu; styl samotného listu zůstává původní.
   doc.documentElement.style.overflow='hidden';doc.body.style.overflow='hidden';doc.body.style.margin='0';doc.body.style.padding='0';
   if(firm){
    const viewport=doc.querySelector('.viewport'),holder=doc.getElementById('fit-holder');
    if(viewport){viewport.style.width=W+'px';viewport.style.height='1123px';viewport.style.padding='0';}
    if(holder){holder.style.width=W+'px';holder.style.height='1123px';}
    page.style.transform='none';
   }
   function measure(){if(ver!==revision)return;H=Math.max(1123,page.offsetHeight||1123);fit();}
   frame.style.width=W+'px';frame.style.height='1123px';measure();
   if(typeof ResizeObserver==='function'){innerObserver=new ResizeObserver(measure);innerObserver.observe(page);}
   doc.fonts?.ready.then(()=>{if(ver===revision)measure();});
   for(const img of doc.images){if(!img.complete)img.addEventListener('load',measure,{once:true});}
  }catch(e){H=1123;fit();}
 }
 tools.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>{zoom=b.dataset.zoom;tools.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));fit();}));
 frame.addEventListener('load',prepare);
 window.addEventListener('resize',schedule);if(typeof ResizeObserver==='function')new ResizeObserver(schedule).observe(panel);
 prepare();fit();
};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();