import {
  Action,
  ActionVariant,
  Predicate,
  PredicateStatement,
  SimpleAction,
} from "@7h3laughingman/pf2e-types";

import { getSetting } from "./settings";
import { first, last } from "./utils";
import { WorkbenchSupport } from "./workbench";

type ActionGroup = "encounter" | "exploration" | "downtime" | "other";

const trainedActions = new Set([
  "maneuver-in-flight",
  "squeeze",
  "decipher-writing",
  "identify-magic",
  "learn-a-spell",
  "disarm",
  "disable-device",
  "hack",
  "craft",
  "earn-income",
  "feint",
  "treat-disease",
  "treat-poison",
  "treat-wounds",
  "drive",
  "navigate",
  "plot-course",
  "run-over",
  "stop",
  "stunt",
  "take-control",
  "create-forgery",
  "cover-tracks",
  "track",
  "pick-a-lock",
]);

export abstract class AbstractConvenientAction {
  get icon(): string | undefined {
    const cost = this.cost;
    if (!Array.isArray(cost)) {
      return costClass[cost];
    }
    const [from, to] = cost;
    if (from === 1 && to === 2) return `ca-icon pf-action one-to-two-actions`;
    if (from === 1 && to === 3) return `ca-icon pf-action one-to-three-actions`;
    if (from === 2 && to === 3) return `ca-icon pf-action two-to-three-actions`;
  }
  get cost() {
    if (this.group == "exploration") return "exploration";
    if (this.group == "downtime") return "downtime";

    const costs = this.variants
      .map((v) => v.cost)
      .filter((c) => typeof c !== "undefined")
      .toSorted(compareCost);
    if (first(costs) === last(costs)) return first(costs);
    return [first(costs), last(costs)] as [
      Exclude<ActionCost, "downtime">,
      Exclude<ActionCost, "free">,
    ];
  }
  abstract get slug(): string;
  abstract get label(): string;
  abstract get variants(): ConvenientActionVariant[];
  abstract get statistics(): string[] | "all";
  abstract get group(): ActionGroup;
  abstract get isSecret(): boolean;
  abstract get isAttack(): boolean;
  abstract get isTrained(): boolean;
  get predicate(): Predicate | null {
    if (getSetting("hide-exploration-downtime-in-combat")) {
      const group = this.group;
      if (group === "exploration" || group === "downtime") {
        return new game.pf2e.Predicate([{ not: "encounter" }]);
      }
    }
    return null;
  }

  get canOverrideStatistics(): boolean {
    return true;
  }
}

export class ConvenientAction extends AbstractConvenientAction {
  #action: Action;
  constructor(action: Action) {
    super();
    this.#action = action;
  }
  get isSecret(): boolean {
    return this.#action.traits.includes("secret");
  }
  get isAttack(): boolean {
    return this.#action.traits.includes("attack");
  }

