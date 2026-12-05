'use strict';
(() => {
const $=id=>document.getElementById(id),{levels,chapters,grade}=JavaCourse;
const names={predict:'Leer y predecir',order:'Ordenar instrucciones',fix:'Encontrar y corregir',write:'Programar',project:'Proyecto'};
const completed=new Set(),drafts=new Map(),arrangements=new Map(),predictions=new Map();
let current=levels.find(m=>m.id===location.hash.slice(1))??levels[(Math.min(9,Math.max(1,Number(location.hash.match(/^#map-(\d+)$/)?.[1])||1))-1)*10],result=null,cursor=-1,timer=null,hintCount=0,touched=false;
let saveTimer=null,saving=false,revision=0,savedRevision=0,shownCode=null;
let progressOwner=null;
const resumeChapter=!/^#(?:m\d{2}|map-\d+|logros|mission-title|journey-title|achievements-title)$/.test(location.hash);
const collectionEntry=location.hash==='#logros';

function node(tag,text,className){const el=document.createElement(tag);if(text!==undefined)el.textContent=text;if(className)el.className=className;return el;}
function setPlayback(state){
 const idle=state==='idle',running=state==='running',finished=state==='finished';
 $('mission-view').dataset.playback=state;
 $('run-button').hidden=running||finished;
 $('run-button').textContent=idle?'Ejecutar':'Continuar';
 $('pause-button').hidden=!running;
 $('step-button').hidden=running||finished;
 $('reset-button').hidden=idle||finished;
 $('result-shortcut').hidden=!finished;
 $('playback-trace').hidden=idle;
 if(idle)$('achievement-toast').hidden=true;
}
function stop(){
 if(!timer)return;
 clearInterval(timer);timer=null;setPlayback('paused');
}
function chunks(){if(!arrangements.has(current.id))arrangements.set(current.id,JavaCourse.orderStart(current).map(text=>({text})));return arrangements.get(current.id);}
function source(){return current.mode==='predict'?current.code:current.mode==='order'?chunks().map(c=>c.text).join('\n'):$('code-editor').value;}
function highlight(code){const span=node('span');const regex=/(\/\/.*|"(?:\\.|[^"\\])*"|\b(?:class|interface|extends|implements|private|public|static|new|this|super|int|double|boolean|String|void|return|if|else|for|while|break|continue|true|false|null)\b|\b\d+(?:\.\d+)?\b|\b[A-Za-z_]\w*(?=\s*\())/g;let from=0;for(const match of code.matchAll(regex)){span.append(document.createTextNode(code.slice(from,match.index)));const token=match[0];span.append(node('span',token,token.startsWith('//')?'tok-comment':token.startsWith('"')?'tok-string':/^\d/.test(token)?'tok-number':code.slice(match.index+token.length).match(/^\s*\(/)?'tok-method':'tok-keyword'));from=match.index+token.length;}span.append(document.createTextNode(code.slice(from)));return span;}
function showCode(text,line=0){
 const display=$('code-display');
 if(shownCode!==text){shownCode=text;const fragment=document.createDocumentFragment();text.split('\n').forEach((text,i)=>{const row=node('div',undefined,'code-line');row.append(node('span',String(i+1),'line-number'));const code=node('code');code.append(highlight(text));row.append(code);fragment.append(row);});display.replaceChildren(fragment);}
 display.querySelector('.active')?.classList.remove('active');const active=display.children[line-1];if(active){active.classList.add('active');display.scrollTop=Math.max(0,active.offsetTop-display.offsetTop-100);}
}
function editing(){const editable=['fix','write','project'].includes(current.mode);$('code-editor').hidden=!editable||!!result;$('parsons').hidden=current.mode!=='order'||!!result;$('code-display').hidden=(editable&&!result)||(current.mode==='order'&&!result);$('restore-code').hidden=current.mode==='predict';if(current.mode==='order'&&!result)renderParsons();if(current.mode==='predict'||result)showCode(result?.source??source(),result&&cursor>=0?result.trace[cursor]?.line:0);}
function renderParsons(){const list=chunks();$('parsons').replaceChildren();list.forEach((chunk,i)=>{const row=node('div',undefined,'parsons-row'),buttons=node('div',undefined,'parsons-buttons');for(const [symbol,direction,label] of [['↑',-1,'Subir'],['↓',1,'Bajar']]){const button=node('button',symbol);button.type='button';button.setAttribute('aria-label',`${label} bloque ${i+1}`);button.disabled=i+direction<0||i+direction>=list.length;button.addEventListener('click',()=>{[list[i],list[i+direction]]=[list[i+direction],list[i]];renderParsons();$('parsons').children[i+direction].querySelector(`[aria-label^="${label}"]`)?.focus();});buttons.append(button);}row.append(node('code',chunk.text),buttons);$('parsons').append(row);});}
function renderRoute(announce=false){AtlasAdventure.route(current,completed);AdventureUI.update(current,completed);GameHub.update(current,completed,{announce});}
function renderState(state,snap=false){
 if(!state)return;
 // A destination is part of the answer in prediction challenges. Mask only
 // the visual snapshot so execution, grading and delivery rules keep it.
 const visible=current.mode==='predict'&&!result?{...state,world:{...state.world,targets:[]}}:state;
 AtlasAdventure.world(visible,snap);AdventureAudio.observe(state,snap);
 $('object-state').replaceChildren();for(const object of state.objects){const card=node('div',undefined,'object-card');card.append(node('strong',`${object.robot?.name??object.cls} · #${object.id}`));if(object.robot){const r=object.robot;card.append(node('span',`(${r.x}, ${r.y}) · energía ${r.energy} · carga ${r.cargo} · entregas ${r.delivered}`));}for(const [name,v] of Object.entries(object.fields))card.append(node('div',`${name}: ${v.text}`));if(object.items)card.append(node('span','['+object.items.join(', ')+']'));$('object-state').append(card);}
 $('variable-state').replaceChildren();for(const [name,v] of Object.entries(state.vars))$('variable-state').append(node('span',`${v.type} ${name} = ${v.text}`,'variable'));$('call-stack').textContent='Pila: '+state.stack.join(' → ');$('console-output').textContent=state.output.length?state.output.join('\n'):'Sin mensajes de consola.';$('output-count').textContent=`${state.output.length} mensajes`;
}
function renderLearningGuide(){const guide=JavaCourse.guideFor(current);$('learning-title').textContent=guide.title;$('learning-definition').textContent=guide.definition;$('learning-application').textContent=guide.application;const list=$('learning-vocabulary');list.replaceChildren();if(!guide.notes.length){list.append(node('dd','Lee el objetivo, observa el ejemplo y sigue cada línea paso a paso.'));return;}for(const item of guide.notes){const term=node('dt'),explanation=node('dd');term.append(node('code',item.term));explanation.textContent=item.text;list.append(term,explanation);}}
function reference(){const root=$('reference-content');root.replaceChildren(node('p',chapters[current.chapter].reference));const dl=node('dl');for(const [command,meaning] of [['robot.este() / oeste() / norte() / sur()','Mueve una casilla y consume 1 energía; no cambia la orientación.'],['avanzar() / girarDerecha() / girarIzquierda()','Avanza hacia donde mira. Los giros cambian orientación sin mover.'],['recoger() / dejar() / recargar()','Recoge una caja de la casilla, deja una de su carga o recarga a 20 en una estación.'],['getX() / getY() / getEnergia() / getCarga() / getEntregas()','Consultan el estado sin modificarlo. getNombre() devuelve String.'],['puedeAvanzar() / hayCaja()','Sensores boolean. puedeAvanzar() comprueba el frente y la energía.'],['System.out.println(valor)','Imprime un valor. Puedes abrir la consola bajo el mapa.']]){const dt=node('dt');dt.append(node('code',command));dl.append(dt,node('dd',meaning));}root.append(node('p','Vista didáctica: las instrucciones pertenecen a jugar(Robot robot). Las clases y los métodos auxiliares se muestran junto a ellas; al descargar Mision.java se colocan en su ubicación Java correspondiente y se incluye main().'),dl,node('p','Alcance: intérprete educativo del subconjunto usado aquí. No admite Java completo, bibliotecas externas, sobrecarga ni excepciones Java. Cada bucle tiene un límite de 160 vueltas y cada prueba de 1200 pasos.'));}
function select(m,manual=false,enter=manual){
 if(['fix','write','project'].includes(current.mode)&&$('code-editor').value)drafts.set(current.id,$('code-editor').value);
 stop();current=m;ExpeditionWorld.setMission(m);result=null;cursor=-1;hintCount=0;if(manual){touched=true;history.replaceState(null,'',enter?'#'+m.id:'#map-'+(m.chapter+1));queueSave();}
 $('chapter-label').textContent=`Capítulo ${m.chapter+1} · ${chapters[m.chapter].title} · Misión ${m.number}/90`;
 $('mission-title').textContent=m.title;$('mode-label').textContent=names[m.mode];
 $('mission-goal').textContent=m.goal;
 $('task-title').textContent=m.question;
 $('starter-guide').hidden=m.id!=='m01';
 $('editor-context').textContent=m.chapter>=5?'Clases + jugar()':m.chapter===4?'Métodos + jugar()':'Dentro de jugar()';$('code-editor').value=drafts.get(m.id)??m.code;$('answers').replaceChildren();$('answers').hidden=m.mode!=='predict';$('answers').disabled=false;m.choices.forEach((choice,i)=>{const label=node('label',undefined,'answer'),input=node('input');input.type='radio';input.name='prediction';input.value=String(i);input.checked=predictions.get(m.id)===i;input.addEventListener('change',()=>{predictions.set(m.id,i);$('task-help').hidden=true;});label.append(input,node('span',choice));$('answers').append(label);});
 $('explain-task').hidden=!['predict','project'].includes(m.mode);$('explain-task').open=false;$('reasoning').value='';
 $('feedback').hidden=true;$('hint-text').hidden=true;$('task-help').hidden=true;
 $('restore-code').disabled=false;$('world-status').textContent='Estado inicial';
 $('trace-text').textContent='';$('trace-counter').textContent='';setPlayback('idle');
 renderState(RobotJava.execute('',m.initial).initial,true);editing();renderLearningGuide();reference();renderRoute();$('java-context').textContent='javac Mision.java\njava Mision\n\nIncluye main(), tus clases, los métodos auxiliares y la API Robot.\nRequiere un JDK instalado.';if(manual)AtlasAdventure.view(enter?'mission':'map',enter);
}
function start(){
 if(result)return true;if(current.mode==='predict'&&!predictions.has(current.id)){$('task-help').hidden=false;$('task-help').textContent='Elige una respuesta para probar tu predicción.';$('answers').querySelector('input')?.focus();return false;}
 const code=source();result={...RobotJava.execute(code,current.initial),source:code};cursor=-1;$('answers').disabled=true;$('restore-code').disabled=true;editing();setPlayback('paused');renderState(result.initial??RobotJava.execute('',current.initial).initial,true);return true;
}
function nextStep(){if(!start())return;if(cursor+1<result.trace.length){cursor++;const event=result.trace[cursor];renderState(event);showCode(result.source,event.line);$('trace-text').textContent=`Línea ${event.line}: ${event.message}`;$('trace-counter').textContent=`Paso ${cursor+1} de ${result.trace.length}`;$('world-status').textContent='Ejecutando';}if(cursor+1>=result.trace.length)finish();}
function finish(){
 stop();setPlayback('finished');$('restore-code').disabled=false;$('world-status').textContent=result.error?'Prueba interrumpida':'Programa terminado';const valid=grade(current,result,result.source),correct=current.mode!=='predict'||predictions.get(current.id)===current.answer,success=valid&&correct;
 $('feedback').hidden=false;$('feedback').className='feedback'+(success?'':' error');$('feedback-title').textContent=success?'Misión resuelta':result.error?'El programa necesita un ajuste':!correct?'Compara tu predicción':'El objetivo todavía no se cumple';
 $('feedback-text').textContent=result.error?`Línea ${result.error.line}: ${result.error.message}`:success?current.explanation:!correct?'La ejecución muestra un resultado distinto al que elegiste. Sigue los cambios y vuelve a intentarlo.':`Resultado actual: ${summary(result.final)}. Objetivo: ${current.goal}`;
 $('feedback-extra').replaceChildren();if(success&&$('reasoning').value.trim())$('feedback-extra').append(node('p','Tu explicación: '+$('reasoning').value.trim()));if(success&&current.number===90)$('feedback-extra').append(node('p',completed.size>=89?'¡Completaste el recorrido! Descarga y ejecuta el proyecto final en Java.':'Completaste la misión final. Puedes volver a las misiones pendientes.'));
 AtlasAdventure.celebrate(success);$('next-button').hidden=!success||current.number===90;if(success){completed.add(current.id);renderRoute(true);const reward=ExpeditionCampaign.reward(current.id,completed);if(reward)$('feedback-extra').append(node('p',reward,'story-reward'));queueSave(true);}AdventureAudio.result(success);ExpeditionWorld.celebrate(success);if(result.error){showCode(result.source,result.error.line);$('trace-text').textContent='Error en línea '+result.error.line+': '+result.error.message;}if(!matchMedia('(max-width:850px)').matches)AdventureUI.showResult();
 else $('result-shortcut').focus({preventScroll:true});
}
function summary(s){if(!s)return 'sin estado válido';return s.objects.filter(o=>o.robot).map(o=>`${o.robot.name} (${o.robot.x}, ${o.robot.y}), carga ${o.robot.cargo}, entregas ${o.robot.delivered}`).join('; ')+(s.output.length?'; consola: '+s.output.join(' / '):'');}
function reset(){
 stop();result=null;cursor=-1;setPlayback('idle');
 $('feedback').hidden=true;$('task-help').hidden=true;$('restore-code').disabled=false;$('answers').disabled=false;
 $('world-status').textContent='Estado inicial';renderState(RobotJava.execute('',current.initial).initial,true);editing();
}
function focusTask(){
 const target=current.mode==='predict'?($('answers').querySelector('input:checked')??$('answers').querySelector('input')):current.mode==='order'?$('parsons').querySelector('button:not(:disabled)'):$('code-editor');
 target?.focus();
}
function saveMessage(text){$('save-status').textContent=text;MiaubitAccount.report(text);}
function backupProgress(){if(!progressOwner)return false;return MiaubitProgressCache.write(MiaubitAccount.storage(),progressOwner,{completed:[...completed],lastMission:current.id,pending:revision>savedRevision});}
function queueSave(immediate=false){revision++;backupProgress();saveMessage('Cambios pendientes de guardar…');clearTimeout(saveTimer);if(immediate)flushSave();else saveTimer=setTimeout(flushSave,400);}
async function flushSave(){
 if(saving)return;saving=true;$('save-retry').hidden=true;
 try{
  await MiaubitAccount.ready;progressOwner=MiaubitAccount.owner();
  if(!MiaubitAccount.user){backupProgress();saveMessage('Modo invitado: avance solo en esta pestaña. Entra antes de empezar para guardarlo en línea.');return;}
  while(savedRevision<revision){
   const version=revision,body={mission:current.id,completed:[...completed]};backupProgress();saveMessage('Guardando en tu cuenta…');
   const response=await MiaubitAccount.request('/api/progress',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body),keepalive:true});
   if(!response.ok)throw Object.assign(new Error('Save failed'),{status:response.status});
   const data=await response.json();if(!data.saved)throw new Error('Save not confirmed');savedRevision=version;backupProgress();
  }
  saveMessage('Avance guardado en tu cuenta.');
 }catch(error){
  const backed=backupProgress();saveMessage(error.status===401?'Tu sesión terminó. Entra de nuevo para sincronizar tu avance.':backed?'Sin conexión. Tu avance está respaldado en este dispositivo y pendiente de sincronizar.':'No pudimos guardar. Mantén esta pestaña abierta y vuelve a intentarlo.');$('save-retry').hidden=false;
 }finally{saving=false;}
}
async function loadProgress(){
 try{
  await MiaubitAccount.ready;if(!MiaubitAccount.canPlay)return;progressOwner=MiaubitAccount.owner();
  const cache=MiaubitProgressCache.read(MiaubitAccount.storage(),progressOwner);
  for(const id of cache.completed)completed.add(id);
  if(cache.pending&&revision===savedRevision)revision++;
  let data=cache;
  if(MiaubitAccount.user){
   const response=await MiaubitAccount.request('/api/progress',{signal:AbortSignal.timeout(7000)});
   if(!response.ok)throw Object.assign(new Error('Load failed'),{status:response.status});
   const remote=await response.json();if(!Array.isArray(remote.completed))throw new Error('Invalid progress');
   data=MiaubitProgressCache.merge(remote,cache);for(const id of data.completed)completed.add(id);
  }
  if(!touched&&(resumeChapter||collectionEntry)){
   const last=levels.find(m=>m.id===data.lastMission);if(last)select(last);
   if(resumeChapter)history.replaceState(null,'','#map-'+(current.chapter+1));
   else if(document.body.dataset.view==='achievements')GameHub.show('achievements','#map-'+(current.chapter+1));
  }
  backupProgress();renderRoute();
  if(!MiaubitAccount.user)saveMessage('Modo invitado: avance solo en esta pestaña. Entra antes de empezar para guardarlo en línea.');
  else if(revision>savedRevision)await flushSave();else saveMessage('Avance sincronizado con tu cuenta.');
 }catch(error){renderRoute();saveMessage(error.status===401?'Tu sesión terminó. Entra de nuevo para recuperar tu avance.':'No pudimos cargar el avance en línea. Conservamos el respaldo de esta cuenta en este dispositivo.');$('save-retry').hidden=false;}
 finally{document.body.dataset.progressReady='true';}
}
$('pause-button').addEventListener('click',()=>{stop();$('run-button').focus({preventScroll:true});});
$('step-button').addEventListener('click',()=>{
 touched=true;if(!start())return;AdventureUI.focusPlayback();nextStep();
});
$('run-button').addEventListener('click',()=>{
 touched=true;if(timer||!start())return;
 AdventureUI.focusPlayback();nextStep();
 if($('mission-view').dataset.playback==='finished')return;
 timer=setInterval(nextStep,matchMedia('(prefers-reduced-motion: reduce)').matches?100:460);
 setPlayback('running');$('pause-button').focus({preventScroll:true});
});
for(const id of ['reset-button','retry-button'])$(id).addEventListener('click',()=>{reset();focusTask();});
$('next-button').addEventListener('click',()=>select(levels[current.number],true));
$('restore-code').addEventListener('click',()=>{drafts.delete(current.id);arrangements.delete(current.id);$('code-editor').value=current.code;reset();});$('hint-button').addEventListener('click',()=>{$('hint-text').hidden=false;$('hint-text').textContent=`Pista ${Math.min(++hintCount,current.hints.length)}: ${current.hints[Math.min(hintCount-1,current.hints.length-1)]}`;});
$('code-editor').addEventListener('input',()=>drafts.set(current.id,$('code-editor').value));
$('code-editor').addEventListener('keydown',event=>{
 if(event.key==='Escape'){
  event.stopPropagation();$('program-heading').focus();return;
 }
 if(event.key==='Tab'&&!event.shiftKey){
  event.preventDefault();const editor=event.target;
  editor.setRangeText('  ',editor.selectionStart,editor.selectionEnd,'end');
  drafts.set(current.id,editor.value);
 }
});
$('save-retry').addEventListener('click',async()=>{await loadProgress();if(revision>savedRevision)await flushSave();});
window.addEventListener('pagehide',()=>{backupProgress();if(revision>savedRevision&&MiaubitAccount.user)flushSave();});
window.addEventListener('online',()=>{if(revision>savedRevision)flushSave();});
$('download-java').addEventListener('click',()=>{try{const text=JavaExport.exportJava(current,source()),url=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'})),link=node('a');link.href=url;link.download='Mision.java';document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),10000);$('java-context').textContent='Mision.java generado con tu código actual.\n\njavac Mision.java\njava Mision\n\nLa API Robot está incluida; no necesita bibliotecas adicionales.';}catch(error){$('java-context').textContent='Corrige primero la sintaxis para generar el archivo: '+error.message;}});
GameHub.init(hash=>AtlasAdventure.navigate(hash));AdventureUI.init();AtlasAdventure.init((mission,enter)=>select(mission,true,enter),stop);select(current);loadProgress();
})();
