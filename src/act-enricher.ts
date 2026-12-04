import { AbilityTrait, CreaturePF2e } from "@7h3laughingman/pf2e-types";

import { getActiveActor, getActorStatistics, splitListString, unique } from "./utils";

export function registerActEnricherContext(parent: HTMLElement) {
  const selector = "span[data-pf2-action]:not([data-pf2-skill])";
  const items = [
    {
      label: "Roll with...",
      onClick: async (_: PointerEvent, element: HTMLElement) => {
        const { statistic, event } = (await chooseStatistic(getActiveActor())) ?? {};
        if (!statistic) return;
        onClickInlineActionReplacement(event, element, statistic);
      },
    },
  ];
  new foundry.applications.ux.ContextMenu.implementation(parent, selector, items, {
    fixed: true,
    jQuery: false,
  });
}

async function chooseStatistic(actor?: CreaturePF2e) {
  if (!actor) return undefined;
  const stats = getActorStatistics(actor);

  var choices = Object.fromEntries(stats.map((s) => [s.slug, s]));
  const field = new foundry.data.fields.StringField({
    required: true,
    choices,
  });

  const result: { statistic: string; event: PointerEvent | SubmitEvent } | undefined =
    await foundry.applications.api.DialogV2.input({
      window: { title: "pf2e-convenient-actions.select-statistic" },
      content: `<div>${field.toInput({ name: "statistic", localize: true }).outerHTML}</div>`,
      ok: {
        label: "COMMON.Confirm",
        icon: "fa-solid fa-check",
        callback: (event, button) => {
          const statistic = String(
            new foundry.applications.ux.FormDataExtended(button.form).object.statistic,
          );
          return { statistic, event };
        },
      },
    });
  return result;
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
