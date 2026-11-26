'use strict';
// Visual presentation only. Mission rules, Java execution and saving remain in app.js.
(() => {
  const $ = id => document.getElementById(id);
  const {levels, chapters} = JavaCourse;
  const worlds = AtlasWorlds;
  const missionsByChapter=chapters.map((_,index)=>levels.filter(m=>m.chapter===index));
  const modes = {predict:'Leer y predecir', order:'Ordenar instrucciones', fix:'Encontrar y corregir', write:'Programar', project:'Proyecto'};
  let current, completed, choose, pause, badgeTimer, regionIndex = -1;
  function el(tag, text, className) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (className) node.className = className;
    return node;
  }
  function view(name, focus = false) {
    const previous=document.body.dataset.view,returnHash=previous==='mission'&&current?'#'+current.id:previous==='map'&&current?'#map-'+(current.chapter+1):previous==='achievements'?null:'#home';
    $('route').hidden = name !== 'map';
    $('mission-view').hidden = name !== 'mission';
    $('home-view').hidden=name!=='home';$('achievements-view').hidden=name!=='achievements';
    document.body.dataset.view = name;
    globalThis.AdventureAudio?.setActive(name==='mission');
    ChapterLandscapes.setVisible(name==='map');
    $('route-toggle').setAttribute('aria-expanded', String(name === 'map'));
    $('achievements-nav').setAttribute('aria-expanded',String(name==='achievements'));
    const heading={home:'home-title',achievements:'achievements-title',map:'journey-title',mission:'mission-title'}[name];
    document.querySelector('.skip-link').href = '#'+heading;
    GameHub.show(name,returnHash);
    if (focus) $(heading).focus({preventScroll:true});
    if(previous!==name||focus)window.scrollTo({top:0, behavior:'instant'});
    if(name==='mission') requestAnimationFrame(()=>{if(document.body.dataset.view==='mission')globalThis.ExpeditionWorld?.setActive(true);});
    else globalThis.ExpeditionWorld?.setActive(false);
  }
  function openMap() {
    pause();
    history.replaceState(null, '', '#map-' + (current.chapter + 1));
    view('map', true);
  }
  function navigate(hash){pause();if(location.hash===hash)handleRoute();else location.hash=hash;}
  function handleRoute(){
    if(['#home-title','#achievements-title','#journey-title','#mission-title'].includes(location.hash))return;
    pause();
    const mission=levels.find(m=>'#'+m.id===location.hash),chapterIndex=Number(location.hash.match(/^#map-(\d+)$/)?.[1])-1;
    if(mission){if(current?.id===mission.id)view('mission',true);else choose(mission,true);}
    else if(chapterIndex>=0&&chapterIndex<chapters.length){if(current?.chapter===chapterIndex)view('map',true);else chapter(chapterIndex);}
    else if(location.hash==='#logros')view('achievements',true);
    else{if(location.hash&&location.hash!=='#home')history.replaceState(null,'','#home');view('home',true);}
  }
  function chapter(index) {
    const missions = missionsByChapter[index];
    choose(missions.find(m => !completed.has(m.id)) ?? missions[0], false);
    $('chapters').querySelector(`[data-chapter="${index}"]`)?.focus({preventScroll:true});
  }
  function route(mission, finished) {
    current = mission;
    completed = finished;
    const region = worlds[current.chapter], points = region.points,changed=regionIndex!==current.chapter;
    if (changed) {
      regionIndex = current.chapter;
      document.body.dataset.region = region.id;
      document.body.style.setProperty('--region-accent', region.accent);
      ChapterLandscapes.setRegion(current.chapter);
      $('map-description').textContent = region.description;
    }
    if(!$('chapters').children.length)chapters.forEach((c, i) => {
      const missions = missionsByChapter[i];
      const button = el('button', undefined, 'chapter-button' + (i === current.chapter ? ' active' : ''));
      button.type = 'button';
      button.dataset.chapter = i;
      button.dataset.poo = String(i === 5 || i === 6);
      button.style.setProperty('--chapter-accent', worlds[i].accent);
      button.title = worlds[i].title;
      button.setAttribute('aria-pressed', String(i === current.chapter));
      button.setAttribute('aria-label', `Capítulo ${i+1}: ${c.title}, ${missions.filter(m => completed.has(m.id)).length} de 10 completadas`);
      const label = el('span', c.title, 'chapter-name');
      label.append(el('span', `${missions.filter(m => completed.has(m.id)).length} / 10`, 'chapter-count'));
      button.append(el('span', String(i+1).padStart(2,'0'), 'chapter-number'), label);
      button.addEventListener('click', () => chapter(i));
      $('chapters').append(button);
    });
    [...$('chapters').children].forEach((button,i)=>{
      const count=missionsByChapter[i].filter(m=>completed.has(m.id)).length;
      button.classList.toggle('active',i===current.chapter);button.setAttribute('aria-pressed',String(i===current.chapter));
      button.setAttribute('aria-label',`Capítulo ${i+1}: ${chapters[i].title}, ${count} de 10 completadas`);
      button.querySelector('.chapter-count').textContent=`${count} / 10`;
    });
    const missions = missionsByChapter[current.chapter];
    $('map-title').textContent = region.title;
    $('map-kicker').textContent = `CAPÍTULO ${String(current.chapter+1).padStart(2,'0')} · ${chapters[current.chapter].title.toUpperCase()}`;
    $('map-progress').textContent = `${missions.filter(m => completed.has(m.id)).length} de 10 misiones completadas`;
    $('map-stage').dataset.biome = current.chapter;
    if(changed){
    $('map-path').replaceChildren();
    for (let i = 1; i < points.length; i++) {
      const [x1, y1] = points[i-1], [x2, y2] = points[i];
      for (const cls of ['path-border', 'path-line' + (completed.has(missions[i-1].id) && completed.has(missions[i].id) ? ' done' : '')]) {
        const path = document.createElementNS('http://www.w3.org/2000/svg','path');
        path.setAttribute('d', `M ${x1} ${y1} L ${x2} ${y2}`);
        path.setAttribute('class', cls);
        $('map-path').append(path);
      }
    }
    $('map-nodes').replaceChildren();
    missions.forEach((m, i) => {
      const done = completed.has(m.id), selected = current.id === m.id;
      const button = el('button', undefined, 'map-node' + (done ? ' completed' : '') + (selected ? ' selected' : '') + (m.mode === 'project' ? ' project' : ''));
      button.type = 'button';
      button.dataset.mission = m.id;
      button.dataset.labelAbove = String(points[i][1] >= 74);
      button.dataset.labelEdge = points[i][0] < 20 ? 'left' : points[i][0] > 80 ? 'right' : '';
      button.style.left = points[i][0] + '%';
      button.style.top = points[i][1] + '%';
      button.setAttribute('aria-pressed', String(selected));
      button.setAttribute('aria-label', `Misión ${m.number}: ${m.title}${done ? ', completada' : ''}${m.mode === 'project' ? ', proyecto' : ''}`);
      button.append(el('span', done ? '✓' : m.mode === 'project' ? '✦' : String(m.number).padStart(2,'0')), el('span', m.title, 'node-label'));
      button.addEventListener('click', () => {
        choose(m, false);
        if(matchMedia('(max-width:850px)').matches){
          $('quest-title').focus({preventScroll:true});
          document.querySelector('.quest-card').scrollIntoView({block:'start',behavior:'instant'});
        }else button.focus({preventScroll:true});
      });
      $('map-nodes').append(button);
    });
    }
    [...$('map-path').children].forEach((path,i)=>{if(i%2){const previous=missions[(i-1)/2],next=missions[(i+1)/2];path.classList.toggle('done',completed.has(previous.id)&&completed.has(next.id));}});
    [...$('map-nodes').children].forEach((button,i)=>{
      const m=missions[i],done=completed.has(m.id);button.classList.toggle('selected',m.id===current.id);button.classList.toggle('completed',done);
      button.setAttribute('aria-pressed',String(m.id===current.id));button.setAttribute('aria-label',`Misión ${m.number}: ${m.title}${done?', completada':''}${m.mode==='project'?', proyecto':''}`);
      button.firstElementChild.textContent=done?'✓':m.mode==='project'?'✦':String(m.number).padStart(2,'0');
    });
    $('quest-kicker').textContent = `MISIÓN ${String(current.number).padStart(2,'0')} / 90`;
    $('quest-title').textContent = current.title;
    $('quest-mode').textContent = modes[current.mode];
    $('quest-description').textContent = current.description;
    $('quest-goal').textContent = current.goal;
    $('quest-completed').hidden = !completed.has(current.id);
    $('enter-mission').textContent = completed.has(current.id) ? 'Repetir misión' : 'Entrar a la misión';
    $('previous-chapter').disabled = current.chapter === 0;
    $('next-chapter').disabled = current.chapter === chapters.length-1;
    $('completed-total').textContent = `${completed.size} / 90`;
    $('course-progress').value = completed.size;
    $('progress-label').textContent = `${completed.size} misiones completadas`;
    $('world-heading').textContent = region.title;
  }
  function world(state, snap = false) {
    if (snap) {
      clearTimeout(badgeTimer);
      $('mission-badge').hidden = true;
    }
    const robots = state.objects.filter(o => o.robot);
    if(!$('world-grid').children.length){const fragment=document.createDocumentFragment();for(let i=0;i<30;i++){const cell=el('span');cell.setAttribute('role','listitem');fragment.append(cell);}$('world-grid').append(fragment);}
    for (let y = 0; y < 5; y++) for (let x = 0; x < 6; x++) {
      const occupants = robots.filter(o => o.robot.x === x && o.robot.y === y);
      const box = state.world.boxes.find(b => b[0] === x && b[1] === y && b[2] > 0);
      const wall = state.world.walls.some(w => w[0] === x && w[1] === y);
      const target = state.world.targets.some(t => t[0] === x && t[1] === y);
      const charger = state.world.chargers.some(c => c[0] === x && c[1] === y);
      const details = [`Casilla (${x}, ${y})`, wall?'obstáculo':'', target?'destino':'', charger?'estación de recarga':'', box?`${box[2]} caja${box[2]===1?'':'s'}`:'', ...occupants.map(o => `${o.robot.name}, mirando ${['este','sur','oeste','norte'][o.robot.dir]}`)].filter(Boolean).join(' · ');
      const cell=$('world-grid').children[y*6+x];if(cell.textContent!==details)cell.textContent=details;
    }
    globalThis.ExpeditionWorld?.setState(state,snap);
    const atlas = robots.find(o => o.robot.name === 'Miaubit')?.robot ?? robots[0]?.robot;
    $('hud-energy').textContent = atlas?.energy ?? '—';
    $('hud-cargo').textContent = atlas?.cargo ?? '—';
    $('hud-delivered').textContent = atlas?.delivered ?? '—';
  }
  function celebrate(success) {
    clearTimeout(badgeTimer);
    $('mission-badge').hidden = true;
    if (success) badgeTimer = setTimeout(() => {
      $('mission-badge').hidden = false;
      badgeTimer = setTimeout(() => { $('mission-badge').hidden = true; }, 1800);
    }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 380);
  }
  function init(onChoose, onPause) {
    choose = onChoose; pause = onPause;
    ChapterLandscapes.init();
    $('enter-mission').addEventListener('click', () => choose(current, true));
    $('route-toggle').addEventListener('click', openMap);
    $('feedback-map').addEventListener('click', openMap);
    $('brand-home').addEventListener('click', event => { event.preventDefault(); navigate('#home'); });
    $('previous-chapter').addEventListener('click', () => chapter(current.chapter-1));
    $('next-chapter').addEventListener('click', () => chapter(current.chapter+1));
    document.addEventListener('atlas:tile-inspect',event=>{$('world-status').textContent=event.detail.summary;});
    window.addEventListener('keydown', event => { if(event.key!=='Escape')return;if(document.body.dataset.view==='mission')openMap();else if(document.body.dataset.view==='achievements')$('achievements-back').click(); });
    window.addEventListener('hashchange',handleRoute);
    const chapterIndex=Number(location.hash.match(/^#map-(\d+)$/)?.[1])-1;
    view(levels.some(m=>'#'+m.id===location.hash)?'mission':chapterIndex>=0&&chapterIndex<chapters.length?'map':location.hash==='#logros'?'achievements':'home');
  }
  globalThis.AtlasAdventure = {init, route, world, view, celebrate,navigate};
})();
