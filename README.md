# Play as the Dementor, by Kauz

A free resource for ArcaneMP servers. A player types `/dementor` and becomes the Dementor of the game: it glides with its own animation and follows every move of the player, with a black smoke at its feet if you want one. `/human` gives their body back.

Nothing to download for the players: the creature, its flight and its smoke are already in the game, and no file of the game is in this resource.

## Install

1. Download [`kauz-dementor.zip`](https://github.com/kauzscripts/kauz-dementor/releases/latest/download/kauz-dementor.zip) and open it. Copy the folder `kauz-dementor` into the folder `resources` of your server. Keep its name.
2. If `server.json`, beside your server program, has a list `"resources"`, add `"kauz-dementor"` to it.
3. Start your server. Its console says: `[kauz-dementor] ready: /dementor and /human, for every player`.
4. In the game, press **Enter** to open the chat, type `/dementor`, press **Enter** again and stand still for four seconds.

## Settings

Open `config.js` with Notepad: every line is explained. Save, then type `restart kauz-dementor` in the server console.

| Setting | What it does |
|---|---|
| `command`, `commandBack` | the two commands |
| `key` | a key that does the same as the command. Each player can change it in the controls of the game |
| `everyone`, `accounts` | who may become the Dementor: every player, or only the accounts you list |
| `size`, `height` | the size of the creature, and how high it floats |
| `smoke` | a black smoke that follows it. Off by default, `true` to turn it on. It is a smoke of the game made for something else: up close, it can show round shapes |
| `smokeHeight` | how high that smoke is: `-90` is the ground |
| `puff` | the short puff of smoke that hides the change. `true` or `false`. It stays where the player typed the command: whoever runs comes out of it |
| `smokeSize` | the size of the smoke and of the puff |

**Before you open your server**: with `everyone: true`, any player can use it. Nobody sees the name of a Dementor, and players walk straight through it. With `everyone: false`, whoever is refused reads their own account number in the chat: paste it in `accounts`.

Every sentence the players read is in `texts.js`: translate it into your own language if you like.

## Good to know

- Players get their body back when they fall, travel, leave, or when the resource stops.
- In the server console: `dementor` says who is one, `dementor off` gives everybody their body back, `dementor off 12` does it for player 12.
- It is a look, nothing more: no kiss, no cold, no attack.

## Update

New versions are on https://github.com/kauzscripts/kauz-dementor/releases. Keep your `config.js` and your `texts.js` somewhere. Replace the folder `kauz-dementor` with the new one, put your files back, and read `CHANGELOG.md`: it says if a setting was added.

## License

Free to use and to change. Not for sale. Keep the name Kauz. See `LICENSE`.

Made by Kauz: https://kauzscripts.com

This is an independent fan resource. It is not made, approved or supported by Warner Bros., Portkey Games, Avalanche Software or ArcaneMP. All names and the creature itself belong to their owners.
