import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import '../web/engine.js';
import '../web/lessons.js';

// Run the real application/controller with the real interpreter. The DOM stub
// keeps this regression focused on what reaches both map renderers and their
// accessible descriptions, without depending on Phaser's graphics runtime.
class Element {
 constructor(tag='div'){this.tagName=tag.toUpperCase();this.children=[];this.listeners=new Map();this.dataset={};this.style={};this.value='';this.checked=false;this.hidden=false;this.offsetTop=0;this._text='';this.classes=new Set();this.classList={add:n=>this.classes.add(n),remove:n=>this.classes.delete(n),contains:n=>this.classes.has(n)};}
 set textContent(text){this._text=String(text);this.children=[];}
 get textContent(){return this._text+this.children.map(c=>c.textContent).join('');}
 append(...nodes){for(const value of nodes){const child=typeof value==='string'?new Text(value):value;if(child.fragment)this.append(...child.children);else{child.parentElement=this;this.children.push(child);}}}
 replaceChildren(...nodes){this._text='';this.children=[];this.append(...nodes);}
 setAttribute(name,value){this[name]=String(value);}
 addEventListener(name,listener){this.listeners.set(name,listener);}
 querySelector(selector){return this.querySelectorAll(selector)[0]??null;}
 querySelectorAll(selector){const all=this.children.flatMap(c=>[c,...c.querySelectorAll('*')]);return all.filter(c=>selector==='*'||selector==='input'&&c.tagName==='INPUT'||selector==='input:checked'&&c.tagName==='INPUT'&&c.checked||selector==='.active'&&c.classList.contains('active'));}
 focus(){}
 click(){this.listeners.get('click')?.({target:this});}
}
class Text extends Element{constructor(text){super('#text');this._text=text;}}
const nodes=new Map(),get=id=>{if(!nodes.has(id))nodes.set(id,new Element());return nodes.get(id);};
let choose,latest;
const document={getElementById:get,body:new Element('body'),createElement:tag=>new Element(tag),createTextNode:text=>new Text(text),createDocumentFragment:()=>Object.assign(new Element(),{fragment:true})};
const noOp=()=>{};
const context=vm.createContext({
 JavaCourse,RobotJava,document,location:{hash:'#m01'},history:{replaceState:noOp},
 AtlasAdventure:{init(fn){choose=fn;},world(state){latest=state;},route:noOp,view:noOp,celebrate:noOp,navigate:noOp},
 AdventureUI:{init:noOp,update:noOp,focusPlayback:noOp,showResult:noOp},
 AdventureAudio:{observe:noOp,result:noOp},ExpeditionWorld:{setMission:noOp,celebrate:noOp},
 ExpeditionCampaign:{reward:()=>null},GameHub:{init:noOp,update:noOp,show:noOp},
 MiaubitAccount:{ready:Promise.resolve(),canPlay:false,user:null,owner:()=> 'guest',storage:()=>null,report:noOp},
 MiaubitProgressCache:{write:()=>false},
 matchMedia:()=>({matches:false}),setTimeout:()=>1,clearTimeout:noOp,setInterval:()=>1,clearInterval:noOp,
 window:{addEventListener:noOp},console,
});
vm.runInContext(await readFile('web/app.js','utf8'),context,{filename:'web/app.js'});
const targets=state=>JSON.parse(JSON.stringify(state.world.targets));
let predicted=0;
for(const mission of JavaCourse.levels){
 choose(mission,false);
 const initial=RobotJava.execute('',mission.initial).initial;
 const expectedTargets=targets(initial);
 if(mission.mode!=='predict'){
  assert.deepEqual(targets(latest),expectedTargets,mission.id+' keeps the objectives of editable/order missions');
  continue;
 }
 predicted++;
 assert.deepEqual(targets(latest),[],mission.id+' hides destination before choosing');
 assert.deepEqual(latest.objects,initial.objects,mission.id+' preserves initial actors and orientation');
 assert.deepEqual(latest.world.boxes,initial.world.boxes,mission.id+' preserves boxes');
 assert.deepEqual(latest.world.chargers,initial.world.chargers,mission.id+' preserves charging stations');
 get('run-button').click();
 assert.deepEqual(targets(latest),[],mission.id+' does not reveal when no prediction was chosen');
 assert.equal(get('mission-view').dataset.playback,'idle');
 const choice=get('answers').querySelectorAll('input')[mission.answer];
 choice.checked=true;choice.listeners.get('change')({target:choice});
 assert.deepEqual(targets(latest),[],mission.id+' choosing an answer does not reveal the destination');
 let steps=0;
 do{get('step-button').click();assert(++steps<1202,mission.id+' finishes within the interpreter limit');}while(get('mission-view').dataset.playback!=='finished');
 assert.deepEqual(targets(latest),expectedTargets,mission.id+' can show destinations after checking');
 assert.equal(get('feedback-title').textContent,'Misión resuelta',mission.id+' still executes and grades against the real world');
 assert.deepEqual(mission.initial.targets??[],expectedTargets,mission.id+' never mutates the actual mission objectives');
 get('retry-button').click();
 assert.equal(get('mission-view').dataset.playback,'idle');
 assert.deepEqual(targets(latest),[],mission.id+' hides destinations again after retry');
 assert.equal(choice.checked,true,mission.id+' keeps the player’s selected prediction');
}
assert.equal(predicted,27);
console.log('PASS: all 90 initial worlds, 27 prediction/execute/retry flows, hidden destination hints and unchanged game rules.');
