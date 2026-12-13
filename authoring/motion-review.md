# Weight and contact in the city films

## Reference timing

The movement reference runs for 1,061 frames at 24 fps. Use its timing to judge weight. The earlier combination clips still determine which part moves when. Count from frame zero.

| Reference frames | What to look for | Film application |
| --- | --- | --- |
| 60–66, then through 105 | Dust begins close to contact and keeps moving after the body stops. | Launch and landing debris originates at the planted parts. A low layer travels farther along the street than the chips. |
| 284–286 to about 296 | The foot stops first. The weight above it continues down for roughly ten frames. | Keep the camera near the road during Thunder’s boot drop. Contact is at frame 861. Flexion peaks at 871. |
| About 296–321 | Rising out of the loaded pose takes longer than reaching it. Arms lag the torso. | Thunder holds through 877 and pushes up through 904. The torso and arms recover at different times. Ninja spends longer coming up from one knee. |

## Playback review

* In Ninja, watch the Frog’s hands at 69 and 119. The hands stay on the moving street through the load and the rear feet strike later. Formation continues down the same road.
* At the torso catch, the pelvis must travel down across the first planted frame. The bearing leg bends, the other knee reaches the road, and the torso stays down for eight frames before the rise. The camera follows from the curb.
* At frame 1076, Ape and Wolf break for opposite walls while Bear and Frog stay grounded. Ape grips the façade at 1095, 1105 and 1115, kicks off at 1121 and seats at 1145. Wolf hits the opposite wall at 1143, runs upward in four-frame steps, kicks off at 1161 and seats at 1184. Each backflip folds the animal into an arm before contact. Crane locks at 1191. For the Falcon cut subtract 190 frames from each beat.
* In the Falcon finale, check that the chest and back medallions meet and remain together as the wings settle. The ankle positions stay fixed during the loaded part of the launch.
* Tiger’s front and back paw contacts are separated by 0.104 seconds. Check the short Tiger edit against the same first 768 frames in Mega Tiger. The combined shot gives the knee guards room to move as the belt drops.
* In Red Dragon flight the Warrior’s head stays on the lift behind a sliding cover. Scrub both ways across the snout release, lift and chin seating. Check the standalone transformation and the full Thunder version separately. The latter seats the jaw farther into the chest and adds the Lion crown.

## Regression checks

Run `node src/test-weight.mjs`, `node src/test-formation.mjs`, `node src/test-landing.mjs` and `node src/test-assembly.mjs` after building. Run `EVERY_FRAME=1 node src/test-films.mjs '#watch-thunder'` for the film controller, finish changes, shutter return and camera matrices. These checks evaluate the scene on CPU. They cannot verify final lighting, real-time performance or every possible mesh contact.
