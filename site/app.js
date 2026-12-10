
const booths=[
['Palm & Thread','Watch a palm strip become the rim of a basket. Our weaver will show you the first three folds.','Palm weaving demonstration','16:00','Weaving'],
['Liwa Date Table','Taste two date varieties side by side and ask our grower how to tell them apart.','Meet the date grower','16:30','Dates'],
['The Coffee Majlis','Follow the aroma of freshly roasted beans and see how our host prepares a dallah for guests.','Coffee roasting demonstration','17:00','Coffee']];
const el=id=>document.getElementById(id),pins=[...document.querySelectorAll('.pin')];let selected=0;const notes=JSON.parse(localStorage.getItem('liwa-guide-v1')||'{}');
function show(){const [title,intro,event,start,sign]=booths[selected],n=notes[selected]||{};el('number').textContent='TENT 0'+(selected+1)+' · SAMPLE SELLER';for(const [id,value] of Object.entries({title,intro,eventName:event,sign,when:(n.time||start)+' UAE time'+(n.time?' · Updated by host':''),save:n.saved?'Remove from my visit list':'Save to my visit list',visit:n.visited?'Undo visit confirmation':'I visited this tent'}))el(id).textContent=value;el('time').value=n.time||start;pins.forEach((p,i)=>p.setAttribute('aria-pressed',String(i===selected)))}
function change(key,value){notes[selected]||={};notes[selected][key]=value;localStorage.setItem('liwa-guide-v1',JSON.stringify(notes));show()}
pins.forEach((p,i)=>p.onclick=()=>{selected=i;show()});el('angle').oninput=e=>document.querySelector('.tent').style.transform='rotateX(-13deg) rotateY('+e.target.value+'deg)';el('save').onclick=()=>change('saved',!notes[selected]?.saved);el('visit').onclick=()=>change('visited',!notes[selected]?.visited);el('update').onclick=()=>{if(el('time').value)change('time',el('time').value)};show()

function route(){
 const key=location.hash.slice(1)||'explore',saved=key==='saved',match=/^tent-([1-3])$/.exec(key);
 if(match) selected=Number(match[1])-1;
 document.body.classList.toggle('solo',!!match);
 el('explore').hidden=saved;el('saved').hidden=!saved;
 document.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-current',String(b.dataset.view===(saved?'saved':'explore'))));
 show();
 if(saved){const list=el('list');list.replaceChildren();booths.forEach(([title],i)=>{const n=notes[i];if(!n?.saved&&!n?.visited)return;const row=document.createElement('div');row.className='listing';const link=document.createElement('a');link.href='#tent-'+(i+1);link.textContent=title;row.append(link,n.visited?'Visited':'Saved');list.append(row)});if(!list.children.length)list.textContent='Save a seller from the festival map to plan your first visit.'}
 window.scrollTo(0,0)
}
pins.forEach((p,i)=>p.onclick=()=>location.hash='tent-'+(i+1));document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>location.hash=b.dataset.view);window.addEventListener('hashchange',route);route();