  get group(): ActionGroup {
    return this.#action.traits.includes("exploration")
      ? "exploration"
      : this.#action.traits.includes("downtime")
        ? "downtime"
        : "encounter";
  }
  get cost() {
    if (typeof this.#action.cost !== "undefined") {
      if (this.#action.cost === 0) return "free";
      return this.#action.cost;
    }
    return super.cost;
  }

  get icon(): string | undefined {
    if (this.slug === "lie") return "ca-icon pf-action three-actions";
    return super.icon;
  }
  get slug(): string {
    return this.#action.slug;
  }
  get label(): string {
    return this.#action.name;
  }
  get variants(): ConvenientActionVariant[] {
    const variants = [...this.#action.variants.entries()].map(
      ([key, variant]) =>
        new ConvenientActionVariant(key, variant.name ?? key, use(variant), {
          cost: variant.cost === 0 ? "free" : variant.cost,
          parent: this,
        }),
    );
    if (variants.length > 0) return variants;
    return [
      new ConvenientActionVariant(this.slug, this.label, use(this.#action), {
        cost: this.#action.cost === 0 ? "free" : this.#action.cost,
        parent: this,
      }),
    ];
  }
  get statistics(): string[] | "all" {
    const action = this.#action;
    if (isSimpleAction(action)) return [];
    if (this.slug === "encouraging-words") return []; // TODO: add toggle for stamina actions
    if (this.slug === "aid") return "all";

    const statistic = "statistic" in action ? action.statistic : [];
    const stats = Array.isArray(statistic) ? statistic : [String(statistic)];
    if (this.slug === "recall-knowledge") {
      stats.push("any-lore");
      stats.push("computers");
      stats.push("piloting");
    }
    if (this.slug === "earn-income") {
      stats.push("any-lore");
    }
    return stats;
  }
  get canOverrideStatistics(): boolean {
    return true;
  }
  get isTrained() {
    return trainedActions.has(this.#action.slug);
  }
  get predicate() {
    // For now trivial until proper predicates are added.
    return super.predicate;
  }

  static getAllActions() {
    const actions: AbstractConvenientAction[] = game.pf2e.actions.contents
      .filter((a) => !(isSimpleAction(a) || WorkbenchSupport.shouldBeReplaced(a.slug)))
      .map((action) => new ConvenientAction(action));
    for (const a of WorkbenchSupport.getActions()) {
      actions.push(a);
    }
    return actions;
  }
}

export class ConvenientActionGeneric extends AbstractConvenientAction {
  #label: string;
  #slug: string;
  #variants: ConvenientActionVariant[];
  #statistics: string[] | "all";
  #group: ActionGroup;
  #secret: boolean;
  #attack: boolean;
  #canOverrideStatistics: boolean;
  #predicate: PredicateStatement[] | undefined;
  #trained: boolean;

  constructor(
    slug: string,
    label: string,
    statistics: string[] | "all",
    group: ActionGroup,
    variants: ConvenientActionVariant[] | ConvenientActionVariant,

    options: {
      secret?: boolean;
      override?: boolean;
      predicate?: PredicateStatement[];
      attack?: boolean;
      trained?: boolean;
    } = {},
  ) {
    super();

    this.#slug = slug;
    this.#label = label;
    this.#statistics = statistics;
    this.#group = group;
    this.#variants = (Array.isArray(variants) ? variants : [variants]).map((v) => {
      v.parent = this;
      return v;
    });
    this.#secret = options?.secret ?? false;
    this.#attack = options?.attack ?? false;
    this.#canOverrideStatistics = options?.override ?? true;
    this.#predicate = options?.predicate;
    this.#trained = options?.trained ?? false;
  }

  get slug(): string {
    return this.#slug;
  }
  get label(): string {
    return this.#label;
  }
  get variants(): ConvenientActionVariant[] {
    return this.#variants;
  }
  get statistics(): string[] | "all" {
    return this.#statistics;
  }
  get group(): ActionGroup {
    return this.#group;
  }
  get isSecret(): boolean {
    return this.#secret;
  }
  get isAttack(): boolean {
    return this.#attack;
  }
  get isTrained() {
    return this.#trained;
  }
  get canOverrideStatistics(): boolean {
    return this.#canOverrideStatistics;
  }
  get predicate() {
    if (!this.#predicate) return super.predicate;

    return new game.pf2e.Predicate([...(super.predicate ?? []), ...this.#predicate]);
  }
}

export class ConvenientActionVariant {
  label: string;
  slug: string;
  cost?: ActionCost;
  parent?: AbstractConvenientAction;
  #usage: (pars: Parameters<Action["use"]>[0]) => void;

  constructor(
    slug: string,
    label: string,
    usage: (pars: Parameters<Action["use"]>[0]) => void,
    options: { cost?: ActionCost; parent?: AbstractConvenientAction } = {},
  ) {
    this.label = label;
    this.slug = slug;
    this.#usage = usage;
    this.cost = options?.cost;
    this.parent = options?.parent;
  }

  use(pars: Parameters<Action["use"]>[0]) {
    this.#usage(pars);
  }
}

export const isSimpleAction = (action: Action): action is SimpleAction =>
  action.constructor.name === "SimpleAction";

const never: PredicateStatement[] = ["never", { not: "never" }];

const ACTION_COSTS = ["free", "reaction", 1, 2, 3, "exploration", "downtime"] as const;
type ActionCost = (typeof ACTION_COSTS)[number];

const compareCost = (a: ActionCost, b: ActionCost) =>
  ACTION_COSTS.indexOf(a) - ACTION_COSTS.indexOf(b);

function inEncounter(c?: ActionCost) {
  return c !== "exploration" && c !== "downtime";
}

const use = (action: Action | ActionVariant) => (options: Parameters<Action["use"]>[0]) =>
  action.use(options);

const costClass = {
  1: "ca-icon pf-action one-action",
  2: "ca-icon pf-action two-actions",
  3: "ca-icon pf-action three-actions",
  free: "ca-icon pf-action free",
  reaction: "ca-icon pf-action reaction",
  exploration: "fa-solid fa-hourglass",
  downtime: "fa-regular fa-clock",
};
