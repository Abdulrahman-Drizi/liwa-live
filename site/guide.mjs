
import {festival} from './festival.mjs';
import {icon} from './icons.mjs';
document.querySelector('nav').innerHTML=['Map','Events','Discover','Sell'].map(label=>{
  const key=label.toLowerCase();
  return '<a href="#'+key+'">'+icon(key)+'<span>'+label+'</span></a>';
}).join('');
document.getElementById('references').innerHTML=icon('reference')+'<span>References</span>';
const api=location.hostname==='localhost'||location.hostname==='127.0.0.1'?location.origin:'https://liwa-live-community-api.onrender.com';
const $=id=>document.getElementById(id),esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const base=[
 ['Palm & Thread','Weaving','Palm weaving demonstration','16:00','Follow the palm strips from the loom to the finished basket. Look for the braided rim and the two side handles.','Channel basket',95],
 ['Liwa Date Table','Dates','Meet the date grower','16:30','Taste two date varieties side by side and ask our grower how to tell them apart.','Tasting box',45],
 ['The Coffee Majlis','Coffee','Coffee roasting demonstration','17:00','Follow the roasted beans from the pan to the dallah.','Majlis coffee blend',55],
 ['Tarab stage','Performance','Evening performance','18:30','An open stage for the village evening programme.','',0],
 ['Shams wheel','Landmark','','','Look across the craft souk from the festival wheel.','',0]
].map(([name,craft,event,time,intro,product,price])=>({name,craft,event,time,intro,product,price}));
const notes=JSON.parse(localStorage.getItem('liwa-guide-v1')||'{}'),auth=JSON.parse(localStorage.getItem('liwa-host-v2')||'null');
let host=auth,room=new URLSearchParams(location.search).get('room')||host?.room||'',profile={},status='Upcoming',sel=0,viewer=null,filter='All',savedOnly=false,mode='',preview=null,asset={},liveStamp='';
const btn=(s,id,primary=false)=>'<button id="'+id+'" class="'+(primary?'primary':'')+'">'+s+'</button>',act=(id,fn)=>{if($(id))$(id).onclick=async()=>{try{await fn()}catch(e){notify(e.message)}}};
let timer;function notify(s){$('notice').textContent=s;clearTimeout(timer);timer=setTimeout(()=>$('notice').textContent='',5500)}
function seller(i){return {...base[i],...(i===0?profile:{}),time:(i===0?profile.time:null)||notes[i]?.time||base[i].time}}
function flag(i,k){notes[i]||={};notes[i][k]=!notes[i][k];localStorage.setItem('liwa-guide-v1',JSON.stringify(notes))}
function state(i){return i===0?status:i===4?'Landmark':i===1?'Shop':'Upcoming'}
function path(){return location.hash.slice(1)||'map'}
function share(){const u=new URL(location.href);u.search='';if(room)u.searchParams.set('room',room);u.hash='map';return u.href}
async function request(endpoint,body,method){
 const r=await fetch(api+endpoint,{method:method||(body?'POST':'GET'),headers:{...(body?{'Content-Type':'application/json'}:{}),...(host?.room===room&&host?.key?{Authorization:'Bearer '+host.key}:{})},body:body?JSON.stringify(body):undefined});
 const data=await r.json();if(!r.ok)throw Error(data.error||'Request failed. Try again.');return data
}
async function sync(){if(!room)return;const data=await request('/rooms/'+room);const stamp=JSON.stringify(data);if(stamp===liveStamp)return;const initial=!liveStamp;liveStamp=stamp;profile=data.profile;status=data.status;if(document.querySelector('.world'))refreshMap();else if(path()!=='sell'||initial&&!document.querySelector('.editor :focus'))render()}
async function createRoom(){host=await request('/rooms',{});room=host.room;localStorage.setItem('liwa-host-v2',JSON.stringify(host));history.replaceState(null,'','?room='+room+'#sell');await sync();render()}
function page(label,title,content){
  const heading=title?'<small>'+label+'</small><h1>'+title+'</h1>':'';
  $('main').innerHTML='<section class="page">'+heading+content+'</section>';
}
function scene(){return '<div class="scene" id="scene"><canvas aria-label="Interactive three-dimensional model" id="canvas"></canvas></div>'}
function dispose(){window.speechSynthesis?.cancel();viewer?.destroy();viewer=null}
function glbView(data){const target=$('scene');target.replaceChildren();const el=document.createElement('model-viewer');el.setAttribute('camera-controls','');el.setAttribute('alt','Seller supplied model');el.setAttribute('src','data:model/gltf-binary;base64,'+data);target.append(el);if(!document.querySelector('#model-loader')){const s=document.createElement('script');s.type='module';s.id='model-loader';s.src='https://cdn.jsdelivr.net/npm/@google/model-viewer@4.0.0/dist/model-viewer.min.js';document.head.append(s)}}
const artwork=['loom','souk','coffee','stage','wheel'];
const symbols=['loom','dates','coffee','music','wheel'];
const imageOf=i=>esc((i===0&&seller(i).photo)||'assets/'+artwork[i]+'.jpg');
const uiButton=(id,name,label)=>'<button id="'+id+'" aria-label="'+label+'" title="'+label+'">'+icon(name)+'</button>';
let refreshMap,welcomed=false;
const welcome=$('welcome');
welcome.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));
function map(){
  $('main').innerHTML=`
  <section class="world">
    <button id="help" aria-label="How Liwa Live works" title="How Liwa Live works">?</button>
    <canvas id="canvas" tabindex="0" aria-label="Interactive Liwa festival model"></canvas>
    <div class="loading"><div class="sunrise"></div><strong>Liwa International Festival</strong><span>Opening the village…</span></div>
    <div class="pins">${base.map((_,i)=>`
      <button class="pin" data-i="${i}">${icon(symbols[i])}<span></span><small></small></button>`).join('')}
      <span class="pin dune">Tal Moreeb</span>
    </div>
    <div class="mode" aria-label="Map mode">
      <button id="overview" aria-pressed="true">${icon('map')}Overview</button>
      <button id="walk" aria-pressed="false">${icon('walk')}Walk</button>
    </div>
    <button id="skip">Skip tour ${icon('arrow')}</button>
    <div class="controls">
      <div class="zoom"><button id="plus" aria-label="Zoom in">+</button><button id="minus" aria-label="Zoom out">−</button></div>
      ${uiButton('reset','reset','Reset view')}${uiButton('list','list','List of venues')}
      <button id="motion" aria-label="Pause animation" aria-pressed="false">${icon('pause')}${icon('play')}</button>
    </div>
    <div class="walk-ui"><div id="stick" role="group" aria-label="Drag to walk"><span></span></div>
    <p><span>WASD or joystick to move</span><b>Joystick to move</b> · Drag to look · Tap a booth</p></div>
    <aside class="sheet" id="place" aria-label="Selected venue" hidden>
      <div class="sheet-text"><small></small><h2></h2><p></p><div class="story"></div></div>
      <button class="primary" id="enter"></button>
      <button class="dismiss" aria-label="Close place card">${icon('close')}</button>
    </aside>
    <div class="caption">Liwa International Festival · Illustrative map</div>
  </section>`;
  const world=document.querySelector('.world'),panel=world.querySelector('.sheet');
  const pins=[...world.querySelectorAll('.pin')];
  $('help').onclick=()=>welcome.showModal();
  if(!welcomed&&!new URLSearchParams(location.search).has('room')){
    welcomed=true;
    welcome.showModal();
  }
  refreshMap=()=>{
    const choice=seller(sel);
    pins.slice(0,5).forEach((pin,i)=>{
      pin.setAttribute('aria-expanded',String(sel===i&&!panel.hidden));
      pin.setAttribute('aria-controls','place');
      pin.classList.toggle('live',state(i)==='Live now');
      pin.querySelector('span').textContent=seller(i).name;
      pin.querySelector('small').textContent=i===4?'Ferris wheel':state(i)+' · '+seller(i).craft;
    });
    panel.setAttribute('aria-label',choice.name);
    panel.querySelector('small').textContent=(sel<3?'Tent ':'Venue ')+String(sel+1).padStart(2,'0')+'  /  '+state(sel);
    panel.querySelector('h2').textContent=choice.name;
    panel.querySelector('p').textContent=(choice.event||choice.craft)+(choice.time?' · '+choice.time+' UAE':'');
    panel.querySelector('.story').textContent=choice.intro;
    $('enter').innerHTML=(sel<3?'Explore booth':'Explore venue')+icon('arrow');
    
  };
  function closePlace(){
    panel.hidden=true;
    refreshMap();
    viewer?.focusPlace(null);
  }
  function choose(i){
    if(!panel.hidden&&i===sel)return closePlace();
    sel=i;
    panel.hidden=false;
    refreshMap();
    viewer.focusPlace(i);
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
      panel.animate([{opacity:0,translate:'0 -5px'},{opacity:1,translate:'0 0'}],{duration:180});
  }
  pins.slice(0,5).forEach((pin,i)=>pin.onclick=()=>choose(i));
  world.querySelector('.dismiss').onclick=()=>{closePlace();pins[sel].focus({preventScroll:true})};
  world.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&!panel.hidden){e.stopPropagation();closePlace();pins[sel].focus({preventScroll:true})}
    if(e.key==='Tab'&&!e.shiftKey&&!panel.hidden&&e.target===pins[sel]){e.preventDefault();$('enter').focus()}
  });
  world.addEventListener('pointerdown',()=>world.classList.add('interacted'),{once:true});
  refreshMap();
  viewer=festival($('canvas'),'atlas',pins,()=>notify('3D unavailable. Choose a venue from the list.'),
    i=>i==null?closePlace():choose(i));
  for(const id of ['walk','overview'])$(id).addEventListener('click',closePlace);
  act('plus',()=>viewer.zoom(1.25));
  act('minus',()=>viewer.zoom(.8));
  act('reset',()=>{closePlace();viewer.reset()});
  act('list',()=>{filter='All';savedOnly=false;location.hash='discover'});
  act('enter',()=>location.hash='tent-'+(sel+1));
}
async function booth(i){
  sel=i;
  const s=seller(i),product=mode==='product',still=mode==='still',venue=i>2;
  const showProduct=i===0&&!s.glb;
  page('','',`
  <a class="back" href="#map">← Festival map</a>
  <div class="booth">
    <div class="viewer-panel">
      ${scene()}
      <div class="view-tabs">
        ${i===0?`<button id="inside" aria-pressed="${!product&&!still}">Booth</button>
        <button id="product" aria-pressed="${product}">${s.productGlb?'Inspect product':'Inspect basket'}</button>
        <button id="still" aria-pressed="${still}">${s.photo?'Photo':'Still view'}</button>`:''}
        ${!still?btn('Rotate','turn'):''}
      </div>
    </div>
    <div class="story">
      <small>${venue?'Venue':'Tent'} 0${i+1} · ${esc(s.craft)} · Sample</small>
      <h1>${esc(s.name)}</h1>
      <p>${esc(s.intro)}</p>
      <button id="speak" class="link">${icon('sound')}Hear introduction</button>
      ${s.event?`<div class="showtime">${icon('clock')}<span>${esc(s.event)}<br><strong>${esc(s.time)} UAE · ${esc(i===0?status:'Upcoming')}</strong></span></div>`:''}
      ${s.product?`<h2>${esc(s.product)}</h2><p>${esc(s.description||(i===0?'Woven sides, braided rim and two loop handles.':''))}</p><strong>AED ${esc(s.price)} · Sample price</strong>`:''}
      <div class="actions">
        ${venue?'':btn('Enquire','enquire',true)}
        <button id="save"></button><button id="visit"></button>
      </div>
      <div id="enquiry"></div>
      ${i===0?btn('Why explore in 3D?','why'):''}
    </div>
  </div>`);
  const target=$('scene');
  if(product&&s.productGlb)glbView(s.productGlb);
  else if(still&&s.photo)target.innerHTML='<img alt="Seller product photo" src="'+esc(s.photo)+'">';
  else if(!product&&!still&&s.glb)glbView(s.glb);
  else{
    const kind=product||still?'product':artwork[i];
    target.style.setProperty('--poster','url(assets/'+kind+'.jpg)');
    const pins=[];
    if(showProduct&&!product&&!still){
      const pin=document.createElement('button');
      pin.className='itempin';
      pin.textContent=s.productGlb?'Inspect product ↗':'Inspect basket ↗';
      pin.onclick=()=>{mode='product';render()};
      pins.push(pin);target.append(pin);
    }
    if(still&&s.productGlb)target.innerHTML='<p class="hint">No product photo supplied. Choose Inspect product to view the generated shape.</p>';
    else if(still)target.innerHTML='<img src="assets/product.jpg" alt="Still render of the woven basket">';
    else viewer=festival($('canvas'),kind,pins);
  }
  act('turn',()=>{
    const el=target.querySelector('model-viewer');
    if(el)el.cameraOrbit=(el.getCameraOrbit().theta+.6)+'rad auto auto';
    else viewer?.turn();
  });
  act('speak',()=>{
    if(!window.speechSynthesis)throw Error('Audio is unavailable on this device.');
    speechSynthesis.cancel();
    const speech=new SpeechSynthesisUtterance(s.intro);
    speech.lang='en-US';speechSynthesis.speak(speech);
  });
  for(const name of ['product','still','inside'])act(name,()=>{mode=name;render()});
  function flags(){
    $('save').textContent=notes[i]?.saved?'Saved ✓':venue?'Save venue':'Save seller';
    $('visit').textContent=notes[i]?.visited?'Visited ✓':'Mark visited';
    $('save').setAttribute('aria-pressed',String(!!notes[i]?.saved));
    $('visit').setAttribute('aria-pressed',String(!!notes[i]?.visited));
  }
  flags();
  for(const [id,k] of [['save','saved'],['visit','visited']])act(id,()=>{flag(i,k);flags()});
  act('why',()=>$('evidence').showModal());
  act('enquire',()=>{
    $('enquiry').innerHTML='<h3>Contact after Liwa</h3><p>'+esc(s.product)+' · '+esc(s.name)+'</p>'+(s.contact?'<a id="outgoing" href="'+esc(s.contact)+'" target="_blank" rel="noreferrer">Open seller’s enquiry link ↗</a>':'<p>This demo records your interest on this device.</p>'+btn('Confirm demo enquiry','confirm'));
    if($('outgoing'))$('outgoing').onclick=()=>{if(!notes[i]?.contactOpened)flag(i,'contactOpened')};
    act('confirm',()=>{if(!notes[i]?.enquired)flag(i,'enquired');$('enquiry').textContent='Demo enquiry recorded.'});
    $('enquiry').scrollIntoView({block:'nearest'});
  });
}
function events(){
  const groups=['Live now','Upcoming','Finished'];
  const shows=base.map((_,i)=>({...seller(i),i,status:i===0?status:'Upcoming'})).filter(s=>s.event).sort((a,b)=>a.time.localeCompare(b.time));
  page('Sample programme · UAE time','Events',groups.map(group=>{
    const items=shows.filter(s=>s.status===group);
    if(!items.length)return '';
    return `<section class="programme"><h2>${group}</h2>${items.map(s=>`
      <a href="#tent-${s.i+1}" class="event-row">
        <time>${esc(s.time)}</time>
        <img src="${imageOf(s.i)}" alt="">
        <div><strong>${esc(s.event)}</strong><span>${esc(s.name)} · ${s.i===3?'Stage':'Tent 0'+(s.i+1)}</span></div>
        ${icon('arrow')}
      </a>`).join('')}</section>`;
  }).join('')+(host?.room===room&&room?'<a class="btn" href="#sell">Manage demonstration</a>':''));
}
function discover(){
  const options=['All',...base.map(b=>b.craft)];
  page('Sample sellers & places','Discover',`
    <div class="filters">
      <label><select id="filter" aria-label="Craft">${options.map(k=>'<option value="'+k+'" '+(k===filter?'selected':'')+'>'+(k==='All'?'All crafts':k)+'</option>').join('')}</select></label>
      <button id="saved" aria-pressed="${savedOnly}">${icon('save')}${savedOnly?'Show all':'Saved sellers'}</button>
    </div>
    <div class="market-grid">${base.map((_,i)=>{
      const s=seller(i);
      if((filter!=='All'&&filter!==s.craft)||(savedOnly&&!notes[i]?.saved))return '';
      return `<article class="market-card">
        <a href="#tent-${i+1}" aria-label="Explore ${esc(s.name)}" class="art"><img src="${imageOf(i)}" alt=""></a>
        <button class="bookmark" data-i="${i}" aria-pressed="${!!notes[i]?.saved}" aria-label="Save ${esc(s.name)}">${icon('save')}</button>
        <div class="card-body"><small>${esc(s.craft)} · ${i<3?'Tent 0'+(i+1):'Venue'}</small>
        <h2>${esc(s.name)}</h2><p>${esc(s.product||s.event||s.intro)}${s.product?' · AED '+esc(s.price):''}</p>
        <a class="card-link" href="#tent-${i+1}">${i<3?'Explore booth':'Explore venue'} ${icon('arrow')}</a></div>
      </article>`;
    }).join('')}</div>
    <button id="why">Why explore in 3D?</button>`);
  if(!document.querySelector('.market-card'))document.querySelector('.market-grid').textContent='No saved places here yet. Tap a bookmark to save a place.';
  $('filter').onchange=e=>{filter=e.target.value;render()};
  for(const el of document.querySelectorAll('.bookmark'))el.onclick=()=>{
    const i=Number(el.dataset.i);flag(i,'saved');
    if(savedOnly)render();else el.setAttribute('aria-pressed',String(notes[i].saved));
  };
  act('saved',()=>{savedOnly=!savedOnly;filter='All';render()});
  act('why',()=>$('evidence').showModal());
}
function field(k,label,v,type='text'){return '<label>'+label+'<input id="'+k+'" type="'+type+'" value="'+esc(v)+'"></label>'}
function readFile(f){return new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=no;r.readAsDataURL(f)})}
async function sell(){
  const owner=host?.room===room&&!!room,s=seller(0);
  if(!owner){
    page('Seller studio','Sell at Liwa',`
      <section class="card welcome"><img src="assets/loom.jpg" alt="Weaving booth">
        <div><h2>Open your demo booth</h2>
        <p>Start a weaving demonstration and share a visitor link with a second phone.</p>
        ${btn('Create demo workspace','create',true)}
        <p class="hint">This browser keeps your editing access.</p></div>
      </section>`);
    act('create',async()=>{
      const button=$('create');
      button.disabled=true;button.textContent='Opening studio…';
      try{await createRoom()}finally{button.disabled=false;button.textContent='Create demo workspace'}
    });
    return;
  }
  const link=share();
  page('Seller studio · Demo','Your booth',`
    <div class="studio">
      <section class="card host">
        <small>Weaving · Tent 01</small><h2>${esc(s.name)}</h2>
        <div class="share"><a href="${esc(link)}">${esc(link)}</a>
          <button id="copy">${icon('copy')}Copy visitor link</button>
        </div>
        <h3>Palm weaving demonstration</h3>
        <p class="sign"></p>
        <div class="actions">${btn('Start demonstration','start',true)}${btn('Finish','finish')}</div>
        <details><summary>Change start time</summary>
          ${field('delayTime','New start · UAE time',s.time,'time')}
          ${btn('Delay demonstration','delay')}
        </details>
      </section>
      <section class="card editor">
        <h2>Edit profile</h2>
        ${field('name','Seller name',s.name)}
        <label>Introduction<textarea maxlength="400" id="intro" rows="3">${esc(s.intro)}</textarea></label>
        <div class="pair">${field('productName','Product',s.product)}${field('price','Price · AED',s.price,'number')}</div>
        ${field('description','Description',s.description||'Woven palm basket with two handles')}
        ${field('time','Demo start · UAE time',s.time,'time')}
        ${field('contact','Enquiry link · optional',s.contact||'','url')}
        <label>Product photo · optional<input type="file" id="photo" accept="image/jpeg,image/png,image/webp"></label>
        <label>Booth source<select id="source"><option>Prepared weaving booth</option><option>Upload GLB</option><option>Reconstruct from phone photos</option></select></label>
        <div id="sourceDetails"></div>
        ${btn('Preview before publishing','preview',true)}
        <div id="draft"></div>
      </section>
    </div>`);
  function showStatus(){
    document.querySelector('.sign').textContent=status+' · '+seller(0).time+' UAE';
    $('start').hidden=status==='Live now';
    $('finish').hidden=status!=='Live now';
  }
  showStatus();
  act('copy',async()=>{await navigator.clipboard.writeText(link);notify('Visitor link copied')});
  let revision=0;
  function invalidate(){
    revision++;
    preview=null;
    viewer?.destroy();viewer=null;
    $('draft').replaceChildren();
  }
  document.querySelector('.editor').oninput=invalidate;
  for(const [id,st] of [['start','Live now'],['finish','Finished'],['delay','Upcoming']])act(id,async()=>{
    const button=$(id);button.disabled=true;
    try{
      await request('/rooms/'+room+'/event',{status:st,time:$('delayTime').value});
      await sync();
      if(!$('start'))return;
      if(id==='delay'){$('time').value=seller(0).time;invalidate()}
      showStatus();notify('Programme updated');
    }finally{button.disabled=false}
  });
 $('source').value=s.glb?'Upload GLB':'Prepared weaving booth';
 function source(){
   invalidate();
   const n=$('source').selectedIndex;
   const target=$('sourceDetails');
   target.innerHTML=n===1?'<label>Self-contained GLB 2.0 (up to 3 MB)<input type="file" id="model" accept=".glb"></label>':n===2?`
      <h3>Build a 3D product</h3>
      <p>Photograph one item against a plain background. Keep the entire item in frame and the lighting consistent. Add the front and at least one more angle.</p>
      <p class="hint">Hunyuan3D estimates shape only. The booth stays the same. Add a product photo above to show colors and patterns.</p>
      <div id="views">${['Front','Back','Left','Right'].map(side=>'<label>'+side+'<input type="file" accept="image/jpeg,image/png,image/webp"></label>').join('')}</div>
      <label class="consent"><input id="consent" type="checkbox">I own these images and agree to send them to Tencent’s public Hugging Face Space. No people or sensitive details.</label>
      <p class="hint">Shared free GPU · up to 3 attempts per day across the demo. A generation can take several minutes.</p>
      <div class="actions"><button id="submitJob" disabled>Generate shape</button><button id="jobStatus">Check status</button></div>
      <p id="jobMsg" role="status">Checking availability…</p>`:'<p>Original weaving booth template with loom and display table.</p>';
   if(n!==2)return;
   const msg=$('jobMsg'),submit=$('submitJob'),fields=[...$('views').querySelectorAll('input')];
   const path='/rooms/'+room+'/job';
   let epoch=0;
   asset={};
   function display(result,id){
     if(!msg.isConnected||id!==epoch)return;
     submit.disabled=false;
     if(result.status==='READY'){
       asset.reconstructed=result.model;
       msg.textContent='3D shape ready. Select Preview before publishing below.';
     }else if(result.status==='FAILED')msg.textContent=result.message;
     else if(result.status==='EMPTY')msg.textContent='Ready for photos.';
     else{
       submit.disabled=true;
       msg.textContent=({UPLOADING:'Sending photos…',QUEUED:'Waiting for the GPU or generating your model…',DOWNLOADING:'Checking the model…'})[result.status]||'Starting…';
       setTimeout(()=>{if(msg.isConnected&&id===epoch)check(id)},5000);
     }
   }
   async function check(id){
     try{display(await request(path),id)}
     catch(e){if(id===epoch)msg.textContent=e.message+' Use Check status to reconnect.'}
   }
   check(epoch);
   for(const field of fields)field.onchange=()=>{
     epoch++;asset={};submit.disabled=false;
     msg.textContent='Views changed. Generate a new shape before previewing.';
   };
   act('jobStatus',()=>check(++epoch));
   act('submitJob',async()=>{
     const files=fields.map(input=>input.files[0]);
     if(!files[0]||files.filter(Boolean).length<2||!$('consent').checked){
       msg.textContent='Choose a front photo, another angle and confirm consent.';return
     }
     invalidate();
     const id=++epoch;
     submit.disabled=true;asset={};msg.textContent='Preparing photos…';
     try{
       const photos=[];
       for(const file of files){
         if(!file){photos.push(null);continue}
         if(file.size>15000000)throw Error('Choose images under 15 MB each.');
         const img=await createImageBitmap(file);
         const c=document.createElement('canvas'),scale=Math.min(1,960/Math.max(img.width,img.height));
         c.width=Math.round(img.width*scale);c.height=Math.round(img.height*scale);
         const ctx=c.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height);
         ctx.drawImage(img,0,0,c.width,c.height);img.close();
         photos.push(c.toDataURL('image/jpeg',.86));
       }
       if(id!==epoch||!msg.isConnected)return;
       if(!$('consent').checked)throw Error('Confirm consent to send the images.');
       display(await request(path,{photos,consent:true}),id);
     }catch(e){if(id===epoch){submit.disabled=false;msg.textContent=e.message+' Check status before retrying.'}}
   });
 }
 $('source').onchange=source;source();
 act('preview',async()=>{invalidate();const stamp=revision;const data=Object.fromEntries(['name','intro','description','price','time','contact'].map(k=>[k,$(k).value]));data.product=$('productName').value;
 const photo=$('photo').files[0];if(photo?.size>1e6)throw Error('Choose a photo under 1 MB.');data.photo=photo?await readFile(photo):s.photo;
 const n=$('source').selectedIndex;if(n===1){const f=$('model')?.files[0];if(f){if(f.size>3e6)throw Error('Choose a model under 3 MB.');data.glb=(await readFile(f)).split(',')[1]}else data.glb=s.glb;if(!data.glb)throw Error('Select a GLB first.');const h=atob(data.glb.slice(0,28));if(!h.startsWith('glTF')||h.charCodeAt(4)!==2)throw Error('Invalid GLB 2.0 header.');const bytes=Uint8Array.from(atob(data.glb),v=>v.charCodeAt(0)),view=new DataView(bytes.buffer);const meta=JSON.parse(new TextDecoder().decode(bytes.slice(20,20+view.getUint32(12,true))));if(!meta.meshes?.length||[...(meta.images||[]),...(meta.buffers||[])].some(x=>'uri' in x))throw Error('Embed all buffers and images before previewing.')}
 if(n!==2&&s.productGlb)data.productGlb=s.productGlb;
 if(n===2){if(!asset.reconstructed)throw Error('A completed product job is required.');data.productGlb=asset.reconstructed}
 if(stamp!==revision||!$('draft'))return;preview=data;$('draft').innerHTML='<h3>'+esc(data.name)+'</h3><p>'+esc(data.intro)+'</p>'+scene()+'<p>'+esc(data.product)+' · AED '+esc(data.price)+'</p>'+btn('Publish this preview','publish',true);
 if(data.glb||data.productGlb)glbView(data.glb||data.productGlb);else{$('scene').classList.add('loom-scene');viewer?.destroy();viewer=festival($('canvas'),'loom')};$('draft').scrollIntoView({block:'center'});
 act('publish',async()=>{
   const button=$('publish');
   if(!preview||stamp!==revision)return;
   button.disabled=true;
   try{
     await request('/rooms/'+room+'/profile',preview);
     await sync();
     notify('Published to the visitor link');
     if(stamp===revision&&path()==='sell')location.hash='tent-1';
   }finally{button.disabled=false}
 })})
}
function render(){if(path()!=='map'&&welcome.open)welcome.close();dispose();const p=path();document.body.dataset.page=p.startsWith('tent-')?'booth':p;document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('current',a.hash==='#'+(p.startsWith('tent-')?'map':p)));if(p==='events')events();else if(p==='discover'||p==='saved'){if(p==='saved')savedOnly=true;discover()}else if(p==='sell')sell();else if(/^tent-[1-5]$/.test(p))booth(Number(p.slice(-1))-1);else map()}
window.addEventListener('hashchange',()=>{mode='';render();window.scrollTo(0,0)});render();sync().catch(()=>notify('Live updates unavailable. Showing the sample programme.'));setInterval(()=>sync().catch(()=>{}),3500)

$('references').onclick=()=>$('sources').showModal();
