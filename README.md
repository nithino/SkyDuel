# SkyDuel

A two-player browser flight game for a trusted home LAN. Fly a single-engine fighter with mouse steering, taxi from the apron, practice landings or start an airborne duel.

## Quick start

Use Node.js 24 or later. Run `npm ci`, then `npm start`. Open [localhost:3000](http://localhost:3000) on the host and `http://HOST-LAN-IP:3000` on the second PC. Each tab takes one of two seats. There is no authentication. Keep port 3000 private.

For Docker, run `docker compose up -d --build`. Run `npm test` for physics tests. The CAD-specific test runs only when the optional model is present.

## Aircraft

The built-in aircraft needs no downloads. The supplied CAD files, converted model and gameplay screenshots are excluded from version control. To use the custom rig locally, place the matching `F16-flight.glb` in the project root before starting or building. The server shares that file with connected clients and Docker includes it in local builds. Keep those builds private.

## Flight assistance and control surfaces

In chase or cockpit flight, move the mouse to select a direction. The white crosshair marks that direction as the camera turns. The yellow dot shows the current gun line. When they meet, the aircraft rolls upright and holds the selected heading and climb or descent angle, subject to available lift. Space cancels the course and levels the jet. H switches to sustained direct steering. Manual roll, rudder and camera changes cancel the selected course. Taxi, rotation and the inspection cameras use direct steering.

T toggles a close rear-quarter view. Q/E operate the rudder, C toggles flaps, and A/D roll. Flaperons and stabilators respond to both sustained and changing inputs. Gear deployment adds automatic flap droop. The custom CAD rig and built-in jet use the same control mixer. Generic imported models have no automatic hinges.

## v0.6 airbase
Start parked facing east. Tap W for low taxi power (roughly 10–15%), steer with mouse or A/D, reduce throttle with S and brake with B. Follow yellow paint across the apron, turn left onto runway 36 and center the mouse. The automatic gear interlock prevents retraction on the ground. Stopped aircraft can use R to line up, P for final approach practice, or F for the airborne duel start (both pilots select F).

For an in-game takeoff, hold W, then at the ROTATE cue near 270 km/h move the pointer smoothly toward the upper quarter of the screen. Center it once climbing and press G. V cycles cameras. Mouse input uses a 5.5% dead band measured from center to edge, a cubic response and a short filter. Gear-down commands are gentler. Space levels the plane in flight.

P starts a roughly three-degree descent lined up with runway 36. Keep the mouse centered, ease up slightly just before touchdown, then S to idle and B to brake. A centered descent without a flare may cost hull points. Aim for a shallow sink below 3 m/s, gear down and wings level. Runway 18 is available in the opposite direction. The game uses simplified contact, grip, lift and damage thresholds. There is no wind, fully articulated tire suspension or aircraft-to-aircraft collision.

Run node --test *.test.js for physics and rig tests. With the server running and no players connected, run node check.js and node flight-check.js separately for Chrome verification.

## Earlier releases and technical notes

### v0.2 F-16
V switches between chase and external views. M toggles synthetic engine sound (off initially). Hold W past 85% engine power for afterburner. S reduces throttle. Mouse displacement commands turns and pitch changes. Center to unwind bank, hold Space to return to level. Low speed reduces lift. Lower the nose and increase throttle to recover.

This is a custom procedural model with assisted point-mass physics. Mass, engine response, lift and drag coefficients are game tuning values. The gun follows the flight path. The visual nose offsets with estimated angle of attack.

Run `node --test dynamics.test.js` for standalone flight tests. The Chrome check writes preview.png and falcon.png.

### v0.3 F-16C
The local model in f16.js and detail.js is an original procedural interpretation. Markings are fictional. The cockpit is a 2D overlay with flight telemetry, decorative buttons and estimated RPM. V cycles chase, inspection and cockpit. Click the page and press M for synthetic engine audio. A/D override automatic banking while held. Center the pointer and hold Space for assisted recovery. Sustained upward mouse input can loop with enough speed. The ceiling is now 9 km.

The server integrates a quaternion flight-path frame, assisted bank, approximate lift loss, drag, gravity and thrust. This is a game model without validated F-16C data, six-degree-of-freedom rigid body dynamics or avionics simulation. The HUD is approximate during aerobatics. The Chrome test also writes cockpit.png.

### v0.4 cockpit and local aircraft
Press V twice for the cockpit. Hold Shift to look down and interact. Steering input centers while the panel is active and the plane continues flying. Release Shift and move the pointer to fly. RNG-/+ change contact range, MAP changes orientation, UNIT toggles HUD units, ENG switches between engine and flight data, BRT adjusts brightness, and HUD toggles the combiner display. The contact display shows server positions, not simulated radar. The analog scales show relative power, load and angle of attack. Stick and throttle move with input. They are visual indicators.

The supplied exterior is original procedural geometry with a 2730 × 4096 color atlas. No commercial aircraft is bundled. Press L to select a trusted, licensed, self-contained uncompressed GLB in the browser. Prepare it Y up, nose along negative Z, in flight configuration, and remove detached scenery. It scales to 15 m along Z. The exterior replaces both aircraft locally until reload. Each PC needs its own selection. Rigging, animations and custom avionics from imported files are not connected. The separate interactive cabin stays in place.

Run node check.js with Chrome installed and no other pilots connected. It verifies scoring, clicks all seven panel buttons, tests a synthetic GLB and captures five screenshots.

## Supplied CAD airframe
The optional exterior is F16-flight.glb derived from the supplied F16.IGS, including the original wheels, struts and doors. Both players use it. The previous procedural exterior remains as a fallback. The game animates named CAD groups through rig.js. The standalone file contains the geometry in gear-down position. The browser applies the paint sheet at runtime. The standalone GLB has material colors. Keep distribution private unless the source license allows sharing.

To regenerate, use Python with OpenCascade OCP and NumPy. Run cad/convert.py then cad/export.py, passing the path to the same F16.IGS to both. The intermediate mesh lives at /tmp/f16cad.npz. Face ranges and material choices are specific to this source export.

### v0.5 flight controls and landing gear
G toggles gear. Watch the progress indicator and use V to see the underside as the wheels extend. A full cycle in one direction takes 3.2 seconds. Doors open first, the wheels swing down and flaperons droop. Press G again at any point to reverse. The server synchronizes gear and adds drag. Ground operations are available from v0.6 onward.

The original mouse controls and A/D roll overrides remain. The rudder, flaperons, leading-edge flaps and stabilators respond to flight data. Pivots and gear motion are approximate, with stowed wheels hidden. The original airframe uses fictional SD markings and procedurally weathered top and side paint sheets. The paint and joints are applied in the browser, not baked into the GLB. Run node --test dynamics.test.js rig.test.js and then node check.js with an empty running server.
