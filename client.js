// kauz-dementor, by Kauz: what runs in the game of each player.
// The server hides the body from the others. On the player's own screen, the game would still draw it inside the creature: this hides it there too.
(() => {
  const NAME = "kauz-dementor";
  const KEY = "toggle";
  let hidden = false;
  let hasKey = false;

  const show = (hide) => {
    if (hide === hidden) return;
    hidden = hide;
    LocalPlayer.setVisible(!hide);
  };

  Events.on(`${NAME}:hide`, (told) => show(Boolean(told && told.hidden)));

  Events.on(`${NAME}:key`, (told) => {
    if (hasKey) Keybinds.undefine(KEY);
    hasKey = Boolean(told && told.key);
    if (!hasKey) return;
    try {
      Keybinds.define(KEY, { label: told.label, category: "Kauz", key: told.key });
    } catch (error) {
      hasKey = false;
      console.error(`[${NAME}] the key "${told.key}" of config.js is not one the game knows: ${error.message}`);
    }
  });
  Events.on("keybindPressed", (id) => {
    if (id === KEY) Events.emitServer(`${NAME}:toggle`);
  });

  // Another script, or a film of the game, may draw the body again.
  setInterval(() => {
    if (hidden) LocalPlayer.setVisible(false);
  }, 1000);

  Events.on("resourceStop", (name) => {
    if (name === NAME) show(false);
  });

  Events.emitServer(`${NAME}:hello`);
})();
