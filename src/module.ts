import { CharacterPF2e, CharacterSheetPF2e, NPCSheetPF2e } from "@7h3laughingman/pf2e-types";

import { registerActEnricherContext } from "./act-enricher";
import { createActionsContextMenu } from "./actions";
import { registerSettings } from "./settings";

export const MODULE_ID = "pf2e-convenient-actions";

Hooks.once("init", () => {
  registerSettings();
  registerActEnricherContext(document.body);
});

Hooks.on("renderCharacterSheetPF2e", (sheet) => {
  const { form, actor } = sheet as CharacterSheetPF2e<CharacterPF2e>;
  createActionsContextMenu(form, actor);
});

Hooks.on("renderNPCSheetPF2e", (sheet) => {
  const { form, actor } = sheet as NPCSheetPF2e;
  createActionsContextMenu(form, actor);
});

Hooks.on("renderChatMessageHTML", (message, html) => {
  if (!message.content.includes("[[/act")) return;
  registerActEnricherContext(html as unknown as HTMLElement);
});
