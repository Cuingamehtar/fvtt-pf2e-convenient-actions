import { AbilityTrait } from "@7h3laughingman/pf2e-types";

import { ContextMenuEntry } from "./actions";

export function registerActEnricherContext() {
  const selector = "span[data-pf2-action]:not([data-pf2-skill])";
  const items = getSkillItems();
  const contextMenu = new foundry.applications.ux.ContextMenu.implementation(
    document.body,
    selector,
    items,
    {
      relative: "cursor",
      classes: ["expand-down"],
      fixed: true,
      jQuery: false,
    },
  );
}

function getSkillItems(): ContextMenuEntry[] {
  return Object.entries(CONFIG.PF2E.skills).map(([key, { label }]) => ({
    label,
    onClick: (event, element) => onClickInlineActionReplacement(event, element, key),
    visible: (element) => !element.dataset.pf2Skill,
  }));
}

/** Unfortunate copy-paste from the system */
async function onClickInlineActionReplacement(
  event: PointerEvent,
  link: HTMLAnchorElement | HTMLSpanElement,
  statistic: string,
) {
  const { pf2Action, pf2Glyph, pf2Variant, pf2Dc, pf2ShowDc, pf2Options, pf2Traits } = link.dataset;

  const slug = game.pf2e.system.sluggify(pf2Action ?? "");
  const visibility = pf2ShowDc ?? "all";
  const difficultyClass = Number.isNumeric(pf2Dc)
    ? { scope: "check", value: Number(pf2Dc) || 0, visibility }
    : pf2Dc;
  const maybeTraits = splitListString(pf2Traits ?? "");
  const traits = maybeTraits.filter(
    (trait): trait is AbilityTrait => trait in CONFIG.PF2E.actionTraits,
  );
  const rollOptions = unique(
    [
      maybeTraits,
      traits.map((trait) => `item:trait:${trait}`),
      splitListString(pf2Options ?? ""),
    ].flat(),
  );
  if (slug && game.pf2e.actions.has(slug)) {
    game.pf2e.actions
      .get(slug)
      ?.use({
        event,
        variant: pf2Variant,
        difficultyClass,
        rollOptions,
        statistic,
        traits,
      })
      .catch((reason: string) => ui.notifications.warn(reason));
  } else {
    const action =
      game.pf2e.actions[
        pf2Action ? game.pf2e.system.sluggify(pf2Action, { camel: "dromedary" }) : ""
      ];
    if (pf2Action && action) {
      action({
        event,
        glyph: pf2Glyph,
        variant: pf2Variant,
        difficultyClass,
        rollOptions,
        skill: statistic,
        traits,
      });
    } else {
      console.warn(`Skip executing unknown action '${pf2Action}'`);
    }
  }
}

function splitListString(str: string, { delimiter = ",", uniqueResult = true } = {}): string[] {
  const list = str
    .split(delimiter)
    .map((el) => el.trim())
    .filter((el) => el !== "");
  return uniqueResult ? unique(list) : list;
}

const unique = <T>(list: T[]) => Array.from(new Set(list));
