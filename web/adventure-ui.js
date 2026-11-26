'use strict';
(() => {
 const $=id=>document.getElementById(id);
 let currentRegion=null,nextMission;
 function update(mission,completed){
  const region=ExpeditionCampaign.chapter(mission.chapter),beat=ExpeditionCampaign.mission(mission.id),state=ExpeditionCampaign.derive(mission.chapter,completed);currentRegion=region;
  nextMission=region.ids.find(id=>!completed.has(id));
  document.body.style.setProperty('--adventure-dark',region.palette[1]);document.body.style.setProperty('--adventure-ground',region.palette[0]);
  $('camera-mode').hidden=false;
  $('story-title').textContent=state.complete?region.restored:region.quest;
  $('story-mission').textContent=beat.title;$('story-description').textContent=beat.story;
  $('story-counter').textContent=`${state.count} / ${state.total} ${region.unit}`;
  $('story-progress').setAttribute('aria-label',`Misiones de ${region.title}`);
  $('story-progress').replaceChildren(...region.ids.map((id,index)=>{const mark=document.createElement('span');const done=completed.has(id);mark.className=done?'lit':'';mark.textContent=done?'✦':String(index+1);mark.setAttribute('aria-label',`Misión ${mission.chapter*10+index+1}${done?' completada':' pendiente'}`);return mark;}));
  $('continue-region').hidden=!state.complete;
  $('continue-region').textContent=region.index===8?'Ver mi recorrido →':`Viajar a ${ExpeditionCampaign.chapter(region.index+1).title} →`;
  $('campaign-teaser-title').textContent=region.quest;$('campaign-teaser-description').textContent=region.brief;
  $('campaign-start').hidden=!nextMission||nextMission===mission.id;
  if(nextMission)$('campaign-start').textContent=`Continuar en la misión ${Number(nextMission.slice(1))}`;
  $('quest-description').textContent=beat.story;
  globalThis.ExpeditionWorld?.setProgress(state);
 }
 function init(){
  $('result-shortcut').addEventListener('click',showResult);
  $('jump-program').addEventListener('click',()=>jumpTo('program-heading'));
  $('jump-world').addEventListener('click',()=>jumpTo('world-heading'));
  $('camera-mode').addEventListener('click',()=>{$('camera-mode').textContent=ExpeditionWorld.cycleCamera();});
  $('continue-region').addEventListener('click',()=>{location.hash='#map-'+Math.min(9,currentRegion.index+2);});
  $('campaign-start').addEventListener('click',()=>{if(nextMission)location.hash='#'+nextMission;});
  AdventureAudio.init();
 }
 function focusPlayback(){if(window.innerWidth<=850&&document.body.dataset.view==='mission')document.querySelector('.world-panel').scrollIntoView({block:'start',behavior:'instant'});}
 function jumpTo(id){
  const heading=$(id);heading.focus({preventScroll:true});heading.scrollIntoView({block:'start',behavior:'instant'});
 }
 function showResult(){
  $('result-shortcut').hidden=true;jumpTo('feedback-title');
 }
 globalThis.AdventureUI={init,update,focusPlayback,showResult};
})();
