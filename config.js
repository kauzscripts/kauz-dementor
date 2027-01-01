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
  // Centimetres from the middle of the player's body to the foot of the creature. -150 floats higher, -190 lower.
  height: -170,

  // The black smoke that follows it, and its size.
  smoke: true,
  smokeSize: 1.8,
};
