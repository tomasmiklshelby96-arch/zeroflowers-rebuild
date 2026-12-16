import test from 'node:test';
import assert from 'node:assert/strict';
import {referenceHeroFor} from '../src/content.js';
const media=(id)=>({id,path:'/media/'+id+'.webp',alt:id,approved:true,permission:'fixture only'});
const sample=()=>({media:[media('base'),media('winter')],home:{referenceHero:{approved:true,permission:'fixture only',media:'base',heading:['Line 1','Line 2'],subtitle:'Caption',baselineAccepted:true,winterApproved:true,winterMedia:'winter'}}});
test('unapproved hero and old demo fallback are not rendered',()=>{assert.equal(referenceHeroFor({home:{heroMedia:'base'},media:[media('base')]}),null);const d=sample();d.home.referenceHero.approved=false;assert.equal(referenceHeroFor(d),null)});
test('hero requires approved image and two nonempty lines',()=>{const d=sample();d.media[0].approved=false;assert.equal(referenceHeroFor(d),null);d.media[0].approved=true;d.home.referenceHero.heading=['Only one'];assert.equal(referenceHeroFor(d),null)});
test('default hero uses base image even after winter approval',()=>{const d=sample();assert.equal(referenceHeroFor(d).media.id,'base');assert.equal(referenceHeroFor(d).winter,false)});
test('winter mode requires accepted baseline and approved winter image',()=>{const d=sample();assert.equal(referenceHeroFor(d,true).media.id,'winter');d.home.referenceHero.baselineAccepted=false;assert.equal(referenceHeroFor(d,true).media.id,'base');d.home.referenceHero.baselineAccepted=true;d.media[1].approved=false;assert.equal(referenceHeroFor(d,true).winter,false)});

test('verified remote reference is allowed only after explicit approval',()=>{const d=sample();const c=d.home.referenceHero;delete c.media;c.referenceImageUrl='https://zeroflowers.ru/hero-winter-2475.jpg';assert.equal(referenceHeroFor(d).media.referenceRemote,true);c.approved=false;assert.equal(referenceHeroFor(d),null);c.approved=true;c.referenceImageUrl='https://example.com/hero.jpg';assert.equal(referenceHeroFor(d),null)});
