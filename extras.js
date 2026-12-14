'use strict'
const rootURL=new URL('./',document.baseURI)
let revision='',X={},activeMix='',meter,ctxSound,sourceSound,queuedDraft=null,mainQuery='',inPage=false
const htmlStr=v=>esc(v)
const norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
const lines=s=>String(s||'').split('\n').map(v=>v.trim()).filter(Boolean)
const https=v=>/^https:\/\//i.test(v||'')?esc(v):''
const outLink=(url,label)=>https(url)?'<a target="_blank" rel="noopener noreferrer" href="'+https(url)+'">'+esc(label)+' ↗</a>':''
const postLink=(p,label)=>'<a href="'+pathOf(p)+'">'+esc(label||p.title)+'</a>'
const colors={
 'Old Mint':['#cbe5d8','#98d4bf','#183f3c','#fffef1'],
 'Serial Terminal':['#071910','#19472c','#b3ffad','#0a2215'],
 'Sakura Dream':['#f7e1e8','#eca9c1','#502941','#fff8f3'],
 'Cyber Blue':['#d7e4fc','#88c4ff','#123566','#f0faff'],
 'Rainy Tokyo':['#1e203b','#47446f','#f3e6ff','#292846'],
 'Windows 98':['#008482','#a9bef6','#111525','#dedede'],
 'Analog Tape':['#d8b680','#ee9961','#472820','#fff0d3']}
