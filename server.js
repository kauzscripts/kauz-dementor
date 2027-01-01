// kauz-dementor, by Kauz: a player becomes the Dementor of the game, and themselves again.
//
// The game has no Dementor to play. So: a tiny cube nobody sees hangs on the player, the creature of the game hangs on the cube,
// and the player is hidden. The model, its flight and its smoke are already on every computer that has the game: nothing to download.
"use strict";

const config = require("./config.js");
const words = require("./texts.js");

/** The name of this folder and of this resource. The console of the server puts it before every line below. */
const NAME = "kauz-dementor";
const MODEL = "/Game/RiggedObjects/Characters/Creatures/Dementor/SK_Dementor.SK_Dementor";
const FLIGHT = "/Game/Animation/Creatures/Dementor/Dem_Gliding_Loop_anm.Dem_Gliding_Loop_anm";
const SMOKE = "/Game/VFX/Enemies/Dark_Wizards/VFX_NS_DW_FastTravel.VFX_NS_DW_FastTravel";
/** Thick and short: it hides the change, both ways. */
const PUFF = "/Game/Cinematics/Missions/FGB/VFX/VFX_NS_InkySmoke_Cin_IntoBook.VFX_NS_InkySmoke_Cin_IntoBook";
const CUBE = "/Engine/BasicShapes/Cube.Cube";
/** It stays at the feet of the player. One centimetre wide, and no game draws it from further than one centimetre. */
const UNSEEN = { scale: 0.01, drawDistance: 1 };

/** 400 metres, in centimetres: as far as the others see it. */
const FAR = 40000;
/** Every game must have its own copy of a thing before something hangs on it. */
const READY_MS = 1300;
/** From the order to the change, both ways: the puff takes that long to be at its thickest. Seen in game. */
const PUFF_MS = 3300;
/** Then it goes a little under the ground and fades in about six seconds. Left where it is, it never ends; taken far away, it vanishes in one image. Seen in game. */
const PUFF_DOWN_MS = PUFF_MS + 600;
const PUFF_SECONDS = 12;
/** On the way back, from the end of the creature to the body: the games take a moment to remove it. */
const EMPTY_MS = 250;
/** The smoke of the game dies down by itself: a new one takes over, a little before the old one ends. */
const SMOKE_SECONDS = 40;
const SMOKE_OVERLAP_SECONDS = 4;
const SMOKE_BORN_MS = 2000;
const LOOK_MS = 500;
/** Between two tries of the same player. */
const PAUSE_MS = 2500;
/** The shared map of the game. In any other, a new object must be told where it belongs. */
const MAIN_MAP = "Overland";

const command = nameOf(config.command, "dementor");
const back = nameOf(config.commandBack, "human");
const size = numberOf("size", 1, 0.1, 5);
const height = numberOf("height", -170, -500, 500);
const smokeSize = numberOf("smokeSize", 1.8, 0.1, 10);
const smokeHeight = numberOf("smokeHeight", -90, -500, 500);
const smokes = config.smoke === true;
/** A config.js from before 1.0.1 has no "puff": it does as its "smoke". With neither, the puff is there. */
const puffs = (config.puff ?? config.smoke ?? true) === true;
/** Centimetres under the player. All is made ready down there: nobody sees the cube, the creature (four metres of arms and rags) nor the birth of the smoke. */
const below = 1200 * Math.max(1, size, smokeSize / 1.8);
/** Centimetres, for the same puff. */
const puffDown = 250 * Math.max(1, smokeSize / 1.8);
const accounts = new Set((Array.isArray(config.accounts) ? config.accounts : []).map((one) => String(one).trim().toLowerCase()));

/** Who is the Dementor, or on the way to be: id of the player => { cube, creature, smokes, smokeAt, map, world, since, there, leaving }. */
const worn = new Map();
/** id of the player => when they last asked. */
const asked = new Map();
let count = 0;
let stopped = false;

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const mapOf = (player) => player.location()?.areaId ?? null;
const log = (player, text) => console.log(`${player ? `player ${player.id}: ` : ""}${text}`);

