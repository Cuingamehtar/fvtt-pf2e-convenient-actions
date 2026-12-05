import { MODULE_ID } from "./module";
import { WorkbenchSupport } from "./workbench";

export function registerSettings() {
  game.settings.register(MODULE_ID, "hide-exploration-downtime-in-combat", {
    name: `${MODULE_ID}.settings.hide-exploration-downtime-in-combat.name`,
    hint: `${MODULE_ID}.settings.hide-exploration-downtime-in-combat.hint`,
    scope: "user",
    type: Boolean,
    config: true,
    requiresReload: false,
  });

  const workbenchActionsChoices: Record<(typeof WorkbenchSupport.slugs)[number], string> = {
    "recall-knowledge": "PF2E.RecallKnowledge.Label",
    "treat-wounds": "PF2E.Actions.TreatWounds.Label",
    demoralize: "PF2E.Actions.Demoralize.Title",
  };

  game.settings.register(MODULE_ID, "replace-with-workbench-macro", {
    name: `${MODULE_ID}.settings.replace-with-workbench-macro.name`,
    hint: `${MODULE_ID}.settings.replace-with-workbench-macro.hint`,
    scope: "user",
    type: new foundry.data.fields.SetField(
      new foundry.data.fields.StringField({
        required: true,
        label: `${MODULE_ID}.settings.replace-with-workbench-macro.name`,
        choices: workbenchActionsChoices,
      }),
      { required: true, initial: [...WorkbenchSupport.slugs] },
    ),
    config: true,
    requiresReload: false,
  });
}

type SettingKey = "hide-exploration-downtime-in-combat" | "replace-with-workbench-macro";

export function getSetting(key: "hide-exploration-downtime-in-combat"): boolean;
export function getSetting(key: "replace-with-workbench-macro"): Set<string>;
export function getSetting(key: SettingKey) {
  return game.settings.get(MODULE_ID, key);
}
