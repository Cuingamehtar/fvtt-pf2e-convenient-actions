import {
  Action,
  ActionVariant,
  ActorPF2e,
  Modifier,
  SimpleAction,
} from "@7h3laughingman/pf2e-types";

import { getActiveActor } from "./utils";
import { getVariant } from "./variants";

export type ContextMenuEntry = ConstructorParameters<
  typeof foundry.applications.ux.ContextMenu.implementation
>[2][0];

export function getActions(actor?: ActorPF2e) {
  const groups = ["encounter", "exploration", "downtime"];

  const actions = game.pf2e.actions.contents.filter((a) => !isSimpleAction(a));

  const items: ContextMenuEntry[] = actions
    .map((action) => actionPreprocess(action, actor))
    .toSorted(
      (a, b) =>
        groups.indexOf(a.group) - groups.indexOf(b.group) ||
        _loc(a.label).localeCompare(_loc(b.label), game.i18n.lang),
    );

  return items;
}

const isSimpleAction = (action: Action): action is SimpleAction =>
  action.constructor.name === "SimpleAction";

const hasVariants = (action: Action) => action.variants.size > 0;

function getActionStatistics(action: Action) {
  if (isSimpleAction(action)) return [];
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
  if (action.traits.includes("downtime")) return "fa-regular fa-sun";
}

const isLore = (statistic: string) => statistic.endsWith("-lore");

function executeAction<A extends Action | ActionVariant>(
  action?: A,
  options: NonNullable<Parameters<ActionVariant["use"]>[0]> = {},
) {
  if (!action) return;
  if (action.traits.includes("attack")) {
    const modifiers: Modifier[] = [
      new game.pf2e.Modifier({
        label: _loc("PF2E.MAPAbbreviationLabel", { penalty: "−5" }),
        modifier: -5,
        predicate: ["map:1"],
      }),
      new game.pf2e.Modifier({
        label: _loc("PF2E.MAPAbbreviationLabel", { penalty: "−10" }),
        modifier: -10,
        predicate: ["map:2"],
      }),
    ];
    options.modifiers = [...(options.modifiers ?? []), ...modifiers];
  }
  action.use(options);
}

function actionPreprocess(action: Action, actor?: ActorPF2e) {
  const getParentStatistic = (element: HTMLElement) =>
    element.closest(".perception")
      ? "perception"
      : element.closest("[data-statistic]")?.dataset?.statistic;

  return {
    label: action.name,
    icon: getIcon(action),
    classes: hasVariants(action) ? "ca-variants" : undefined,
    group: action.traits.includes("exploration")
      ? "exploration"
      : action.traits.includes("downtime")
        ? "downtime"
        : "encounter",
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
