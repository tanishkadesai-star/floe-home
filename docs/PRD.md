Floe Home PRD
Floe Home is a 5-level bouncing game about an emperor penguin chick crossing breaking sea ice, with two on-device AI features. It is due 22 December 2026.
Goals and non-goals
• A first-time player understands the controls within 15 seconds.
• All 5 levels are finishable, each in 60 to 90 seconds.
• Judges can see both AI features working within 3 minutes.
• The game runs in a laptop browser from a Vercel link, with no login.
• Not in this version: tilt, bosses, survival mode, daily rewards, power-ups, ads, purchases, accounts, any server.
Players
A family-friendly audience: children who read a little, plus teens and adults. Text is short, large and in simple English.
Gameplay
The screen is 1280×720 and scales to fit. The view is top-down, Pip travels up the screen and the camera follows.
Item	Starting value (tune by playing)
Bounce	Automatic, 0.9 s in the air
Forward distance	220 px; 300 px holding W or Up; 140 px holding S or Down
Steering	A/D or Left/Right, 320 px/s; or drag
Floe width	150 px
Miss	Splash, return to last checkpoint within 2 s; unlimited tries
Checkpoint	Every 8 floes
Stars	1 finish, 2 collect 70% of fish, 3 no misses
Pause	Esc; R restarts the level
Levels
Level	Floes	Mechanic	Behaviour
1. First Hop	20	Bounce and steer	Large, still floes
2. Thin Ice	25	Melting	Shrinks and sinks 2.5 s after landing
3. Slip and Slide	25	Slippery	Pip slides sideways before the next hop
4. Gusty Day	30	Wind	Visible gusts push Pip left or right
5. Whale Lift	30	Whale	Landing on a whale launches Pip across a wide gap
Screens and rewards
Title, level select, game, level complete (stars, fact card, optional quiz), skins, ask Nana, pause.
Achievement	How to earn it
First Splash	Fall in for the first time
Fish Friend	Collect 50 fish in total
Ice Dancer	Finish a level with no misses
Curious Chick	Ask Nana 5 questions
Home at Last	Finish Level 5
There are 3 skins: classic (free), red scarf (30 fish), aurora (80 fish).
AI: adaptive difficulty
• Logistic regression predicts the chance of missing the next jump.
• Inputs, each scaled 0 to 1: jump distance, sideways offset, floe width, wind, slippery, misses in the last 10 jumps.
• After every jump: weight += 0.1 × (actual − predicted) × input, where a miss is 1.
• Above 0.30 predicted: upcoming floes widen 5% and melt 5% slower. Below 0.10: the reverse.
• Floe width stays between 85% and 125% of normal. Only floes not yet on screen change.
• F1 shows the prediction, inputs, weights and current scale.
AI: penguin guide
• 40 to 60 approved entries in a data file: example questions, answer under 50 words, source link.
• Matching: lowercase, remove punctuation and filler words, map synonyms, score word overlap.
• Below the match threshold, Nana says she doesn’t know and suggests 3 questions.
• Question buttons work without typing. Nothing typed is saved or sent.
Technical requirements
• Browser game in plain JavaScript with Phaser, no build step.
• Code on GitHub, hosted as a static site on Vercel.
• Progress saved in the browser’s local storage. No analytics, no network calls from game code.
• Level layouts, facts, quiz and guide answers live in JSON files that non-coders can edit.
Acceptance criteria
[ ] All 5 levels finishable by someone who did not build them
[ ] No crash or stuck state across 3 full playthroughs
[ ] Progress survives a page refresh
[ ] F1 panel changes after repeated misses
[ ] Guide answers 10 test questions correctly and declines an unrelated one
[ ] Every fact has an opened source
[ ] Vercel link loads and plays on a second computer
