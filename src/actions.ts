import { Action, SingleCheckAction } from "@7h3laughingman/pf2e-types";
import { ContextMenuEntry } from "./context-menu";

export function getActions() {
    const actions = game.pf2e.actions.contents;

    const items: ContextMenuEntry[] = actions.map((action) => {
        const skills = getActionStatistics(action);
        const getParentStatistic = (element: HTMLElement) =>
            element.closest("[data-statistic]")?.dataset?.statistic;
        return {
            label: action.name,
            icon: getIcon(action),
            group: action.traits.includes("exploration")
                ? "exploration"
                : action.traits.includes("downtime")
                  ? "downtime"
                  : "encounter",
            onClick: (event, element) =>
                action.use({
                    actors: _token?.actor ?? game.user.character,
                    event,
                    skill: getParentStatistic(element),
                }),
            visible: (element) =>
                skills === "all" ||
                skills.includes(getParentStatistic(element)),
        };
    });
    return items;
}

const isSingleCheckAction = (action: Action): action is SingleCheckAction =>
    action.constructor.name === "SingleCheckAction";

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
}
