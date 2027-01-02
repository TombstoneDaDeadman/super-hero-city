// Atlas's opening: every number to tune and every word that is said. opening.js plays it.
// Lengths in metres, times in seconds, speeds in metres a second.
export const TUNE={
 /* the getaway */run:21/* on the open road */,corner:.52/* share of it that is left in a bend */,
 /* Atlas behind them */start:[36,11]/* how far behind, how high */,near:30/* this close and they have seen him */,hp:13/* the beam takes 5 of it each second */,
 /* where the police wait, on Tidewater Avenue above 8th Street, and how near is near enough */spot:[-427,349],reach:14,
 door:4.6};
export const SAY={
 /* the bank: they come in like customers */
 plan:['Driver','Nice and easy. Five minutes, in and out.'],
 next:['Teller','Good morning! Who’s next, please?'],
 deposit:['Teller','Good morning, sir. Making a deposit?'],
 withdraw:['Robber','No, ma’am. A withdrawal.'],
 down:['Robber','Everybody on the ground! NOW!'],
 hero:['Robber','Stay down and nobody gets hurt! Nobody plays hero today!'],
 guard:['Robber','Easy, old man. I’ll take that.'],
 drawers:['Robber','The drawers! All of them! Everything in the bag!'],
 vault:['Robber','Now the vault. Open it.'],
 lock:['Bank manager','Please. It takes a minute. There is a lock on a timer.'],
 ten:['Robber','You have ten seconds.'],
 rich:['Robber','Well, would you look at that.'],
 take:['Robber','Don’t count it! Just take it!'],
 alarm:['Robber','The alarm! Somebody hit the alarm!'],
 bag:['Robber','That’s it, they’re full! Go, go, go!'],
 getin:['Driver','Come on, come on! Get in!'],
 laugh1:['Robber','Did you see their faces? HA! Did you SEE them?'],
 laugh2:['Driver','We’re rich! We are so rich!'],
 crash:['Police radio','Two cars out on Beacon! We’re all right, we’re all right! Somebody stay with them!'],
 free:['Driver','Ha ha! Look at that! Who’s going to stop us now?'],
 shadow:['Robber','Hey. What was that?'],
 atlas:['Atlas','Good afternoon, gentlemen. Pull over, please.'],
 shoot:['Robber','It’s Atlas! Shoot him! SHOOT HIM!'],
 bounce:['Robber','They just bounce off! He didn’t even blink!'],
 stopped:['Atlas','Stay in the car. I’ll carry you from here.'],
 lifted:['Driver','Put us down! Put us DOWN!'],
 careful:['Atlas','Careful. There are people in there.'],
 radio:['Police radio','Atlas, we have Tidewater closed off above 8th Street. Bring them to us.'],
 officer:['Police officer','Nice catch. We’ll take them from here.'],
 sidekick:['Woman in the crowd','Elastic Man sure picked himself a good sidekick!'],
 bristle:['Atlas','Sidekick.'],
 thanks:['Atlas','Thank you. Thank you all. And thank these officers. Have a safe evening, everyone.'],
 chimney:['Atlas','Wait. That chimney. I know that chimney.'],
 home:['Atlas','This is the old neighborhood.'],
 door:['Atlas','You’re still standing.']};
export const GOAL={
 catch:'Catch up with the getaway car',blast:'Burn the engine: hold the eye beams on the car',lift:'Lift the car',carry:'Carry the car to the police',put:'Put the car down in front of the officers',fly:'Fly to the old warehouse'};
/* the hints name the buttons: on the keyboard, on a controller, on a touch screen */
export const HOW={
 catch:['W flies where you look. Hold Shift to go faster','The left stick flies where you look. Click it to go faster','The left thumb flies where you look'],
 blast:['Look at the car and hold the left mouse button','Look at the car and hold R2','Look at the car and hold Fire'],
 lift:['Come down next to it and press E','Come down next to it and press Triangle','Come down next to it and use the hands button'],
 carry:['You can fly with it. Follow the light','You can fly with it. Follow the light','You can fly with it. Follow the light'],
 put:['Press E to put it down. C sinks lower','Press Triangle to put it down. Circle sinks lower','Use the hands button to put it down'],
 fly:['Land in front of the door. C sinks lower','Land in front of the door. Circle sinks lower','Land in front of the door']};
