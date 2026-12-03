import { getActions } from "./actions";

export function createActionsContextMenu(element: HTMLElement) {
    const items = getActions();
    const selector = "[data-statistic]:has([data-action])";
    new ContextMenu(element, selector, items, {
        relative: "cursor",
        classes: ["expand-down"],
        fixed: true,
        jQuery: false,
    });
}

export type ContextMenuEntry = {
    label: string;
    icon?: string;
    classes?: string;
    group?: string;
    onClick?: ContextMenuCallback;
    visible?: ContextMenuCondition | boolean;
};

type ContextMenuCondition = (element: HTMLElement) => boolean;
type ContextMenuCallback = (
    event: PointerEvent,
    element: HTMLElement,
) => unknown;

type ContextMenuOptions = {
    eventName?: string;
    onOpen?: ContextMenuCallback;
    onClose?: ContextMenuCallback;
    /** If true, the context menu is given a fixed position rather than being injected into the target. */
    fixed?: boolean;
    relative?: "target" | "cursor";
    classes?: string[];
    jQuery?: boolean;
    closeOnSelect?: boolean;
};

type ContextMenuRenderOptions = {
    event: Event;
    animate: boolean;
};

declare class ContextMenu {
    constructor(
        container: HTMLElement,
        selector: string,
        menuItems: ContextMenuEntry[],
        options?: ContextMenuOptions,
    );

    static create(
        app: Application,
        html: HTMLElement,
        selector: string,
        menuItems: ContextMenuEntry[],
        options?: { hookname: string },
    ): ContextMenu;
}
