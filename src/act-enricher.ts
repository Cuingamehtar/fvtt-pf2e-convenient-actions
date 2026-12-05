import { AbilityTrait, CreaturePF2e } from "@7h3laughingman/pf2e-types";

import {
  getActiveActor,
  getActorStatistics,
  sortByGroupAndLabel,
  splitListString,
  statisticGroupLabel,
  unique,
} from "./utils";

export function registerActEnricherContext(parent: HTMLElement) {
  const selector = "span[data-pf2-action]";
  const items = [
    {
      label: "pf2e-convenient-actions.roll-with",
      onClick: async (_: PointerEvent, element: HTMLElement) => {
        const defaultStatistic =
          element.dataset.pf2Skill ??
          (() => {
            const action = game.pf2e.actions.get(element.dataset.pf2Action ?? "");
            if (!action) return;
            if ("statistic" in action) {
              return Array.isArray(action.statistic) ? action.statistic[0] : action.statistic;
            }
          })();
        const { statistic, event } =
          (await chooseStatistic(getActiveActor(), defaultStatistic)) ?? {};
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

async function chooseStatistic(actor?: CreaturePF2e, defaultStatistic?: string) {
  const field = statisticsField(actor, defaultStatistic);
  if (!field) return undefined;

  const result: { statistic: string; event: PointerEvent | SubmitEvent } | undefined =
    await foundry.applications.api.DialogV2.input({
      window: { title: "pf2e-convenient-actions.select-statistic" },
      content: `<div>${field.toInput({ name: "statistic", localize: true }).outerHTML}</div>`,
      ok: {
        label: "COMMON.Confirm",
        icon: "fa-solid fa-check",
        callback: (event, button) => {
          const statistic = String(
            new foundry.applications.ux.FormDataExtended(button.form!).object.statistic,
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

export function statisticsField(actor?: CreaturePF2e, defaultStatistic?: string) {
  if (!actor) return undefined;
  const stats = getActorStatistics(actor);

  const groupOrder = ["skill", "lore", "perception", "save", "class", "spellcasting"];

  var choices = Object.fromEntries(
    sortByGroupAndLabel(stats, groupOrder).map(
      (s) =>
        [s.slug, { label: s.label, group: statisticGroupLabel[s.group] }] as [string, typeof s],
    ),
  );
  const field = new foundry.data.fields.StringField({
    required: true,
    choices,
    initial: defaultStatistic,
  });
  return field;
}
