// The fine stonework of Asgard: hoods and tracery on windows, sills, brackets under the eaves, turned balusters, ridge ornaments.
// Kits note where a piece belongs while they build; here each kind is one small shape drawn many times, and only near the viewer.
import * as T from 'three';
import {Kit,m,c,PI} from './asgard-kit.js';
const tor=(r,t,x,y,z,arc=PI*2,a0=0,s=5,n=14)=>[new T.TorusGeometry(r,t,s,n,arc),new T.Matrix4().makeRotationZ(a0).setPosition(x,y,z)];
const mk=f=>()=>{const b=new Kit();f(b);return b.geo()};
export const SHAPE={
 // measured in widths of the opening, y 0 where the round top begins
 hood:mk(b=>{b.add(...tor(.665,.045,0,0,.05,PI,0,6,18),c.stone,m.marble);b.add(...tor(.60,.018,0,0,.085,PI,0,4,18),c.gold,m.cast,.9);for(const s of[-1,1]){b.box(s*.665-.075,-.14,0,s*.665+.075,.02,.14,c.stone,m.marble,0,'');b.box(s*.665-.095,-.02,0,s*.665+.095,.025,.16,c.gold,m.cast,.9,'');b.taper(s*.665,.05,.07,.05,.02,.02,-.14,-.27,c.stone,m.marble)}
  /* keystone with a boss */b.quad([-.055,.53,.13],[.055,.53,.13],[.095,.80,.16],[-.095,.80,.16],c.stone,m.marble);b.quad([.055,.53,.13],[.055,.53,0],[.095,.80,0],[.095,.80,.16],c.stone,m.marble);b.quad([-.055,.53,0],[-.055,.53,.13],[-.095,.80,.16],[-.095,.80,0],c.stone,m.marble);b.quad([-.095,.80,.16],[.095,.80,.16],[.095,.80,0],[-.095,.80,0],c.stone,m.marble);b.ball(0,.68,.15,.045,.045,.03,c.gold,m.cast,.9,8,5)}),
 tracery:mk(b=>{for(const s of[-1,1]){b.add(...tor(.235,.022,s*.245,.0,.03,PI,0,4,9),c.stone,m.marble);b.ball(s*.245,.235,.035,.028,.028,.02,c.gold,m.cast,.9,6,4)}b.add(...tor(.135,.022,0,.325,.03,PI*2,0,4,14),c.stone,m.marble);for(let i=0;i<4;i++){const a=i*PI/2+PI/4;b.beam([0,.325,.03],[Math.cos(a)*.13,.325+Math.sin(a)*.13,.03],.024,c.gold,m.cast,.9)}b.ball(0,.325,.04,.035,.035,.025,c.teal,m.teal,1.3,7,5)}),
 mullion:mk(b=>{b.box(-.022,0,.0,.022,1,.055,c.stone,m.marble,0,'b')}),
 sill:mk(b=>{b.box(-.70,-.09,0,.70,0,.17,c.stone,m.marble,0,'');b.box(-.67,-.12,0,.67,-.09,.13,c.gold,m.cast,.8,'');for(const s of[-1,1]){b.box(s*.50-.055,-.27,0,s*.50+.055,-.12,.075,c.stone,m.marble,0,'');b.box(s*.50-.055,-.20,0,s*.50+.055,-.12,.125,c.stone,m.marble,0,'')}}),
 // a bracket, half a metre high, its top at y 0
 corbel:mk(b=>{b.box(-.12,-.13,0,.12,0,.44,c.stone,m.marble,0,'');b.box(-.10,-.27,0,.10,-.13,.29,c.stone,m.marble,0,'');b.box(-.08,-.43,0,.08,-.27,.14,c.stone,m.marble,0,'');b.box(-.135,-.045,.40,.135,-.0,.47,c.gold,m.cast,.9,'')}),
 baluster:mk(b=>b.lathe(0,0,[[.10,0],[.10,.06],[.062,.10],[.085,.20],[.098,.28],[.080,.38],[.056,.50],[.064,.56],[.058,.60],[.095,.66],[.095,.72]],8,c.stone,m.marble)),
 // along the ridges: a leaf between two curls
 fleur:mk(b=>{b.taper(0,0,.05,.05,.09,.02,0,.26,c.gold,m.cast,.9);b.taper(0,0,.09,.02,.0,.0,.26,.62,c.gold,m.cast,.95);for(const s of[-1,1])b.tube([[0,.10,0],[s*.16,.20,0],[s*.24,.34,0],[s*.17,.40,0]],[.032,.016],4,c.gold,m.cast,.9,5)}),
 // a carved shield for bare walls, 1 m across
 shield:mk(b=>{b.add(new T.CylinderGeometry(.5,.54,.10,22).rotateX(PI/2),new T.Matrix4().makeTranslation(0,0,.05),c.stone,m.marble);b.add(...tor(.46,.045,0,0,.10,PI*2,0,5,24),c.gold,m.cast,.9);b.add(...tor(.20,.028,0,0,.11,PI*2,0,5,16),c.gold,m.cast,.9);b.ball(0,0,.10,.13,.13,.09,c.gold,m.cast,.95,12,7);for(let i=0;i<6;i++){const a=i*PI/3,p=(r,t)=>[Math.cos(a+t)*r,Math.sin(a+t)*r,.115];b.tube([p(.20,0),p(.30,.25),p(.40,.10),p(.42,-.25)],[.026,.012],4,c.gold,m.cast,.9,6)}})};
/** how near a piece must be to be drawn */
export const NEAR={hood:95,tracery:95,mullion:95,sill:80,corbel:85,baluster:48,fleur:120,shield:90};