function nameOf(asked, usual) {
  const name = String(asked ?? "").trim().replace(/^\//, "").toLowerCase();
  return /^[^\s/]+$/.test(name) ? name : usual;
}

function numberOf(key, usual, lowest, highest) {
  const value = config[key];
  // Not there: the config.js of an older version.
  if (value === undefined) return usual;
  if (typeof value === "number" && value >= lowest && value <= highest) return value;
  console.warn(`config.js: "${key}" must be a number from ${lowest} to ${highest}. ${usual} instead`);
  return usual;
}

function say(player, key) {
  if (!player?.connected) return;
  player.sendChat(words[key].replace("{command}", command).replace("{back}", back).replace("{account}", player.accountId));
}

const tellGame = (player, hidden) => player?.connected && player.emit(`${NAME}:hide`, JSON.stringify({ hidden }));
const isAllowed = (player) => config.everyone === true || accounts.has(player.accountId.toLowerCase());

/** An object is born in the shared map, in the world 0: it must follow the player into theirs. */
function bring(thing, { map, world }) {
  if (map !== MAIN_MAP || world !== 0) thing?.setVirtualWorld(world, map);
}

/** A little more than three seconds, in the puff. Whatever happens meanwhile, `end` has the last word. */
async function become(player) {
  const { id } = player;
  const at = player.location();
  // Hidden already: staff, or another script. A creature would show that somebody is there.
  if (!at || player.isDead() || !player.isVisible()) return say(player, "notNow");
  const one = { cube: null, creature: null, smokes: [], smokeAt: 0, map: at.areaId, world: player.virtualWorld, since: Date.now(), there: false, leaving: false };
  worn.set(id, one);
  const gone = () => stopped || worn.get(id) !== one || !player.connected;
  const key = ++count;
  const place = { x: at.x, y: at.y, z: at.z - below };
  try {
    one.cube = WorldObject.create(`${NAME}:cube:${key}`, CUBE, { ...place, ...UNSEEN, physics: true, gravity: false, collision: false, streamRange: FAR });
    if (!one.cube) throw new Error("no cube");
    bring(one.cube, one);
    one.creature = WorldObject.create(`${NAME}:creature:${key}`, MODEL, { ...place, yaw: at.yaw, scale: size, collision: false, animation: FLIGHT, streamRange: FAR });
    if (!one.creature) throw new Error("no creature");
    bring(one.creature, one);
    breathe(player, one);
    puff(player, one);
    await wait(READY_MS);
    if (gone()) return;
    if (!one.creature.attachTo(one.cube, { x: 0, y: 0, z: height }, { yaw: 0 })) throw new Error("the creature does not hang on the cube");
    if (puffs) await wait(PUFF_MS - READY_MS);
    if (gone()) return;
    if (!one.cube.attachTo(player)) throw new Error("the cube does not hang on the player");
  } catch (error) {
    if (gone()) return;
    console.error(`player ${id}: ${error.message}`);
    clear(id);
    return say(player, "failed");
  }
  one.there = true;
  player.setVisible(false);
  tellGame(player, true);
  rise(player, one);
  log(player, "is the Dementor");
  say(player, "on");
}

/** An effect of the game that goes with the player, `z` centimetres from the middle of their body. Null: the game may want no more effects. */
function effect(kind, path, player, one, z, { scale, ttl }) {
  const at = player.position;
  const made = Fx.create(`${NAME}:${kind}:${++count}`, path, { x: at.x, y: at.y, z: at.z + z, scale, ttl, streamRange: FAR, drawDistance: 0 });
  if (!made) return log(player, `the game refuses the ${kind}`), null;
  bring(made, one);
  if (made.attachTo(player, { x: 0, y: 0, z })) return made;
  made.destroy();
  return null;
}

/** Short: it hides the change. It stays where it was asked for, so somebody who runs comes out of it. */
function puff(player, one) {
  if (!puffs) return;
  const made = effect("puff", PUFF, player, one, 0, { scale: smokeSize * 0.85, ttl: PUFF_SECONDS });
  if (made) setTimeout(safely(() => void (!stopped && player.connected && made.attachTo(player, { x: 0, y: 0, z: -puffDown }))), PUFF_DOWN_MS);
}

/** Its smoke, for a while, born under the ground. Without any, it stays a Dementor. */
function breathe(player, one) {
  if (!smokes) return;
  one.smokeAt = Date.now() + SMOKE_SECONDS * 1000;
  const smoke = effect("smoke", SMOKE, player, one, -below, { scale: smokeSize, ttl: SMOKE_SECONDS + SMOKE_OVERLAP_SECONDS });
  if (smoke) one.smokes = [...one.smokes.slice(-1), smoke];
}

/** The last smoke comes up to the feet. */
function rise(player, one) {
  if (worn.get(player.id) !== one || !player.connected) return;
  const smoke = one.smokes.at(-1);
  if (smoke && !smoke.attachTo(player, { x: 0, y: 0, z: smokeHeight })) smoke.destroy();
}

/** Takes away all that was put in the world for them, and shows their body again. */
function clear(id) {
  const one = worn.get(id);
  if (!one) return null;
  worn.delete(id);
  const player = PlayerManager.getById(id);
  // The creature first: the two bodies would be seen together.
  const steps = [...[one.creature, one.cube, ...one.smokes].map((thing) => () => thing?.destroy()), () => one.there && player?.connected && player.setVisible(true), () => one.there && tellGame(player, false)];
  for (const step of steps) {
    try {
      step();
    } catch (error) {
      console.error(`player ${id}: ${error.message}`);
    }
  }
  return one;
}

/** The only way out, for every reason there is. `key`: what the player reads. */
function end(id, why, key) {
  const one = clear(id);
  if (!one) return false;
  const player = PlayerManager.getById(id);
  log(player ?? { id }, `is no longer the Dementor: ${why}, after ${Math.round((Date.now() - one.since) / 1000)} s`);
  if (key) say(player, key);
  return true;
}

/** They asked for it: a puff hides the change, the creature goes, then the body comes back. False: they are no Dementor. */
async function leave(player) {
  const one = worn.get(player.id);
  if (!one) return false;
  if (one.leaving) return true;
  one.leaving = true;
  const still = () => worn.get(player.id) === one;
  if (one.there && puffs) {
    puff(player, one);
    await wait(PUFF_MS);
  }
  if (one.there && still()) {
    one.creature.destroy();
    one.creature = null;
    await wait(EMPTY_MS);
  }
  if (still()) end(player.id, "asked for it", "off");
  return true;
}

async function toggle(player) {
  if (await leave(player)) return;
  if (Date.now() - (asked.get(player.id) ?? 0) < PAUSE_MS) return say(player, "wait");
  asked.set(player.id, Date.now());
  if (!isAllowed(player)) {
    log(player, `is not allowed, account ${player.accountId}`);
    return say(player, "notAllowed");
  }
  await become(player);
}

/** Twice a second: what the game tells nobody. */
function look() {
  for (const [id, one] of [...worn]) {
    const player = PlayerManager.getById(id);
    if (!player?.connected) end(id, "left the server");
    else if (player.isDead()) end(id, "died", "offFall");
    // The game may not know for a moment where somebody is: nobody loses their creature for that.
    else if (player.virtualWorld !== one.world || (mapOf(player) ?? one.map) !== one.map) end(id, "went to another map", "offTrip");
    else if (one.there) {
      // Another script showed them again: a human would stand in the middle of the creature.
      if (player.isVisible()) player.setVisible(false);
      if (smokes && Date.now() >= one.smokeAt && !one.leaving) {
        breathe(player, one);
        setTimeout(safely(() => rise(player, one)), SMOKE_BORN_MS);
      }
    }
  }
}

const safely = (work) => async (...given) => {
  try {
    await work(...given);
  } catch (error) {
    console.error(`${error.stack ?? error}`);
  }
};
const arrived = (player, _request, status) => void (status === 0 && end(player.id, "was taken elsewhere", "offTrip"));
/** The key of config.js, and whether their body is hidden: for a game that has just loaded this script. */
const greet = (player) => {
  player.emit(`${NAME}:key`, JSON.stringify({ key: String(config.key ?? "").trim().toLowerCase(), label: words.keyLabel }));
  if (worn.get(player.id)?.there) tellGame(player, true);
};

Events.on("chatCommand", safely(async (player, _line, typed) => {
  const name = typed.replace(/^\//, "").toLowerCase();
  if (name === command) await toggle(player);
  else if (name === back && !(await leave(player))) say(player, "already");
}));
Events.onClient(`${NAME}:toggle`, safely(toggle));
Events.onClient(`${NAME}:hello`, safely(greet));
Events.on("playerDowned", (player) => void end(player.id, "fell", "offFall"));
Events.on("playerDied", (player) => void end(player.id, "died", "offFall"));
Events.on("playerTeleportCompleted", arrived);
Events.on("playerMapTravelCompleted", arrived);
Events.on("playerDisconnected", (player) => {
  end(player.id, "left the server");
  asked.delete(player.id);
});

// For the owner, in the server console: "dementor" says who is one, "dementor off" gives everybody their body back, "dementor off 12" one player.
Events.on("consoleCommand", (typed, [what, who] = []) => {
  if (typed.toLowerCase() !== "dementor") return;
  const ids = [...worn.keys()].filter((id) => who === undefined || String(id) === who);
  if (what === "off") for (const id of ids) end(id, "ended from the console", "off");
  else console.log(`${ids.length === 0 ? "nobody is the Dementor" : `the Dementor: player ${ids.join(", player ")}`}`);
});

const looking = setInterval(safely(look), LOOK_MS);
Events.on("resourceStop", (name) => {
  if (name !== NAME) return;
  stopped = true;
  clearInterval(looking);
  for (const id of [...worn.keys()]) end(id, "the script stops");
});

console.log(`ready: /${command} and /${back}, for ${config.everyone === true ? "every player" : `${accounts.size} account(s)`}`);
