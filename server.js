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
const CUBE = "/Engine/BasicShapes/Cube.Cube";

/** 400 metres, in centimetres: as far as the others see it. */
const FAR = 40000;
/** Every game must have its own copy of a thing before something hangs on it. The creature is heavier than the cube. */
const CUBE_MS = 800;
const CREATURE_MS = 900;
/** The smoke of the game dies down by itself: a new one takes over, a little before the old one ends. */
const SMOKE_SECONDS = 40;
const SMOKE_OVERLAP_SECONDS = 3;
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
const accounts = new Set((Array.isArray(config.accounts) ? config.accounts : []).map((one) => String(one).trim().toLowerCase()));

/** Who is the Dementor, or on the way to be: id of the player => { cube, creature, smokes, smokeAt, map, world, since, there }. */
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

/** Nearly two seconds. Whatever happens meanwhile, `end` has the last word. */
async function become(player) {
  const { id } = player;
  const at = player.location();
  // Hidden already: staff, or another script. A creature would show that somebody is there.
  if (!at || player.isDead() || !player.isVisible()) return say(player, "notNow");
  const one = { cube: null, creature: null, smokes: [], smokeAt: 0, map: at.areaId, world: player.virtualWorld, since: Date.now(), there: false };
  worn.set(id, one);
  const gone = () => stopped || worn.get(id) !== one || !player.connected;
  const key = ++count;
  const place = { x: at.x, y: at.y, z: at.z };
  try {
    one.cube = WorldObject.create(`${NAME}:cube:${key}`, CUBE, { ...place, scale: 0.05, physics: true, gravity: false, collision: false, streamRange: FAR, drawDistance: FAR });
    if (!one.cube) throw new Error("no cube");
    bring(one.cube, one);
    await wait(CUBE_MS);
    if (gone()) return;
    if (!one.cube.attachTo(player)) throw new Error("the cube does not hang on the player");

    one.creature = WorldObject.create(`${NAME}:creature:${key}`, MODEL, { ...place, yaw: at.yaw, scale: size, collision: false, animation: FLIGHT, streamRange: FAR });
    if (!one.creature) throw new Error("no creature");
    bring(one.creature, one);
    await wait(CREATURE_MS);
    if (gone()) return;
    if (!one.creature.attachTo(one.cube, { x: 0, y: 0, z: height }, { yaw: 0 })) throw new Error("the creature does not hang on the cube");
  } catch (error) {
    if (gone()) return;
    console.error(`player ${id}: ${error.message}`);
    clear(id);
    return say(player, "failed");
  }
  one.there = true;
  player.setVisible(false);
  tellGame(player, true);
  breathe(player, one);
  log(player, "is the Dementor");
  say(player, "on");
}

/** Its smoke, for a while. Without any, it stays a Dementor: the game may want no more effects. */
function breathe(player, one) {
  if (config.smoke !== true) return;
  one.smokeAt = Date.now() + SMOKE_SECONDS * 1000;
  const { x, y, z } = player.position;
  const smoke = Fx.create(`${NAME}:smoke:${++count}`, SMOKE, { x, y, z, scale: smokeSize, ttl: SMOKE_SECONDS + SMOKE_OVERLAP_SECONDS, streamRange: FAR, drawDistance: 0 });
  if (!smoke) return log(player, "the game refuses the smoke");
  bring(smoke, one);
  if (!smoke.attachTo(player, { x: 0, y: 0, z: 0 })) return void smoke.destroy();
  one.smokes = [...one.smokes.slice(-1), smoke];
}

/** Takes away all that was put in the world for them, and shows their body again. */
function clear(id) {
  const one = worn.get(id);
  if (!one) return null;
  worn.delete(id);
  const player = PlayerManager.getById(id);
  const steps = [() => one.there && player?.connected && player.setVisible(true), () => one.there && tellGame(player, false), ...[...one.smokes, one.creature, one.cube].map((thing) => () => thing?.destroy())];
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

async function toggle(player) {
  if (worn.has(player.id)) return void end(player.id, "asked for it", "off");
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
      if (Date.now() >= one.smokeAt) breathe(player, one);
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
  else if (name === back && !end(player.id, "asked for it", "off")) say(player, "already");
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
