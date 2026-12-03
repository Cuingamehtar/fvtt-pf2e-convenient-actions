import { ActorPF2e } from "@7h3laughingman/pf2e-types";
import { getActions } from "./actions";

export function createActionsContextMenu(
    element: HTMLElement,
    actor: ActorPF2e,
) {
    const items = getActions(actor);
    const selector = "[data-statistic]:has([data-action])";
    new foundry.applications.ux.ContextMenu.implementation(
        element,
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
