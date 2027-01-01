// The settings of kauz-dementor. Change a value, save, then type "restart kauz-dementor" in the server console.
module.exports = {
  // What a player types in the chat, without the slash: once to become the Dementor, once more to be themselves again.
  command: "dementor",
  // Always gives their own body back, whatever happened.
  commandBack: "human",

  // A key that does the same as the first command, named as on a US keyboard: "k", "f6"... Each player can change it
  // in the controls of the game. "" for no key.
  key: "",

  // Who may become the Dementor. true: every player. false: only the accounts listed below.
  // Nobody sees the name of a Dementor, and nobody can walk into one: think about it before you open your server to everybody.
  everyone: true,
  // The accounts that always may. Whoever is refused reads their own account number in the chat: paste it here, between quotes.
  accounts: [
    // "0123456789abcdef0123456789abcdef",
  ],

  // The size of the creature: 1 is its size in the game.
  size: 1,
  // How high the creature floats, in centimetres. -150 is higher, -190 is lower.
  height: -170,

  // A black smoke that follows it everywhere. true to turn it on: up close, this smoke of the game can show round shapes.
  smoke: false,
  // Centimetres from the middle of the player's body to that smoke: -90 is the ground, 0 the belly.
  smokeHeight: -90,
  // The short puff of smoke that hides the change, when a player becomes the Dementor and when they come back. true or false.
  puff: true,
  // The size of the smoke and of the puff.
  smokeSize: 1.8,
};
