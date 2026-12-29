// The five minutes on the bridge: every number to tune and every word that is said. bridge.js plays them.
// Lengths in metres, times in seconds.
export const TUNE={
 start:470,west:440,east:572,tear:583,
 troopers:{n:6,hp:5,at:492},drones:{n:2,hp:3,rate:3.6,dmg:7},more:{n:4,hp:5},
 skirmish:{n:6,atOnce:4,hp:16},hunters:{n:2,hp:15},late:{n:4,hp:10},
 beast:{size:1.5,run:15,ram:21,reach:7.2/* its length in front of it */,bite:2.2,float:1.9/* how deep it lies in the water */,back:.42/* it comes back when this much of the big one is left */,again:26},barb:{speed:30,slow:.4,load:30,charge:40},
 support:{first:1.2,second:1.7,save:35},
 brute:{H:22,hp:250,guard:56,stagger:4.6,through:.42/* share of the damage that gets past the guard */,open:1.3,phase2:.52,quick:.86,merge:{hp:14,guard:16}},
 deck:{max:100,over:1.8,back:2.6,miss:{slam:11,charge:9,sweep:5,swing:7,stomp:0,claw:0},safe:11,saved:4},
 reserve:40/* charge of the Field after a knockout */};
export const SAY={
 start:['Dispatch','Atlas, the Bridge Street span. People are trapped on it, and something has torn open past the first tower.'],
 men:['Atlas','Six of you. All right.'],
 drones:['Atlas','And toys. Of course there are toys.'],
 clear1:['Atlas','Bridge is yours, people. Walk, don\'t run.'],
 tear:['Dispatch','Atlas, the tear is opening. Something is coming through.'],
 beast:['Road worker','It\'s hurt! Look at its head! That thing is running for its life!'],
 easy:['Atlas','Easy, big fella. You came to the right man. Get behind me.'],
 horns:['Atlas','So you\'re the ones hunting it. Not on my bridge.'],
 barb:['Atlas','It never hurt anybody. You throw that at me.'],
 leap:['Atlas','Into the river? Smart. That\'s one less thing to worry about.'],
 back:['Road worker','In the water! It\'s coming back! THE LIZARD IS COMING BACK!'],
 even:['Atlas','Ha! Now we\'re even, big fella. Hold on to that leg!'],
 worker1:['Road worker','Atlas! The hanger\'s going! Get under it!'],
 brace1:['Atlas','I have it. I have it under control, just keep your people'],
 drop:['Road worker','Not there! You\'re lifting the wrong side! Here, the hanger, HERE!'],
 brace2:['Atlas','Show me. Here?'],
 level:['Road worker','There. That\'s it. She\'s level. Now you have it.'],
 thanks:['Atlas','You were right. Stay close, I\'ll need you to be right again.'],
 ash:['Road worker','The ash is moving. Atlas, the ash is MOVING.'],
 giant:['Atlas','They were never six. They were pieces.'],
 guard:['Atlas','It covers up. Heavy hits, cars, anything I can lift.'],
 rail:['Road worker','It\'s tearing up the median!'],
 more:['Atlas','They want to climb into it. Keep them apart.'],
 merged:['Road worker','It\'s getting bigger!'],
 deck:['Road worker','She won\'t take much more. Get it off my span!'],
 lost:['Road worker','She\'s going! Everybody off!'],
 win:['Atlas','Stay down. Please stay down.'],
 refuse:['Atlas','Thank you, big fella. Go on. The river\'s yours.'],
 shelter:['Road worker','I\'m taking my people to the shelter at Beacon and 12th. That one can look after itself.'],
 next:['Dispatch','Atlas, that was one tear. We are counting more of them.']};
export const GOAL={men:'Fight the troopers. Send the last one through the others',air:'Drones overhead. Burn them, throw a car, or fly up',horns:'Protect the wounded lizard from its hunters',rest:'Bring down the hunters',bite:'The lizard has it by the leg. Everything you have',brace:'Hold brace and take it on the Field',release:'Let the force go into them',up:'Get to the failing support',hold:'Hold brace under the deck',other:'Wrong side. Get to the hanger',hold2:'Hold brace here',giant:'Break its guard: heavy blows, cars, a perfect brace',open:'It is open. Everything you have',late:'Stop them before they melt into it',club:'It is swinging the median. Brace, or stay out of reach'};
export const UPGRADES=[['wide','Wider landing impact','The dive and the release reach half as far again.'],['air','Extra aerial follow-up','After an uppercut he goes up after them for one more hit.']];
export const KEYS=[['melee','Combo. Hold for a heavy blow that breaks guard'],['aim','Hold to brace. Raise it late for a perfect one'],['a3','Let the stored force go'],['dive','In the air: dive onto them'],['fire','Eye beams, or throw'],['tri','Pick up or put down'],['jump','Jump, again to fly']];
