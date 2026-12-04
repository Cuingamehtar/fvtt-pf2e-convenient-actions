import { Action, ActionVariant, ActorPF2e, SimpleAction } from "@7h3laughingman/pf2e-types";

import { selectAction } from "./action-choice";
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

  const actions = game.pf2e.actions.contents.filter((a) => !isSimpleAction(a));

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
      getVariant({ action: selection.action, event: selection.event }).then((p) =>
        executeAction(p?.action, {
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

export const isSimpleAction = (action: Action): action is SimpleAction =>
  action.constructor.name === "SimpleAction";

const hasVariants = (action: Action) => action.variants.size > 0;

function getActionStatistics(action: Action) {
  if (isSimpleAction(action)) return [];
  if (action.slug === "encouraging-words") return []; // TODO: add toggle for stamina actions
  if (action.slug === "aid") return "all";
  return Array.isArray(action.statistic) ? action.statistic : [action.statistic];
}

function statisticMatchesAction(action: Action, statistic: string) {
  if (action.slug === "aid") return true;
  if (action.slug === "recall-knowledge" && isLore(statistic)) return true;
  return getActionStatistics(action).includes(statistic);
}

function getIcon(action: Action) {
  if (action.slug === "drive") return "ca-icon one-to-three-actions";
  if (action.slug === "lie") return "ca-icon three-actions";
  if (action.cost) {
    const c = action.cost;
    return `ca-icon ${
      c === 1 ? "one-action" : c === 2 ? "two-actions" : c === 3 ? "three-actions" : c
    }`;
  }
  if (action.traits.includes("exploration")) return "fa-solid fa-hourglass";
  if (action.traits.includes("downtime")) return "fa-regular fa-clock";
}

const isLore = (statistic: string) => statistic.endsWith("-lore");

function executeAction<A extends Action | ActionVariant>(
  action?: A,
  options: NonNullable<Parameters<ActionVariant["use"]>[0]> = {},
) {
  if (!action) return;
  if (action.traits.includes("attack")) {
    options.modifiers = [...(options.modifiers ?? []), ...attackModifiers()];
  }
  action.use(options);
}

function actionPreprocess(action: Action, actor?: ActorPF2e) {
  return {
    label: action.name,
    icon: getIcon(action),
    classes: [
      hasVariants(action) ? ["ca-variants"] : [],
      action.traits.includes("secret") ? ["ca-secret"] : [],
    ]
      .flat()
      .join(" "),
    group: actionGroup(action),
    onClick: (event: PointerEvent, element: HTMLElement) =>
      getVariant({ action, event }).then((p) =>
        executeAction(p?.action, {
          actors: actor || getActiveActor(),
          event: p?.event,
          skill: getParentStatistic(element),
          statistic: getParentStatistic(element),
        }),
      ),
    visible: (element: HTMLElement) => statisticMatchesAction(action, getParentStatistic(element)),
  };
}

export function actionGroup(action: Action) {
  return action.traits.includes("exploration")
    ? "exploration"
    : action.traits.includes("downtime")
      ? "downtime"
      : "encounter";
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
