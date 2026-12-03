"use strict";
(() => {
  var __defProp = Object.defineProperty;
  var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

  // src/actions.ts
  function getActions() {
    const actions = game.pf2e.actions.contents;
    const items = actions.map((action) => {
      const skills = getActionStatistics(action);
      const getParentStatistic = /* @__PURE__ */ __name((element) => element.closest("[data-statistic]")?.dataset?.statistic, "getParentStatistic");
      return {
        label: action.name,
        icon: getIcon(action),
        group: action.traits.includes("exploration") ? "exploration" : action.traits.includes("downtime") ? "downtime" : "encounter",
        onClick: /* @__PURE__ */ __name((event, element) => action.use({
          actors: _token?.actor ?? game.user.character,
          event,
          skill: getParentStatistic(element)
        }), "onClick"),
        visible: /* @__PURE__ */ __name((element) => skills === "all" || skills.includes(getParentStatistic(element)), "visible")
      };
    });
    return items;
  }
  __name(getActions, "getActions");
  var isSingleCheckAction = /* @__PURE__ */ __name((action) => action.constructor.name === "SingleCheckAction", "isSingleCheckAction");
  function getActionStatistics(action) {
    if (isSingleCheckAction(action)) {
      if (action.slug === "aid") return "all";
      return Array.isArray(action.statistic) ? action.statistic : [action.statistic];
    }
    return [];
  }
  __name(getActionStatistics, "getActionStatistics");
  function getIcon(action) {
    if (action.cost) {
      const c = action.cost;
      return `ca-icon ${c === 1 ? "one-action" : c === 2 ? "two-actions" : c === 3 ? "three-actions" : c}`;
    }
  }
  __name(getIcon, "getIcon");

  // src/context-menu.ts
  function createActionsContextMenu(element) {
    const items = getActions();
    const selector = "[data-statistic]:has([data-action])";
    new ContextMenu(element, selector, items, {
      relative: "cursor",
      classes: ["expand-down"],
      fixed: true,
      jQuery: false
    });
  }
  __name(createActionsContextMenu, "createActionsContextMenu");

  // src/module.ts
  var MODULE_ID = "pf2e-convenient-actions";
  Hooks.on("renderCharacterSheetPF2e", (sheet) => {
    const { form } = sheet;
    createActionsContextMenu(form);
  });
})();
//# sourceMappingURL=pf2e-convenient-actions.js.map
