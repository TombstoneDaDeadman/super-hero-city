# Super Hero City • adaptive score review

This branch uses the 15 supplied masters unchanged. Triune’s two Heroic Ascension tracks stay in the city rotation. Enter the city and press U to cycle music levels. Compare using the same level on both builds.

## Playtest route

1. Walk in Brickhaven for 01. Stay in free roam to hear the sequence 01, Heroic Ascension 1, 01, Heroic Ascension 2. Brief interruptions preserve the playhead.
2. Ride Blackline’s motorcycle or glide for 02. Enter the lair or a furnished home for 11.
3. Fly as Atlas for 03, sustain a boost for 13, then leave the atmosphere for 08. Afterburn can also reach 13 on foot.
4. Approach an incident for 04. Pursue a getaway car for 07, then engage its occupants for 05. Police pursuit and the timed bomb run also use 07. Combat overrides travel.
5. Test the bridge boss, a Colossus or the Great Rift for 06. A mission victory or repelled district attack plays 12 once. Mission loss plays 15 once. Retry interrupts the ending. An ignored crime gets neither ending.
6. Visit a peaceful realm for 09, then trigger a realm battle for 10. On foot on Blackwater Island or exploring Helheim or Niflheim, listen for 14.

## Handoff for unfinished chapters

Keep these as future placements until the story exposes the corresponding events. Use explicit scene and phase signals in score.js. No placeholder quests or automatic story completions were added.

| Future beat | Direction |
| --- | --- |
| Briefing, surveillance and an unseen antagonist | Introduce 04 under the first clue. Reserve 14 for a dangerous reveal or a prison infiltration. |
| Bridge continuation | Hold 04 under the warning. Give the portal sound a clear gap. Bring 06 back at the first major strike. Reserve 12 for actual chapter completion. |
| A scripted rescue or race | Move from 07 to 13 once the danger ends and the hero has freedom to accelerate. Only play 12 after the outcome is known. |
| Travel between worlds | Carry 09 through the portal until a hostile encounter begins. Switch to 10 for armies, then let the truce breathe. Use 08 for a quiet orbital reveal. |
| Homecoming, grief and recovery | Use 11 under the quiet conversation. Save 15 for a genuine loss. Avoid a fanfare at a bittersweet ending. |
| Finale and credits | Reintroduce both Heroic Ascension pieces in full once the final edit gives exact timings. |

The branch uses stereo full mixes and timed crossfades. The music ducks for M.talk. Long non-city situations replay their own track at the end. Future work includes authored loop points and final cutscene timings.

## Transition pass 2

* Realm preparation caches the destination music. Crossing the portal selects the realm directly. Between Worlds enters 5.25 seconds into the source to bring the first low accent forward. Helheim and Niflheim use Cold Iron. Active realm battles take priority.
* Travel changes wait for stable motion. A boost enters at higher speed than it exits. Combat holds for 6.2 seconds through lulls. Short directional changes no longer switch cues on every threshold crossing.
* The player estimates pulse boundaries from the original MP3s. Travel can wait for a four-pulse boundary, action waits at most 450 ms for a pulse, and portals and outcomes skip the queue. Separate volume curves control the old and new mixes. These are approximate timing cues, without tempo stretching or independent stems.
* Regression route: finish or abandon Rooftop War, travel to Asgard, fly over the city there, return to Earth, then try a short boost and a sustained one. Confirm the city alert only returns for an actual nearby event. Compare at the same U setting.
