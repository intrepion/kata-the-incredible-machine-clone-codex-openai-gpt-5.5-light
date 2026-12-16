import test from 'node:test';
import assert from 'node:assert/strict';
import {AudioSynth} from '../../../src/audio.ts';

test('synth reuses one context, schedules envelopes and respects reduced motion',()=>{
 const played=[];
 let contexts=0,reduced=true;
 class Audio {
  currentTime=2;destination={};
  constructor(){contexts++;}
  createOscillator(){
   return {
    frequency:{},
    connect(gain){return {connect(destination){assert.ok(gain.gain);assert.ok(destination);}};},
    start(at){played.push({frequency:this.frequency.value,type:this.type,at});},
    stop(at){played.at(-1).stop=at;},
   };
  }
  createGain(){return {gain:{setValueAtTime(){},exponentialRampToValueAtTime(){}}};}
 }
 globalThis.window={matchMedia:()=>({matches:reduced})};
 globalThis.AudioContext=Audio;
 const synth=new AudioSynth();
 synth.play('click');assert.equal(contexts,0);
 reduced=false;
 synth.play('collision');synth.play('success');
 assert.equal(contexts,1);
 assert.deepEqual(played,[
   {frequency:260,type:'square',at:2,stop:2.18},
   {frequency:880,type:'sine',at:2,stop:2.18},
 ]);
});
