import { Action, SingleCheckAction } from "@7h3laughingman/pf2e-types";
import { getVariant } from "./variants";

type ContextMenuEntry = ConstructorParameters<
    typeof foundry.applications.ux.ContextMenu.implementation
>[2][0];

export function getActions(actor?: ActorPF2e) {
    const actions = game.pf2e.actions.contents;

    const items: ContextMenuEntry[] = actions.map((action) => {
        const skills = getActionStatistics(action);
        const getParentStatistic = (element: HTMLElement) =>
            element.closest("[data-statistic]")?.dataset?.statistic;
        return {
            label: action.name,
            icon: getIcon(action),
            classes: hasVariants(action) ? "ca-variants" : undefined,
            group: action.traits.includes("exploration")
                ? "exploration"
                : action.traits.includes("downtime")
                  ? "downtime"
                  : "encounter",
            onClick: (event, element) =>
                getVariant(action).then((v) =>
                    v?.use({
                        actors:
                            actor ||
                            canvas.tokens.controlled.map((t) => t.actor) ||
                            game.user.character,
                        event,
                        skill: getParentStatistic(element),
                    }),
                ),
            visible: (element) =>
                skills === "all" ||
                skills.includes(getParentStatistic(element)),
        };
    });
    return items;
}

const isSingleCheckAction = (action: Action): action is SingleCheckAction =>
    action.constructor.name === "SingleCheckAction";

const hasVariants = (action: Action) => action.variants.size > 0;

function getActionStatistics(action: Action) {
    if (isSingleCheckAction(action)) {
        if (action.slug === "aid") return "all";
        return Array.isArray(action.statistic)
            ? action.statistic
            : [action.statistic];
    }
    return [];
}

function getIcon(action: Action) {
    if (action.cost) {
        const c = action.cost;
        return `ca-icon ${
            c === 1
                ? "one-action"
                : c === 2
                  ? "two-actions"
                  : c === 3
                    ? "three-actions"
                    : c
        }`;
    }
    if (action.traits.includes("exploration")) return "fa-solid fa-hourglass";
    if (action.traits.includes("downtime")) return "fa-solid fa-sun";
}
