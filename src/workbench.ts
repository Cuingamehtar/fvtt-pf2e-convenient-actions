import { ActorPF2e, MacroPF2e } from "@7h3laughingman/pf2e-types";

import {
  AbstractConvenientAction,
  ConvenientActionGeneric,
  ConvenientActionVariant,
} from "./convenient-action";
import { getSetting } from "./settings";

export class WorkbenchSupport {
  static get isActive() {
    return game.modules.get("xdy-pf2e-workbench")?.active;
  }
  static shouldBeReplaced(slug: string) {
    return WorkbenchSupport.isActive && getSetting("replace-with-workbench-macro").has(slug);
  }

  static readonly slugs = ["demoralize", "treat-wounds", "recall-knowledge"] as const;

  static getActions(): AbstractConvenientAction[] {
    if (!WorkbenchSupport.isActive) return [];
    const actions: AbstractConvenientAction[] = [];
    const slugs = getSetting("replace-with-workbench-macro");
    if (slugs.has("demoralize")) {
      actions.push(
        new ConvenientActionGeneric(
          "demoralize",
          `${_loc("PF2E.Actions.Demoralize.Title")} (WB)`,
          ["intimidation"],
          "encounter",
          new ConvenientActionVariant(
            "demoralize-macro",
            `${_loc("PF2E.Actions.Demoralize.Title")} (WB)`,
            (options) =>
              getMacro("demoralize").then((m) =>
                m?.execute({ ...getTokenAndActor(options.actors), options }),
              ),
            { cost: 1 },
          ),
        ),
      );
    }

    if (slugs.has("treat-wounds")) {
      actions.push(
        new ConvenientActionGeneric(
          "treat-wounds",
          `${_loc("PF2E.Actions.TreatWounds.Label")} (WB)`,
          ["medicine"],
          "exploration",
          new ConvenientActionVariant(
            "treat-wounds-macro",
            `${_loc("PF2E.Actions.TreatWounds.Label")} (WB)`,
            (options) =>
              getMacro("treat-wounds").then((m) =>
                m?.execute({ ...getTokenAndActor(options.actors), options }),
              ),
          ),
          { trained: true },
        ),
      );
      actions.push(
        new ConvenientActionGeneric(
          "battle-medicine",
          `${_loc("pf2e-convenient-actions.battle-medicine")} (WB)`,
          ["medicine"],
          "encounter",
          new ConvenientActionVariant(
            "battle-medicine-macro",
            `${_loc("pf2e-convenient-actions.battle-medicine")} (WB)`,
            (options) =>
              getMacro("battle-medicine").then((m) =>
                m?.execute({ ...getTokenAndActor(options.actors), options }),
              ),
            { cost: 1 },
          ),
          { predicate: ["feat:battle-medicine"], trained: true },
        ),
      );
    }

    if (slugs.has("recall-knowledge")) {
      actions.push(
        new ConvenientActionGeneric(
          "recall-knowledge",
          `${_loc("PF2E.RecallKnowledge.Label")} (WB)`,
          [...game.pf2e.actions.get("recall-knowledge").statistic, "any-lore"],
          "encounter",
          new ConvenientActionVariant(
            "recall-knowledge-macro",
            `${_loc("PF2E.RecallKnowledge.Label")} (WB)`,
            (options) =>
              getMacro("recall-knowledge").then((m) =>
                m?.execute({ ...getTokenAndActor(options.actors), options }),
              ),
            { cost: 1 },
          ),
        ),
      );
    }

    return actions;
  }
}

const macroName = {
  demoralize: "XDY DO_NOT_IMPORT Demoralize",
  "treat-wounds": "XDY DO_NOT_IMPORT Treat Wounds and Battle Medicine",
  "battle-medicine": "XDY DO_NOT_IMPORT Treat Wounds and Battle Medicine",
  "recall-knowledge": "XDY DO_NOT_IMPORT Recall_Knowledge",
};

const macroCompendium = "xdy-pf2e-workbench.asymonous-benefactor-macros-internal-sf2e";

async function getMacro(id: keyof typeof macroName) {
  const system = game.system.id;
  const pack = game.packs.get(
    system === "pf2e" ? macroCompendium.replace("-sf2e", "") : macroCompendium,
  );
  if (!pack) return;
  const macro = (await pack.getDocuments({ name: macroName[id] }))[0];
  if (!macro) return;
  return macro as MacroPF2e;
}

const getTokenAndActor = (actor: ActorPF2e) => {
  const token = canvas.tokens.placeables.find((t) => t.actor?.id === actor.id);
  return {
    actor,
    token,
    speaker: foundry.documents.ChatMessage.implementation.getSpeaker({ actor, token }),
  };
};