const widgets={player:'Reproductor',bio:'Sobre mí',clock:'Reloj · Rancagua',status:'Estado y ánimo',week:'Álbum de la semana',last:'Last.fm',links:'Webring',buttons:'Botones y stickers',stats:'Visitas',poll:'Encuesta',git:'Repositorios',guest:'Libro de visitas',contact:'Contacto',custom:'Nota lateral'}
const extrasDefault=['player','bio','clock','week']
const validCat=()=>Array.from(new Set(posts.map(category).concat(navConfig.order||[])))
function input(k,label,v='',type='text',a=''){return '<label>'+label+'<input name="'+k+'" type="'+type+'" value="'+esc(v)+'" '+a+'></label>'}
function box(k,label,v='',rows=3){return '<label>'+label+'<textarea rows="'+rows+'" name="'+k+'">'+esc(v)+'</textarea></label>'}
function checkBox(k,label,v){return '<label class=ck><input type=checkbox name="'+k+'" '+(v?'checked':'')+'> '+label+'</label>'}
function opts(k,label,values,v){return '<label>'+label+'<select name="'+k+'">'+values.map(x=>'<option '+(x===v?'selected':'')+'>'+esc(x)+'</option>').join('')+'</select></label>'}
function groupX(title,body,open=false){return '<details class=xgroup '+(open?'open':'')+'><summary>'+title+'</summary>'+body+'</details>'}
function msg(text){show('Old Mint', '<p>'+esc(text)+'</p>')}
async function privateCall(action,d={}){
 const r=await fetch(new URL('local/'+action,rootURL),{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(d)})
 if(!r.ok)throw Error('No se pudo completar la operación local.')
 return r.json()
}
async function asset(f){
 if(!f?.size||f.size>50000000)throw Error('Archivo vacío o mayor de 50 MB')
 const ext=f.name.split('.').pop().toLowerCase().replace(/^jpeg$/,'jpg')
 const r=await fetch(new URL('asset/'+ext,rootURL),{method:'POST',body:f})
 if(!r.ok)throw Error('No se pudo subir '+f.name)
 return (await r.json()).src
}
function actions(){
 if(!author)return
 show('Panel de autor','<div class=dashboard>'+[
 ['configure()','✦ Apariencia y widgets','Temas · perfil · servicios'],
 ['mintNotesPanel()','♡ Notitas','Activar libro y gestionar el muro'],
 ['menuEditor()','☰ Índice','Categorías y subcategorías'],
 ['customFromPanel()','✎ Portada','Banner · colores · avatar'],
 ['sections()','＋ Secciones','Diario · laboratorio · biblioteca'],
 ['manageMix()','♫ Mixtapes','Listas y portadas'],
 ["vault('drafts')",'✎ Borradores','Recuperar o continuar'],
 ["vault('queue')",'◷ Programadas','Revisar fechas y cancelar'],
 ["vault('versions')",'↶ Historial','Versiones y papelera'],
 ['backupNow(this)','▣ Respaldar todo','Copia local con medios']
 ].map(([a,b,c])=>'<button onclick="'+a+'"><b>'+b+'</b><small>'+c+'</small></button>').join('')+'</div>')
}
function customFromPanel(){modal.close();customize()}
async function backupNow(btn){btn.disabled=true;try{msg('Copia creada en '+(await privateCall('backup'))+' dentro del proyecto.')}catch(e){msg(e.message)}}
const presets=['Lab Notes','Proyectos','Cementerio de proyectos','Fotoblog','Diario','Ahora','Wishlist','Biblioteca','Filmoteca','Mi setup','Bookmarks','Listening Diary','Mixtapes']
function sections(){
 show('Añadir secciones','<p>Marca las pestañas que quieres incorporar. Las páginas se llenan desde Nueva entrada.</p><form id=presetForm>'+presets.filter(k=>!groups().includes(k)).map((k,i)=>checkBox('s'+i,k,false)).join('')+'<button class=btn>Añadir al menú</button></form>')
 const available=presets.filter(k=>!groups().includes(k))
 $('#presetForm').onsubmit=async e=>{e.preventDefault();const d=new FormData(e.target)
 const cfg={...navConfig,order:unique([...ordered(),...available.filter((k,i)=>d.has('s'+i))])}
 await storeSection('navigation',cfg);navConfig=cfg;modal.close();route()}
}
async function vault(kind){
 const list=await privateCall('list',{group:kind})
 show(({drafts:'Borradores locales',versions:'Historial y papelera',queue:'Publicaciones programadas'})[kind],
 (kind==='queue'?'<p>Ejecuta Programar.cmd y deja el PC encendido. Al vencer el plazo se enviará todo el blog guardado.</p>':'')+
 (list.length?list.map((r,i)=>'<div class=vrow><b>'+esc(r.title||new Date(r.date).toLocaleString('es-CL'))+'</b><small>'+new Date(r.when||r.date).toLocaleString('es-CL')+'</small><button data-read="'+i+'">Abrir</button>'+(kind!=='versions'?'<button data-erase="'+i+'">Quitar</button>':'')+'</div>').join(''):'<p>Sin elementos guardados.</p>'))
 content.querySelectorAll('[data-erase]').forEach(b=>b.onclick=async()=>{if(confirm('¿Quitar este elemento local?')){await privateCall('remove',{group:kind,id:list[b.dataset.erase].id});vault(kind)}})
 content.querySelectorAll('[data-read]').forEach(b=>b.onclick=async()=>{
 const ref={group:kind,id:list[b.dataset.read].id},obj=await privateCall('read',ref)
 if(kind!=='versions'){
 if(kind==='queue'){show('Programada','<h2>'+esc(obj.entry.title)+'</h2><div class=prose>'+rich(obj.entry.text,0,obj.entry.media)+'</div><button id=unschedule>Volver a borradores</button>')
 $('#unschedule').onclick=async()=>{await privateCall('store',{group:'drafts',entry:obj.entry});await privateCall('remove',ref);vault('drafts')};return}
 queuedDraft={...obj.entry,_key:ref.id};edit(posts.findIndex(p=>p.slug&&p.slug===obj.entry.slug));return
 }
 show('Recuperar una versión','<p>Elige una entrada para abrirla en el editor o restaura todos los datos de esta versión.</p>'+obj.posts.map((p,i)=>'<button class=versionPick data-v="'+i+'">'+esc(p.title)+'</button>').join('')+'<hr><button id=restoreAll>Restaurar todos los datos</button>')
 content.querySelectorAll('[data-v]').forEach(el=>el.onclick=()=>{queuedDraft=obj.posts[el.dataset.v];edit(posts.findIndex(p=>p.slug===queuedDraft.slug))})
 $('#restoreAll').onclick=async()=>{if(confirm('¿Reemplazar los datos actuales por esta versión? Se guardará una copia previa.')){await privateCall('restore',ref);location.href=rootURL.href}}
 })
}
function configure(){
 const w=unique([...(X.widgets||extrasDefault),...Object.keys(widgets)])
 const v=(k,l,t='text',a='')=>input(k,l,X[k],t,a),tx=(k,l)=>box(k,l,X[k]),ck=(k,l)=>checkBox(k,l,X[k])
 const fields={wall:'Fondo repetido',pointer:'Cursor pequeño (PNG)',icon:'Favicon',sticker:'Sticker o GIF',badge:'Botón de 88 × 31',font:'Fuente WOFF, WOFF2 o TTF',animation:'Banner GIF animado'}
 show('Apariencia y widgets','<form id=xform>'+groupX('Escritorio y temas',
 opts('skin','Tema',['Personalizado',...Object.keys(colors)],X.skin)+v('radius','Esquinas en px','number','min=0 max=44')+v('opacity','Opacidad de ventanas (%)','number','min=55 max=100')+v('shadow','Sombra en px','number','min=0 max=16')+v('line','Grosor del borde en px','number','min=1 max=5')+
 ck('night','Modo oscuro')+ck('crt','Líneas CRT')+ck('sounds','Sonidos de interfaz')+ck('pet','Mascota virtual')+v('marquee','Texto deslizante')+
 '<div class=row><button type=button id=exportSkin>Exportar tema</button><label>Importar tema JSON<input type=file id=importSkin accept=".json"></label></div>',true)+
 groupX('Recursos visuales',Object.entries(fields).map(([k,l])=>input('asset_'+k,l,'','file','accept="'+(k==='font'?'.ttf,.woff,.woff2':'image/png,image/jpeg,image/webp,image/gif')+'"')+(X.assets?.[k]?checkBox('clear_'+k,'Quitar '+l,false):'')).join(''))+
 groupX('Widgets · arrastra para ordenar','<small>Elige qué mostrar y a qué lado. En móvil se apilan debajo del artículo.</small><div id=widgetRows>'+w.filter(k=>widgets[k]).map(k=>'<div class=wrow draggable=true data-w="'+k+'">'+checkBox('w_'+k,widgets[k],(X.widgets||extrasDefault).includes(k))+opts('side_'+k,'',['Derecha','Izquierda'],X.sides?.[k])+'<button type=button data-rise>↑</button><button type=button data-fall>↓</button></div>').join('')+'</div>')+
 groupX('Mi rincón',v('mood','Ánimo')+v('status','Estado')+tx('custom','Nota lateral')+tx('links','Webring · nombre | https://… por línea')+v('badgeLink','Destino del botón','url')+v('discord','Invitación de Discord','url')+v('email','Correo público de contacto','email')+v('github','Usuario de GitHub')+opts('week','Álbum destacado',['Rotación semanal',...albums.map(a=>a.artist+' — '+a.title)],X.week))+
 groupX('Servicios opcionales','<small>Activa también el widget correspondiente. Estos datos serán públicos. No pegues claves ni contraseñas.</small>'+v('api','URL del Worker social','url')+v('last','Usuario de Last.fm')+v('poll','Pregunta de la encuesta')+tx('answers','Una respuesta por línea')+v('repo','Giscus · usuario/repositorio')+v('repoId','Giscus · ID del repositorio')+v('cat','Giscus · categoría')+v('catId','Giscus · ID de categoría')+v('form','URL HTTPS de Formspree','url'))+
 groupX('Tema por sección',groups().map((label,i)=>opts('section_'+i,esc(label),['Heredar',...Object.keys(colors)],X.overrides?.[label])).join(''))+
 '<output></output><button class=btn>Guardar configuración</button></form>')
 const f=$('#xform'),rows=$('#widgetRows')
 let drag
 rows.ondragstart=e=>drag=e.target.closest('[data-w]')
 rows.ondragover=e=>e.preventDefault()
 rows.ondrop=e=>{e.preventDefault();const target=e.target.closest('[data-w]');if(drag&&target&&target!==drag)target.before(drag)}
 rows.onclick=e=>{const row=e.target.closest('[data-w]');if(!row)return;if(e.target.hasAttribute('data-rise'))row.previousElementSibling?.before(row);if(e.target.hasAttribute('data-fall'))row.nextElementSibling?.after(row)}
 const skinKeys=['skin','night','crt','radius','opacity','shadow','line']
 $('#exportSkin').onclick=()=>{
 const data=Object.fromEntries(skinKeys.map(k=>[k,f.elements[k].type==='checkbox'?f.elements[k].checked:f.elements[k].value]))
 const a=document.createElement('a');a.download='tema.json';a.href=URL.createObjectURL(new Blob([JSON.stringify({...data,colors:[theme.bg,theme.accent,theme.fg,theme.paper]})],{type:'application/json'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
 }
 let imported
 $('#importSkin').onchange=async e=>{try{const d=JSON.parse(await e.target.files[0].text())
 for(const k of skinKeys)if(k in d){let el=f.elements[k];if(el.type==='checkbox')el.checked=!!d[k];else el.value=d[k]}
 if(d.colors?.length===4&&d.colors.every(c=>/^#[\da-f]{6}$/i.test(c)))imported=d.colors
 }catch{alert('Tema no válido')}}
 f.onsubmit=async e=>{
 e.preventDefault()
 const d=new FormData(f),next={...X,assets:{...X.assets},widgets:[],sides:{},overrides:{}}
 for(const el of f.elements)if(el.name&&!el.name.includes('_'))next[el.name]=el.type==='checkbox'?el.checked:el.value.trim()
 rows.querySelectorAll('[data-w]').forEach(r=>{const k=r.dataset.w;if(d.has('w_'+k))next.widgets.push(k);next.sides[k]=d.get('side_'+k)})
 groups().forEach((label,i)=>next.overrides[label]=d.get('section_'+i))
 f.inert=true
 try{
 for(const k in fields){if(d.has('clear_'+k))delete next.assets[k];const file=d.get('asset_'+k);if(file.size)next.assets[k]=await asset(file)}
 if(imported){const [bg,accent,fg,paper]=imported;await storeSection('theme',{...theme,bg,accent,fg,paper})}
 await storeSection('extras',next);localStorage.removeItem('mint-night');location.reload()
 }catch(err){f.inert=false;f.querySelector('output').textContent=err.message}
 }
}
function route(){
 document.querySelectorAll('dialog.wys').forEach(el=>el.close())
 const u=new URL(location.href)
 current=u.pathname.match(/\/entradas\/([a-z0-9-]+)\.html$/)?.[1]||''
 mainQuery=u.searchParams.get('q')||'';$('#quick input').value=mainQuery
 document.title=theme.name
 const p=posts.find(p=>p.slug===current)
 render(Math.max(0,groups().indexOf(p?category(p):u.searchParams.get('categoria'))),u.searchParams.get('sub')||'')
 if(current)detail()
 else if(u.searchParams.has('guest'))guestbook()
 else if(mainQuery)searchPosts(mainQuery)
 afterPage()
}
function moveTo(u){
 stopClip()
 history.pushState(null,'',u);route()
 if(new URL(location.href).searchParams.has('guest')){
 heading.scrollIntoView({block:'start'});heading.tabIndex=-1;heading.focus({preventScroll:true})
 }else window.scrollTo(0,0)
}
function afterPage(){
 skin()
 const note=$('#signal')
 if(note)note.textContent=''
 if(!current&&!mainQuery&&groups()[tab]==='Mixtapes')showMixes()
 if(!current&&!mainQuery&&groups()[tab]==='Listening Diary'){
 const log=albums.map((a,i)=>({...a,i})).filter(a=>a.listened).sort((a,b)=>b.listened.localeCompare(a.listened))
 if(log.length)feed.insertAdjacentHTML('afterbegin','<div class=pad><h3>Escuchas registradas</h3>'+log.map(a=>'<p><small>'+esc(a.listened)+'</small> <button onclick="albumInfo('+a.i+')">'+esc(a.artist)+' — '+esc(a.title)+'</button></p>').join('')+'</div>')
 }
 if(!current&&!mainQuery&&groups()[tab]!=='Discoteca'&&groups()[tab]!=='Mixtapes'&&feed.querySelector('article')){
 const here=posts.filter(p=>!tab||tab===3||category(p)===groups()[tab]&&(!sub||p.sub===sub))
 const controls=document.createElement('div');controls.className='filterbar'
 controls.innerHTML='<button>☷ Lista</button><button>▦ Galería</button>'+unique(here.flatMap(p=>p.tags||[])).map(t=>'<button data-tag="'+esc(t)+'">#'+esc(t)+'</button>').join('')
 controls.children[0].onclick=()=>feed.classList.remove('cards')
 controls.children[1].onclick=()=>feed.classList.add('cards')
 controls.querySelectorAll('[data-tag]').forEach(b=>b.onclick=()=>runSearch('#'+b.dataset.tag))
 feed.prepend(controls)
 if(['Fotoblog','Proyectos','Biblioteca','Filmoteca','Mi setup','Wishlist'].includes(groups()[tab]))feed.classList.add('cards')
 }
 if(current)enrichPost()
}
function skin(){
 const preset=X.overrides?.[groups()[tab]]
 const override=localStorage.getItem('mint-night')
 const key=override==='yes'||(!override&&X.night)?'Serial Terminal':override==='no'?'Old Mint':(preset&&preset!=='Heredar'?preset:X.skin)
 const palette=colors[key]||[theme.bg,theme.accent,theme.fg,theme.paper]
 const s=document.body.style
 ;['bg','accent','fg','paper'].forEach((k,i)=>s.setProperty('--'+k,palette[i]))
 document.body.classList.toggle('darkMint',['Serial Terminal','Rainy Tokyo'].includes(key))
 document.body.classList.toggle('win',key==='Windows 98')
 document.body.classList.toggle('scan',!!X.crt)
 for(const [k,value] of Object.entries({radius:X.radius||5,shadow:X.shadow||4,line:X.line||1.5}))s.setProperty('--x'+k,Number(value)+'px')
 s.setProperty('--xo',Number(X.opacity||100)+'%')
}
function searchPosts(q){
 heading.textContent='Buscar · '+q
 const term=norm(q)
 const matches=posts.filter(p=>term.startsWith('#')?p.tags?.some(t=>norm(t)===term.slice(1)):norm([p.title,p.text,p.artist,p.category,p.sub,p.tags,p.state].join(' ')).includes(term))
 feed.innerHTML='<div class=pad><b>'+matches.length+' entradas</b>'+matches.map(p=>'<p>'+postLink(p)+'<br><small>'+esc(category(p))+' · '+esc(p.date)+'</small></p>').join('')+albums.map((a,i)=>norm([a.title,a.artist,a.genre,a.note].join(' ')).includes(term)?'<p><button onclick="albumInfo('+i+')">◉ '+esc(a.artist)+' · '+esc(a.title)+'</button></p>':'').join('')+'</div>'
}
function runSearch(q){const url=new URL(rootURL);if(q.trim())url.searchParams.set('q',q.trim());moveTo(url)}
function setup(){
 const base=document.querySelector('base')||document.head.appendChild(document.createElement('base'))
 base.href=rootURL.href
 const main=$('main')
 main.insertAdjacentHTML('beforebegin','<div id=signal></div><form id=quick><input type=search aria-label="Buscar" placeholder="Buscar entradas, etiquetas y discos…"><button>Buscar</button><button type=button id=darken title="Alternar tema nocturno">☾</button><a href="./feed.xml">RSS</a>'+(author?'<button type=button class=btn onclick="actions()">✦ Panel</button>':'')+'</form>')
 $('#quick').onsubmit=e=>{e.preventDefault();runSearch($('#quick input').value)}
 $('#darken').onclick=()=>{if(localStorage.getItem('mint-night'))localStorage.removeItem('mint-night');else localStorage.setItem('mint-night',document.body.classList.contains('darkMint')?'no':'yes');skin()}
 $('main').insertAdjacentHTML('afterbegin','<aside id=leftSide></aside>')
 const left=$('#leftSide'),right=$('main>aside:not(#leftSide)')
 left.id='leftSide';right.id='rightSide'
 // Keep the original sidebar first in DOM order for the existing designer.
 main.append(left)
 const w=X.widgets||extrasDefault
 for(const k of w){
 const target=(X.sides?.[k]|| (theme.left?'Izquierda':'Derecha'))==='Izquierda'?left:right
 if(k==='player'||k==='bio'){
 const node=k==='player'?$('.player'):$('#bio')
 if(!node.hidden)target.append(node)
 continue
 }
 const body=widgetBody(k);if(!body)continue
 target.insertAdjacentHTML('beforeend','<section class=xwidget><div class=bar><b>✦ '+esc(widgets[k])+'</b></div><div class=pad>'+body+'</div></section>')
 }
 if(!w.includes('player'))$('.player').hidden=true
 if(!w.includes('bio'))$('#bio').hidden=true
 resizeSides()
 const a=X.assets||{}
 if(a.wall)document.body.style.backgroundImage='url("'+a.wall+'")'
 if(a.pointer)document.body.style.cursor='url("'+a.pointer+'"),auto'
 if(a.icon){const icon=document.createElement('link');icon.rel='icon';icon.href=a.icon;document.head.append(icon)}
 if(a.font){const font=new FontFace('Personal','url("'+a.font+'")');font.load().then(x=>{document.fonts.add(x);document.body.style.fontFamily='Personal, sans-serif';$('h1').style.fontFamily='Personal';fit()}).catch(()=>{})}
 if(a.animation){hero.style.backgroundImage='url("'+a.animation+'")';$('.hero .disc').hidden=true;hero.dataset.kind='banner'}
 if(X.marquee){const ticker=document.createElement('div');ticker.id='ticker';ticker.innerHTML='<span>'+esc(X.marquee)+'</span>';$('header').after(ticker)}
 if(X.pet){const pet=document.createElement('button');pet.id='pet';pet.textContent='ฅ^•ﻌ•^ฅ';pet.title='Saludar';pet.onclick=()=>{pet.textContent=faces[Math.floor(Math.random()*faces.length)]};document.body.append(pet)}
 if(X.sounds)document.addEventListener('click',e=>{if(e.target.closest('button,a')){ctxSound??=new AudioContext();const tone=ctxSound.createOscillator(),g=ctxSound.createGain();tone.frequency.value=720;g.gain.value=.018;tone.connect(g).connect(ctxSound.destination);tone.start();tone.stop(ctxSound.currentTime+.045)}})
 const tick=()=>{if($('#localClock'))$('#localClock').textContent=new Date().toLocaleTimeString('es-CL',{timeZone:'America/Santiago',hour12:false})}
 tick();setInterval(tick,1000)
 document.addEventListener('click',e=>{
 const a=e.target.closest('a[href]')
 if(!a||a.target||a.download||e.ctrlKey||e.shiftKey||e.altKey||e.metaKey||e.defaultPrevented||e.button)return
 const u=new URL(a.href)
 if(u.origin===rootURL.origin&&(u.pathname===rootURL.pathname||u.pathname.startsWith(rootURL.pathname+'entradas/'))&&!u.hash){
 e.preventDefault();if(modal.open)modal.close();moveTo(u)
 }
 })
 initMusic();services()
}
function resizeSides(){
 const left=$('#leftSide'),right=$('#rightSide')
 if(!left)return
 const visible=el=>[...el.children].some(node=>!node.hidden)
 left.hidden=!visible(left);right.hidden=!visible(right)
 $('main').className='layout'+(left.hidden?'':' hasleft')+(right.hidden?'':' hasright')
}
function widgetBody(k){
 const links=lines(X.links).map(l=>{let [name,url]=l.split('|');return outLink(url?.trim(),name)}).filter(Boolean).join('<br>')
 const week=albums.findIndex(a=>X.week===a.artist+' — '+a.title)
 const n=week<0?Math.floor(Date.now()/604800000)%albums.length:week
 const a=albums[n]
 return ({
 clock:'<time id=localClock></time><small>Rancagua · Chile</small>',
 status:[X.mood,X.status].filter(Boolean).map(esc).join('<br>'),
 week:a?'<button class=album onclick="albumInfo('+n+')">'+sleeve(a)+'<b>'+esc(a.title)+'</b><small>'+esc(a.artist)+'</small></button>':'',
 links,custom:esc(X.custom),
 last:X.last?'<div id=lastBox>'+outLink('https://www.last.fm/user/'+encodeURIComponent(X.last),X.last)+'</div>':'',
 buttons:(X.assets?.badge?'<a target=_blank rel=noopener href="'+(https(X.badgeLink)||'./')+'"><img alt="88 × 31" width=88 height=31 src="'+esc(X.assets.badge)+'"></a>':'')+(X.assets?.sticker?'<img class=badge alt="Sticker" src="'+esc(X.assets.sticker)+'">':''),
 stats:X.api?'<div id=counter>…</div>':'',
 poll:X.api&&X.poll?'<b>'+esc(X.poll)+'</b><div id=pollBox></div>':'',
 guest:'<a href="./?guest=1" style="display:inline-block;padding:10px 12px;border:var(--edge);background:var(--accent);border-radius:4px">✎ Abrir libro</a>',
 contact:outLink(X.discord,'Discord')+(X.email?'<p><a href="mailto:'+encodeURIComponent(X.email).replace('%40','@')+'">'+esc(X.email)+'</a></p>':'')+(https(X.form)?'<form action="'+https(X.form)+'" method=post target=_blank><label>Tu correo<input type=email name=email required></label><label>Mensaje<textarea name=message required></textarea></label><button class=btn>Enviar</button></form>':''),
 git:X.github?'<div id=gitBox>'+outLink('https://github.com/'+encodeURIComponent(X.github),X.github)+'</div>':''
 })[k]
}
function initMusic(){
 $('#list').before(Object.assign(document.createElement('div'),{id:'mixControl'}))
 const m=$('#mixControl')
 m.innerHTML='<label>Mixtape<select id=activeMix><option value="">Toda la biblioteca</option>'+(X.mixes||[]).map((a,i)=>'<option value="'+(i+1)+'">'+esc(a.name)+'</option>').join('')+'</select></label><label>Volumen<input type=range min=0 max=1 step=.01 value=1 id=vol></label><canvas id=equal width=240 height=32 hidden></canvas>'
 $('#vol').oninput=e=>audio.volume=+e.target.value
 $('#activeMix').onchange=e=>{activeMix=e.target.value;const q=musicQueue();drawSongs();if(q.length)selectSong(q[0],!audio.paused)}
 $('.player .disc').onclick=()=>$('#play').click()
 localAudio.addEventListener('play',()=>{
 if(!songs[idx]?.src.startsWith('./'))return
 try{
 ctxSound??=new AudioContext();ctxSound.resume()
 if(!meter){meter=ctxSound.createAnalyser();meter.fftSize=128}
 if(!sourceSound){sourceSound=ctxSound.createMediaElementSource(localAudio);sourceSound.connect(meter);meter.connect(ctxSound.destination)}
 const canvas=$('#equal'),c=canvas.getContext('2d'),data=new Uint8Array(meter.frequencyBinCount)
 canvas.hidden=false;$('.spectrum').hidden=true
 function bar(){if(localAudio.paused)return
 meter.getByteFrequencyData(data);c.clearRect(0,0,240,32);c.fillStyle=getComputedStyle(document.body).color
 for(let i=0;i<48;i++)c.fillRect(i*5,32,3,-Math.max(1,data[i]/8))
 requestAnimationFrame(bar)}
 bar()
 }catch{}
 })
}
function musicQueue(){
 const m=X.mixes?.[Number(activeMix)-1]
 return m?m.tracks.map(src=>songs.findIndex(s=>s.src===src)).filter(i=>i>=0):songs.map((_,i)=>i)
}
function showMixes(){
 feed.insertAdjacentHTML('afterbegin','<div class=pad>'+(author?'<button class=btn onclick="manageMix()">Administrar mixtapes</button>':'')+((X.mixes||[]).map((m,i)=>'<div class=mixCard>'+(m.cover?'<img src="'+esc(m.cover)+'" alt="">':'')+'<h2>'+esc(m.name)+'</h2><p>'+esc(m.note)+'</p><button onclick="startMix('+i+')">▶ Escuchar · '+m.tracks.length+' pistas</button></div>').join('')||'<p>Sin mixtapes todavía.</p>')+'</div>')
}
function startMix(i){
 $('#activeMix').value=activeMix=String(i+1)
 const q=musicQueue();if(!q.length)return msg('No hay pistas disponibles en esta lista.')
 selectSong(q[0],true)
}
function manageMix(i=-1){
 const m=X.mixes?.[i]||{}
 show('Mixtapes',(X.mixes||[]).map((v,j)=>'<button onclick="manageMix('+j+')">'+esc(v.name)+'</button>').join('')+'<button onclick="manageMix()">＋ Nueva</button><form id=mixForm>'+input('title','Nombre',m.name,'text','required')+box('note','Descripción',m.note)+input('cover','Portada','','file','accept="image/*"')+songs.map((s,j)=>checkBox('s'+j,s.title,m.tracks?.includes(s.src))).join('')+'<button class=btn>Guardar</button>'+(i>=0?'<button type=button id=eraseMix>Eliminar</button>':'')+'</form>')
 async function commit(remove){
 const d=new FormData($('#mixForm')),mixes=[...(X.mixes||[])],assets={...X.assets}
 if(remove)mixes.splice(i,1)
 else{
 const tracks=songs.filter((s,j)=>d.has('s'+j)).map(s=>s.src)
 if(!tracks.length)return alert('Selecciona alguna pista primero.')
 const cover=d.get('cover').size?await uploadFile(d.get('cover'),true):m.cover
 mixes[i<0?mixes.length:i]={name:d.get('title'),note:d.get('note'),tracks,cover}
 }
 if(!groups().includes('Mixtapes'))await storeSection('navigation',{...navConfig,order:[...ordered(),'Mixtapes']})
 await storeSection('extras',{...X,assets,mixes});location.reload()
 }
 $('#mixForm').onsubmit=e=>{e.preventDefault();commit(false).catch(e=>alert(e.message))}
 if(i>=0)$('#eraseMix').onclick=()=>{if(confirm('¿Eliminar la lista?'))commit(true)}
}
function simpleCode(code){
 const regex=/(\/\/[^\n]*|#[^\n]*|%[^\n]*|"(?:[^"\\]|\\.)*"|'[^'\n]*'|\b(?:if|else|elif|then|def|end|class|function|int|void|float|bool|begin|module|reg|wire|assign|always|posedge|endmodule|input|output|for|while|return|import|from|include|async|await|const|let|var|unsigned|double|digitalWrite|pinMode|HIGH|LOW|Serial|switch|case|struct|print|numpy|True|False|[0-9]+(?:\.[0-9]+)?)\b|\\[A-Za-z]+)/g
 return code.split(regex).map((v,i)=>i%2?'<span class="syntax s'+(/^(#|%|\/\/)/.test(v)?1:/^["']/.test(v)?2:/^\d/.test(v)?3:4)+'">'+esc(v)+'</span>':esc(v)).join('')
}
function md(text,media,depth=0){
 if(depth>6)return esc(text)
 const re=/^```([\w+#-]*)\n([\s\S]*?)\n```[ \t]*$|^#{1,4} (.+)$|^((?:\|[^\n]*\|(?:\n|$)){2,})|^((?:[-*] [^\n]+(?:\n|$))+)|^> (.+)$|\[([^\]\n]+)\]\((https:\/\/[^\s)]+)\)|\*\*([^*\n]+)\*\*|\*([^*\n]+)\*|`([^`\n]+)`|\[\^([\w-]+)\]|\[gallery\]([\s\S]*?)\[\/gallery\]|\[code\]([\s\S]*?)\[\/code\]|(\\\[[\s\S]*?\\\]|\\\([\s\S]*?\\\)|\$\$[\s\S]*?\$\$|\$[^\n$]+\$)|\[fold:([^\]\n]+)\]([\s\S]*?)\[\/fold\]/gm
 let result='',last=0
 const basic=v=>rich(v,0,media)
 for(const m of text.matchAll(re)){
 result+=basic(text.slice(last,m.index));last=m.index+m[0].length
 if(m[2]!==undefined){
 if(m[1]==='mermaid')result+='<pre class=diagram>'+esc(m[2])+'</pre>'
 else if(m[1]==='control')result+=simulation(m[2])
 else result+='<pre class=rt-code><small>'+esc(m[1])+'</small>\n'+simpleCode(m[2])+'</pre>'
 }else if(m[3])result+='<h3>'+basic(m[3])+'</h3>'
 else if(m[4])result+='<div class=tableWrap><table>'+lines(m[4]).filter(r=>!/^\|[\- |:]+\|$/.test(r)).map((r,i)=>'<tr>'+r.slice(1,-1).split('|').map(v=>i?'<td>'+basic(v.trim())+'</td>':'<th>'+basic(v.trim())+'</th>').join('')+'</tr>').join('')+'</table></div>'
 else if(m[5])result+='<ul>'+lines(m[5]).map(v=>'<li>'+basic(v.slice(2))+'</li>').join('')+'</ul>'
 else if(m[6])result+='<blockquote>'+basic(m[6])+'</blockquote>'
 else if(m[7])result+=outLink(m[8],m[7])
 else if(m[9])result+='<strong>'+basic(m[9])+'</strong>'
 else if(m[10])result+='<i>'+basic(m[10])+'</i>'
 else if(m[11])result+='<code class=rt-code>'+simpleCode(m[11])+'</code>'
 else if(m[12])result+='<sup>'+esc(m[12])+'</sup>'
 else if(m[13]!==undefined)result+='<div class=photoGrid>'+basic(m[13])+'</div>'
 else if(m[14]!==undefined)result+='<code class=rt-code>'+simpleCode(m[14])+'</code>'
 else if(m[16])result+='<details class=xgroup><summary>'+esc(m[16])+'</summary>'+md(m[17],media,depth+1)+'</details>'
 else result+=basic(m[0])
 }
 return result+basic(text.slice(last))
}
function simulation(code){
 const [gain,tau]=code.trim().split(/\s+/).map(Number)
 return '<div class=sim><b>Respuesta al escalón · G(s) = K / (τs + 1)</b><label>Ganancia K<input type=range min=.1 max=5 step=.1 value="'+(gain||1)+'"></label><label>Constante τ (s)<input type=range min=.1 max=5 step=.1 value="'+(tau||1)+'"></label><output></output><svg viewBox="0 0 360 162" aria-label="Respuesta entre cero y diez segundos"><path fill="none" stroke="currentColor" d="M25 8V140H350"/><path fill="none" stroke="#ce673a" stroke-width="3"/><text x="25" y="157" fill="currentColor">0</text><text x="300" y="157" fill="currentColor">10 s</text><text x="6" y="16" fill="currentColor">5</text></svg></div>'
}
let diagramLib
function enhance(target,online=false){
 target.querySelectorAll('.sim').forEach(sim=>{
 sim.oninput=()=>{const [k,t]=Array.from(sim.querySelectorAll('input')).map(e=>+e.value)
 sim.querySelector('output').textContent='K = '+k+' · τ = '+t+' s · y(10) = '+(k*(1-Math.exp(-10/t))).toFixed(3)
 sim.querySelectorAll('path')[1].setAttribute('d',Array.from({length:201},(_,i)=>(i?'L':'M')+(25+i*1.625)+' '+(140-k*25*(1-Math.exp(-i/20/t)))).join(' '))}
 sim.oninput()
 })
 const nodes=[...target.querySelectorAll('.diagram')]
 if(nodes.length&&online){
 diagramLib??=import('https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.esm.min.mjs').then(({default:m})=>{m.initialize({startOnLoad:false,securityLevel:'strict'});return m})
 diagramLib.then(m=>m.run({nodes})).catch(()=>{})
 }
}
function visualEditor(area){
 const overlay=document.createElement('dialog')
 overlay.className='wys'
 overlay.innerHTML='<div class=bar><b>Editor visual · texto enriquecido</b></div><div class=pad><small>Los bloques especiales, las fórmulas y Markdown se conservan como texto fuente.</small><div class=mathTools></div><div class=prose contenteditable=true></div><button class=btn>Aplicar</button><button id=cancelV>Cancelar</button></div>'
 document.body.append(overlay)
 const surface=overlay.querySelector('.prose')
 surface.innerHTML=esc(area.value).replace(/\[(b|i|u|s|mark)\]([\s\S]*?)\[\/\1\]/g,(m,k,v)=>'<'+k+'>'+v+'</'+k+'>').replaceAll('\n','<br>')
 surface.onpaste=e=>{e.preventDefault();document.execCommand('insertText',false,e.clipboardData.getData('text/plain'))}
 surface.ondrop=e=>e.preventDefault()
 for(const [name,cmd] of Object.entries({'Negrita':'bold','Cursiva':'italic','Subrayar':'underline','Tachar':'strikeThrough','Limpiar':'removeFormat'})){
 const btn=document.createElement('button');btn.textContent=name;btn.onmousedown=e=>e.preventDefault();btn.onclick=()=>{surface.focus();document.execCommand(cmd,false)}
 overlay.querySelector('.mathTools').append(btn)
 }
 function serial(n){
 if(n.nodeType===3)return n.nodeValue
 if(n.nodeName==='BR')return '\n'
 const val=Array.from(n.childNodes).map(serial).join('')
 const tag={B:'b',STRONG:'b',I:'i',EM:'i',U:'u',S:'s',STRIKE:'s',MARK:'mark'}[n.nodeName]
 return tag?'['+tag+']'+val+'[/'+tag+']':(['DIV','P'].includes(n.nodeName)&&n.previousSibling?'\n':'')+val
 }
 overlay.querySelector('.btn').onclick=()=>{area.value=Array.from(surface.childNodes).map(serial).join('');area.dispatchEvent(new Event('input',{bubbles:true}));overlay.close()}
 overlay.querySelector('#cancelV').onclick=()=>overlay.close()
 overlay.onclose=()=>overlay.remove();overlay.showModal();surface.focus()
}
function extraEditor(f,p,i){
 const area=f.elements.text
 f.attach=[...(p.attachments||[])]
 f.draftId=p._key||p.slug||crypto.randomUUID()
 const optsState=['','Idea','En desarrollo','En pausa','Terminado','Abandonado']
 area.closest('.splitEditor').insertAdjacentHTML('beforebegin','<div class=mathTools id=insertMore></div>')
 const add=(label,handler)=>{let b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=handler;$('#insertMore').append(b)}
 const put=str=>{area.setRangeText(str,area.selectionStart,area.selectionEnd,'end');area.dispatchEvent(new Event('input',{bubbles:true}));area.focus()}
 add('✎ Visual',()=>visualEditor(area))
 add('Tabla',()=>{const n=Math.min(10,Math.max(1,+prompt('Columnas','3')||3)),r=Math.min(50,Math.max(1,+prompt('Filas','2')||2));put('\n|'+' Campo |'.repeat(n)+'\n|'+' --- |'.repeat(n)+'\n'+('|'+' Valor |'.repeat(n)+'\n').repeat(r))})
 add('Código',()=>{let lang=prompt('Python, C++, Arduino, Verilog, MATLAB, LaTeX…','python');if(lang!==null)put('\n```'+lang+'\n'+(area.value.slice(area.selectionStart,area.selectionEnd)||'// Código')+'\n```\n')})
 add('Diagrama',()=>put('\n```mermaid\nflowchart TD\n A[Entrada] --> B[Controlador]\n B --> C[Planta]\n```\n'))
 add('Simular',()=>put('\n```control\n1 1\n```\n'))
 add('Desplegable',()=>{const title=prompt('Título','Más información');if(title)put('[fold:'+title.replaceAll(']','')+']'+(area.value.slice(area.selectionStart,area.selectionEnd)||'Contenido')+'[/fold]')})
 add('Galería',()=>put('\n[gallery]'+area.value.slice(area.selectionStart,area.selectionEnd)+'[/gallery]\n'))
 add('Nota al pie',()=>{const id=(f.elements.refs.value.trim().split('\n').filter(Boolean).length+1);const note=prompt('Texto de la nota');if(note){f.elements.refs.value+=(f.elements.refs.value?'\n':'')+note;put('[^'+id+']')}})
 add('Enlace',()=>{const u=prompt('Enlace HTTPS');if(https(u))put('['+(area.value.slice(area.selectionStart,area.selectionEnd)||'Enlace')+']('+u+')')})
 const saveBtn=f.querySelector('button.btn:not([type])')
 saveBtn.insertAdjacentHTML('beforebegin',groupX('Etiquetas, ficha y referencias',
 input('tags','Etiquetas separadas por comas',(p.tags||[]).join(', '))+checkBox('pinned','Fijar en portada',p.pinned)+opts('state','Estado del proyecto',optsState,p.state)+input('score','Nota de 0 a 10',p.score,'number','min=0 max=10 step=0.5')+input('whenNote','Fecha del diario',p.whenNote,'date')+box('refs','Notas y bibliografía · una por línea',p.refs)+input('files','Adjuntar PDF, ZIP, TXT, INO, V o PY','','file','multiple accept=".pdf,.zip,.txt,.ino,.v,.py"')+'<div id=filesNow></div>')+
 groupX('Programar publicación',input('schedule','Hora local del PC','','datetime-local')+'<small>Inicia Programar.cmd después de guardar en cola.</small><button type=button id=queueBtn>Guardar en cola</button>')+
 '<div class=row><button type=button id=draftBtn>Guardar borrador</button><small id=draftMsg></small></div>')
 const listFiles=()=>{$('#filesNow').innerHTML=f.attach.map((a,j)=>'<button type=button data-f="'+j+'">'+esc(a.name)+' ×</button>').join('')}
 listFiles();$('#filesNow').onclick=e=>{if(e.target.dataset.f!==undefined){f.attach.splice(+e.target.dataset.f,1);listFiles();debounce()}}
 f.elements.files.onchange=async e=>{f.inert=true;try{for(const file of e.target.files)f.attach.push({name:file.name,src:await asset(file)});e.target.value='';listFiles();debounce()}catch(err){alert(err.message)}finally{f.inert=false}}
 const assemble=()=>{const d=Object.fromEntries(new FormData(f));return {...p,...extraFields(f,d),category:d.category,title:d.title,artist:d.artist,sub:d.branch,text:d.text,link:d.link,media:f.assets,img:f.tempImg||p.img||''}}
 f.elements.image.addEventListener('change',async e=>{const file=e.target.files[0];if(!file)return
 try{const pic=await createImageBitmap(file),c=document.createElement('canvas'),k=Math.min(1,900/Math.max(pic.width,pic.height));c.width=pic.width*k;c.height=pic.height*k;c.getContext('2d').drawImage(pic,0,0,c.width,c.height);pic.close();f.tempImg=c.toDataURL('image/jpeg',.8);debounce()}catch{}})
 let timer
 const status=$('#draftMsg')
 const persist=async()=>{if(f.saved)return;try{await privateCall('store',{group:'drafts',id:f.draftId,entry:assemble()});status.textContent='Borrador local · '+new Date().toLocaleTimeString('es-CL')}catch{status.textContent='No se pudo guardar el borrador'}}
 function debounce(){clearTimeout(timer);f.dirty=true;timer=setTimeout(persist,1100)}
 f.addEventListener('input',debounce);f.addEventListener('click',e=>{if(e.target.closest('button[type=button]'))debounce()})
 f.persist=persist;$('#draftBtn').onclick=persist
 f.finish=()=>{clearTimeout(timer);f.saved=true;privateCall('remove',{group:'drafts',id:f.draftId}).catch(()=>{})}
 modal.addEventListener('close',()=>{clearTimeout(timer);if(f.dirty&&!f.saved)persist()},{once:true})
 $('#queueBtn').onclick=async()=>{
 if(!f.reportValidity())return
 const when=new Date(f.elements.schedule.value)
 if(!(when>Date.now()))return alert('Elige una fecha futura.')
 const entry=assemble();delete entry._key;if(entry.category!=='Música')entry.artist='';entry.date=new Date().toLocaleDateString('es-CL')
 await privateCall('store',{group:'queue',entry,when:when.toISOString()});f.finish();modal.close();alert('Entrada en cola. Abre Programar.cmd para activar la publicación.')
 }
}
function extraFields(f,d){
 return {tags:unique(lines(String(d.tags||'').replaceAll(',','\n')).map(t=>t.replace(/^#/,''))),pinned:!!d.pinned,state:d.state,score:d.score,refs:d.refs,whenNote:d.whenNote,attachments:f.attach}
}
function enrichPost(){
 const p=posts.find(v=>v.slug===current),story=$('.story');if(!story||!p)return
 const prose=story.querySelector('.prose'),hs=[...prose.querySelectorAll('h3')]
 enhance(prose,true)
 const facts=[Math.max(1,Math.ceil(p.text.split(/\s+/).length/220))+' min de lectura',p.state,p.whenNote,p.score!==''&&p.score!=null?p.score+'/10':''].filter(Boolean).join(' · ')
 prose.insertAdjacentHTML('beforebegin','<p><small>'+esc(facts)+'</small></p><div id=tagBox></div>')
 for(const t of p.tags||[]){let b=document.createElement('button');b.textContent='#'+t;b.onclick=()=>runSearch('#'+t);$('#tagBox').append(b)}
 if(hs.length>1){const d=document.createElement('details');d.className='xgroup';d.innerHTML='<summary>Contenido</summary>'
 hs.forEach((h,i)=>{const b=document.createElement('button');b.textContent=(i+1)+'. '+h.textContent;b.onclick=()=>h.scrollIntoView({behavior:'smooth'});d.append(b)});prose.before(d)}
 const related=posts.filter(x=>x!==p&&(category(x)===category(p)||x.tags?.some(t=>p.tags?.includes(t)))).slice(0,4)
 prose.insertAdjacentHTML('afterend',(p.refs?'<h3>Notas y referencias</h3><ol>'+lines(p.refs).map(n=>'<li>'+esc(n)+'</li>').join('')+'</ol>':'')+
 (p.attachments||[]).map(f=>'<p><a download="'+esc(f.name)+'" href="'+esc(f.src)+'">↓ '+esc(f.name)+'</a></p>').join('')+
 '<div class="row noPrint"><button id=shareX>Compartir</button><button onclick="window.print()">Imprimir / PDF</button></div>')
 $('#shareX').onclick=async()=>{try{if(navigator.share&&!author)await navigator.share({title:p.title,url:location.href});else await copyURL($('#shareX'))}catch{}}
 story.insertAdjacentHTML('beforeend',(related.length?'<h3>También en el blog</h3>'+related.map(r=>'<p>'+postLink(r)+'</p>').join(''):'')+'<div id=reactBox></div><div id=giscusBox></div>')
 if(!author){comments(p.slug);reactions(p.slug)}
}
function mintCards(notes,edit=false){
 return '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,205px),1fr));gap:16px;padding:10px 4px">'+notes.map((n,i)=>'<div style="position:relative;background:'+['#dbf6e6','#fff3c5','#ffe1ec','#e2e5ff'][i%4]+';color:#273b38;border:1px solid #536964;padding:18px 14px 14px;box-shadow:3px 3px #53696455;overflow-wrap:anywhere"><span aria-hidden=true style="position:absolute;top:-6px;left:37%;width:26%;height:13px;background:#f6efd7cd;border:1px dashed #9989;transform:rotate(-4deg)"></span><b>♡ '+esc(n.who)+'</b><div style="white-space:pre-wrap;margin:10px 0">'+esc(n.text)+'</div><small>'+esc(n.date)+'</small>'+(n.reply?'<hr><div style="white-space:pre-wrap">↳ '+esc(n.reply)+'</div>':'')+(edit?'<p><button type=button data-edit="'+i+'">Editar</button> <button type=button data-del="'+i+'">Quitar</button></p>':'')+'</div>').join('')+'</div>'
}
function mintFields(){
 return '<label>Apodo (opcional)<input name=nick maxlength=40 placeholder="Anónimo" style="display:block;width:100%"></label><label>Tu notita<textarea name=body required maxlength=500 rows=4 placeholder="Te recomiendo escuchar…" style="display:block;width:100%"></textarea></label>'
}
function guestbook(){
 feed.classList.remove('cards');heading.textContent='✎ Libro de visitas'
 document.title='Libro de visitas · '+theme.name
 const notes=X.mintNotes||[],mail=X.noteMail
 feed.innerHTML='<div class="pad story"><a href="./">← Inicio</a><h2>Déjame una notita ♡</h2><p>Escribe y mándamela por chat'+(mail?' o correo':'')+'. Si me la envías, podré publicarla aquí con tu apodo. Evita datos privados.</p><form id=mintWrite>'+mintFields()+'<div id=mintFaces></div><p><button class=btn value=copy>Copiar para chat</button> '+(navigator.share?'<button class=btn value=share>Compartir…</button> ':'')+(mail?'<button class=btn value=mail>Abrir correo</button>':'')+'</p><div role=status></div></form><h3>El muro de notitas</h3>'+(notes.length?mintCards(notes):'<p>Aún queda todo el muro para ti (＾▽＾)</p>')+(X.repo&&X.repoId&&X.cat&&X.catId?'<details id=mintOld><summary>Libro anterior · GitHub</summary><div id=giscusBox></div></details>':'')+'</div>'
 const f=$('#mintWrite'),msg=f.elements.body,status=f.querySelector('[role=status]')
 for(const face of ['(＾▽＾)','♡','♪','(づ｡◕‿‿◕｡)づ']){
  const b=document.createElement('button')
  b.type='button';b.textContent=face
  b.onclick=()=>{if(msg.value.length+face.length<=500)msg.setRangeText(face,msg.selectionStart,msg.selectionEnd,'end');msg.focus()}
  $('#mintFaces').append(b)
 }
 f.onsubmit=async e=>{
  e.preventDefault()
  if(!msg.value.trim()){status.textContent='Escribe algo antes de continuar.';return}
  const text='♡ Notita de '+(f.elements.nick.value.trim()||'Anónimo')+'\n'+msg.value.trim()
  const mode=e.submitter?.value
  status.textContent=''
  if(mode==='mail'){
   status.textContent='Pulsa Enviar en tu aplicación de correo. Si no se abre, usa Copiar para chat.'
   location.href='mailto:'+encodeURIComponent(mail).replace('%40','@')+'?subject=Notita%20para%20el%20blog&body='+encodeURIComponent(text)
   return
  }
  if(mode==='share'){
   try{await navigator.share({text});status.textContent='La notita aparecerá cuando la publique.'}catch{status.textContent='Puedes volver a compartir o copiar la notita.'}
   return
  }
  try{await navigator.clipboard.writeText(text);status.textContent='¡Copiada! Ahora pégala en nuestro chat y envíamela.'}
  catch{status.textContent='Copia este texto y envíamelo por chat.';const a=document.createElement('textarea');a.readOnly=true;a.value=text;status.append(a);a.select()}
 }
 const old=$('#mintOld')
 if(old)old.ontoggle=()=>{if(old.open&&old.isConnected){old.ontoggle=null;comments('libro-de-visitas')}}
}
function mintNotesPanel(){
 if(!author)return
 const notes=X.mintNotes||[]
 show('♡ Notitas','<form id=mintPrefs><label>Correo público para recibir notas (opcional)<input type=email name=mail value="'+esc(X.noteMail||'')+'"></label><button class=btn>Activar libro y guardar correo</button></form><hr><p>Pega la notita completa en el mensaje. Revisa el apodo y el texto antes de guardar. Ejecuta Publicar.cmd para actualizar la web.</p><form id=mintAdd>'+mintFields()+'<label>Tu respuesta (opcional)<textarea name=reply maxlength=500></textarea></label><button class=btn>Guardar notita</button> <button type=reset>Limpiar</button></form><div id=mintManage>'+mintCards(notes,true)+'</div>')
 const f=$('#mintAdd'),prefs=$('#mintPrefs'),fields=f.elements
 let idx=-1
 const save=async patch=>{
  const next={...X,...patch,widgets:unique([...(X.widgets||extrasDefault),'guest'])}
  content.inert=true
  try{await storeSection('extras',next);location.reload()}catch(e){alert(e.message)}finally{content.inert=false}
 }
 prefs.onsubmit=e=>{e.preventDefault();save({noteMail:prefs.elements.mail.value.trim()})}
 f.onreset=()=>{idx=-1}
 fields.body.onpaste=e=>{
  const m=e.clipboardData?.getData('text/plain').trim().match(/^♡ Notita de (.{1,40})\r?\n([\s\S]+)$/)
  if(m){e.preventDefault();fields.nick.value=m[1];fields.body.value=m[2]}
 }
 f.onsubmit=e=>{
  e.preventDefault()
  const text=fields.body.value.trim()
  if(!text||text.length>500)return alert('Usa entre 1 y 500 caracteres.')
  const n={who:fields.nick.value.trim()||'Anónimo',text,reply:fields.reply.value.trim(),date:notes[idx]?.date||new Date().toLocaleDateString('es-CL')}
  const list=notes.slice()
  if(idx<0)list.unshift(n);else list[idx]=n
  save({mintNotes:list})
 }
 $('#mintManage').onclick=e=>{
  const d=e.target.dataset
  if(d.del!==undefined&&confirm('¿Quitar esta nota del muro?'))save({mintNotes:notes.filter((_,i)=>i!==Number(d.del))})
  if(d.edit!==undefined){
   idx=Number(d.edit);const n=notes[idx]
   fields.nick.value=n.who;fields.body.value=n.text;fields.reply.value=n.reply;fields.body.focus()
  }
 }
}
function comments(term){
 const dest=$('#giscusBox')
 if(!dest)return
 const book=term==='libro-de-visitas'
 const fields=['repo','repoId','cat','catId'].map(k=>String(X[k]||'').trim())
 const [repo,repoId,category,categoryId]=fields
 if(fields.some(v=>!v)){
  if(author)dest.textContent='Falta completar Giscus en Panel → Apariencia y widgets → Servicios opcionales.'
  else if(book)dest.textContent='El libro de visitas aún no está configurado.'
  return
 }
 if(author){
  dest.textContent='Vista local. Los cuatro campos de Giscus están completos. Abre el sitio publicado para ver los mensajes y escribir.'
  return
 }
 const status=document.createElement('p'),mount=document.createElement('div')
 status.setAttribute('role','status');status.textContent='Cargando Giscus…'
 mount.className='giscus';dest.append(status,mount)
 function failed(){
  if(!dest.isConnected)return
  status.hidden=false
  status.textContent='Giscus no respondió. Revisa tu conexión y los permisos del bloqueador de contenido para giscus.app. '
  const retry=document.createElement('button')
  retry.type='button';retry.textContent='Reintentar';retry.onclick=()=>location.reload()
  status.append(retry)
  if(/^[a-z0-9_.-]+\/[a-z0-9_.-]+$/i.test(repo)){
   const link=document.createElement('a')
   link.href='https://github.com/'+repo+'/discussions';link.textContent='Discusiones en GitHub ↗';link.target='_blank';link.rel='noopener';status.append(link)
  }
 }
 const script=document.createElement('script')
 script.src='https://giscus.app/client.js';script.async=true;script.crossOrigin='anonymous'
 Object.assign(script.dataset,{repo,repoId,category,categoryId,mapping:'specific',term,strict:'1',reactionsEnabled:'1',inputPosition:'top',theme:'preferred_color_scheme',lang:'es'})
 const timer=setTimeout(failed,15000)
 const watch=new MutationObserver(()=>{
  const frame=mount.querySelector('iframe')
  if(frame){watch.disconnect();clearTimeout(timer);status.hidden=true}
 })
 watch.observe(mount,{childList:true,subtree:true})
 script.onerror=()=>{watch.disconnect();clearTimeout(timer);failed()}
 mount.append(script)
}
async function worker(action,values={}){
 const r=await fetch(X.api.replace(/\/$/,'')+'/'+action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(values)})
 if(!r.ok)throw Error('Servicio no disponible')
 return r.json()
}
async function voting(node,id,choices){
 if(!node||!https(X.api)||!choices.length)return
 const storage='mintVote:'+id
 async function update(pick){
 const result=await worker('vote',{id,pick})
 if(pick!=null)localStorage.setItem(storage,'1')
 node.innerHTML=''
 choices.forEach((v,i)=>{const btn=document.createElement('button');btn.textContent=v+' · '+(result[i]||0);btn.disabled=!!localStorage.getItem(storage)||author
 btn.onclick=async()=>{node.querySelectorAll('button').forEach(b=>b.disabled=true);try{await update(i)}catch{node.textContent='Error al votar.'}};node.append(btn)})
 }
 try{await update(null)}catch{node.textContent='No se pudieron cargar los votos.'}
}
function reactions(slug){voting($('#reactBox'),'post.'+slug,['(♡‿♡)','(≧▽≦)','(╥﹏╥)','(⌐■_■)'])}
function services(){
 const git=$('#gitBox')
 if(git)fetch('https://api.github.com/users/'+encodeURIComponent(X.github)+'/repos?sort=updated&per_page=5').then(r=>r.json()).then(arr=>{for(const v of arr)git.innerHTML+='<p>'+outLink(v.html_url,v.name)+'</p>'}).catch(()=>{})
 if(!https(X.api))return
 const l=$('#lastBox')
 if(l){
 const recent=async()=>{try{const tracks=await worker('last',{name:X.last})
 l.innerHTML=tracks.map(t=>'<p><small>'+esc(t.now?'▶ Escuchando ahora':t.date)+'</small><br>'+outLink(t.url,t.name)+'<br>'+esc(t.artist)+'</p>').join('')||'Aún no hay pistas.'}catch{l.textContent='Last.fm no disponible.'}}
 recent();setInterval(()=>{if(!document.hidden)recent()},120000)
 }
 const c=$('#counter')
 if(c)worker('visits',{view:!author}).then(v=>c.innerHTML='<b>'+String(v.total).padStart(7,'0')+'</b><br><small>'+v.today+' hoy · UTC</small>').catch(()=>c.textContent='Sin conexión.')
 voting($('#pollBox'),'poll.'+X.poll+'|'+X.answers,lines(X.answers).slice(0,10))
}
function albumFields(a){
 const f=$('#content form')
 f.elements.note.parentElement.insertAdjacentHTML('beforebegin',groupX('Colección, puntuación y créditos',
 opts('ownership','Estado',['Favorito','Lo tengo','Escuchado','Por comprar'],a.ownership)+input('rating','Nota de 0 a 10',a.rating,'number','min=0 max=10 step=0.5')+input('genre','Género',a.genre)+input('label','Sello discográfico',a.label)+box('credits','Músicos y producción',a.credits)+input('listened','Fecha de escucha',a.listened,'date')+input('audioTitle','Título exacto de pista para el tocadiscos',a.audioTitle)))
}
function albumData(d){return Object.fromEntries(['ownership','rating','genre','label','credits','listened','audioTitle'].map(k=>[k,d[k]||'']))}
function turntable(){
 const s=songs[idx],disc=$('.player .disc')
 const cover=albums.find(a=>s&&a.audioTitle&&norm(a.audioTitle)===norm(s.title))?.cover
 disc.innerHTML=cover?'<img src="'+esc(cover)+'" alt="">':''
 disc.title='Reproducir o pausar'
}
