import { CharacterPF2e, CharacterSheetPF2e } from "@7h3laughingman/pf2e-types";
import { createActionsContextMenu } from "./context-menu";

export const MODULE_ID = "pf2e-convenient-actions";

Hooks.on("renderCharacterSheetPF2e", (sheet) => {
    const { form } = sheet as CharacterSheetPF2e<CharacterPF2e>;

    createActionsContextMenu(form);
});
