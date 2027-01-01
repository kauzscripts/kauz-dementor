# Changes

## 1.0.1

- No more small grey cube at the feet, before the change and under the creature
- A puff of smoke now hides the change, both ways: it takes a little more than three seconds. Stand still, the puff does not follow
- The black smoke that follows the Dementor is now off by default: set `smoke: true` in `config.js` to get it back. It now stays at the feet, and the new setting `smokeHeight` puts it higher or lower. Up close, this smoke of the game can show round shapes
- New setting `puff`, on by default, for the puff that hides the change

Replace the folder, put your `texts.js` back, and write your choices again in the new `config.js`. Your older `config.js` works too, but it keeps the smoke on. Without a line `puff`, the puff does as `smoke` says.

## 1.0.0

First version: `/dementor`, `/human`, a key if you want one, the settings, and every sentence in one file.
