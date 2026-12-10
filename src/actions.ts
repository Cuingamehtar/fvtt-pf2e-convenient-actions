import { ActionVariant, ActorPF2e } from "@7h3laughingman/pf2e-types";

import { selectAction } from "./action-choice";
import {
  AbstractConvenientAction,
  ConvenientAction,
  ConvenientActionVariant,
} from "./convenient-action";
import { getSetting } from "./settings";
import { getActiveActor, sortByGroupAndLabel } from "./utils";
import { getVariant } from "./variants";

export type ContextMenuEntry = ConstructorParameters<
  typeof foundry.applications.ux.ContextMenu.implementation
>[2][0];

export function createActionsContextMenu(element: HTMLElement, actor: ActorPF2e) {
  const items = getActions(actor);
  const selector = "[data-statistic]:has([data-action]), .perception:has([data-action])";
  new foundry.applications.ux.ContextMenu.implementation(element, selector, items, {
    fixed: true,
    jQuery: false,
  });
}

export function getActions(actor?: ActorPF2e) {
  const groups = ["encounter", "exploration", "downtime", "other"];

  const actions = ConvenientAction.getAllActions();

  const items: ContextMenuEntry[] = sortByGroupAndLabel(
    actions.map((action) => actionPreprocess(action, actor)),
    groups,
  );

  items.push({
    group: "other",
    label: "pf2e-convenient-actions.other-action",
    onClick: async (_, element) => {
      const selection = await selectAction(actor, getParentStatistic(element));
      if (!selection) return;
      getVariant(selection.action, selection.event).then((p) =>
        actionPostprocess(p?.variant, {
          actors: actor || getActiveActor(),
          event: p?.event,
          skill: selection.statistic,
          statistic: selection.statistic,
        }),
      );
    },
  });
  return items;
}

function statisticMatchesAction(action: AbstractConvenientAction, statistic: string) {
  if (action.statistics === "all") return true;
  if (action.statistics.includes("any-lore") && isLore(statistic)) return true;
  return action.statistics.includes(statistic);
}

const isLore = (statistic: string) => statistic.endsWith("-lore");

function actionPostprocess(
  action?: ConvenientActionVariant,
  options: NonNullable<Parameters<ActionVariant["use"]>[0]> = {},
) {
  if (!action) return;
  if (
    action.parent?.slug === "escape" &&
    ["unarmed", "athletics", "acrobatics"].includes(options.statistic)
  ) {
    delete options.statistic;
    delete options.skill;
  }
  if (action.parent?.isAttack) {
    options.modifiers = [...(options.modifiers ?? []), ...attackModifiers()];
  }
  action.use(options);
}

function actionPreprocess(action: AbstractConvenientAction, actor?: ActorPF2e) {
  const hideTrained = getSetting("hide-trained-for-untrained-skills");
  return {
    label: action.label,
    icon: action.icon,
    classes: [
      action.variants.length > 1 ? ["ca-variants"] : [],
      action.isSecret ? ["ca-secret"] : [],
    ]
      .flat()
      .join(" "),
    group: action.group,
    onClick: (event: PointerEvent, element: HTMLElement) =>
      getVariant(action, event).then((p) =>
        actionPostprocess(p?.variant, {
          actors: actor || getActiveActor(),
          event: p?.event,
          skill: getParentStatistic(element),
          statistic: getParentStatistic(element),
        }),
      ),
    visible: (element: HTMLElement) => {
      const stat = getParentStatistic(element);
      if (!statisticMatchesAction(action, stat)) return false;
      if (!actor) return true;
      const predicate = action.predicate;
      if (predicate && !predicate.test(actor.getRollOptions())) return false;
      if (
        hideTrained &&
        actor.isOfType("character") &&
        action.isTrained &&
        (actor.getStatistic(stat)?.rank ?? 0) < 1
      )
        return false;
      return true;
    },
  };
}

const getParentStatistic = (element: HTMLElement) =>
  element.closest(".perception")
    ? "perception"
    : element.closest("[data-statistic]")?.dataset?.statistic;

function mapLabel(penalty: string, agile: boolean = false) {
  if (!agile) {
    return _loc("PF2E.MAPAbbreviationLabel", { penalty });
  }
  return `${_loc("PF2E.MAPAbbreviationLabel", { penalty })} (${_loc("PF2E.TraitAgile")})`;
}

function attackModifiers() {
  return [
    new game.pf2e.Modifier({
      label: mapLabel("−4", true),
      modifier: -4,
      predicate: ["map:increases:1", "agile"],
    }),
    new game.pf2e.Modifier({
      label: mapLabel("−8", true),
      modifier: -8,
      predicate: ["map:increases:2", "agile"],
    }),
    new game.pf2e.Modifier({
      label: mapLabel("−5"),
      modifier: -5,
      predicate: ["map:increases:1"],
    }),
    new game.pf2e.Modifier({
      label: mapLabel("−10"),
      modifier: -10,
      predicate: ["map:increases:2"],
    }),
  ];
}
