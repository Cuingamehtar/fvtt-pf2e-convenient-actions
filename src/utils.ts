import { CreaturePF2e } from "@7h3laughingman/pf2e-types";

export function splitListString(
  str: string,
  { delimiter = ",", uniqueResult = true } = {},
): string[] {
  const list = str
    .split(delimiter)
    .map((el) => el.trim())
    .filter((el) => el !== "");
  return uniqueResult ? unique(list) : list;
}

export const unique = <T>(list: T[]) => Array.from(new Set(list));

export function getActiveActor() {
  const actors = game.user
    .getActiveTokens()
    .flatMap((t) => (t.actor && t.actor.isOfType("character", "npc") ? t.actor : []));
  return actors[0] ?? game.user.character;
}

export function getActorStatistics(actor: CreaturePF2e) {
  const list: { slug: string; label: string; group: string }[] = [];

  // skills
  for (const [slug, value] of Object.entries(CONFIG.PF2E.skills)) {
    list.push({ slug, label: value.label, group: "skill" });
  }

  // lore
  for (const lore of Object.values(actor.skills).filter((s) => s.lore)) {
    list.push({ slug: lore.slug, label: lore.label, group: "lore" });
  }

  list.push({
    slug: "perception",
    label: "PF2E.Item.Class.FIELDS.perception.label",
    group: "perception",
  });

  // saves
  list.push({
    slug: "fortitude",
    label: "PF2E.Item.Class.FIELDS.savingThrows.fortitude.label",
    group: "save",
  });
  list.push({
    slug: "reflex",
    label: "PF2E.Item.Class.FIELDS.savingThrows.reflex.label",
    group: "save",
  });
  list.push({
    slug: "will",
    label: "PF2E.Item.Class.FIELDS.savingThrows.will.label",
    group: "save",
  });

  // class DCs
  if (actor.isOfType("character"))
    for (const c of Object.values(actor.classDCs)) {
      list.push({
        slug: c.slug,
        label: c.label,
        group: "class",
      });
    }

  // spellcasting
  for (const { entry } of actor.spellcasting.collections.values()) {
    if (!["focus", "prepared", "spontaneous", "innate"].includes(entry.category)) continue;
    const statistic = entry.statistic;
    if (statistic) {
      list.push({
        slug: statistic.slug,
        label: entry.name,
        group: "spellcasting",
      });
    }
  }

  return list;
}

export function sortByGroupAndLabel<T extends { group: string; label: string }>(
  elements: T[],
  groupOrder: string[],
) {
  const groupDiff = (a: T, b: T) => groupOrder.indexOf(a.group) - groupOrder.indexOf(b.group);
  const labelDiff = (a: T, b: T) => _loc(a.label).localeCompare(_loc(b.label), game.i18n.lang);
  return elements.toSorted((a, b) => groupDiff(a, b) || labelDiff(a, b));
}

export const actionGroupLabel: Record<string, string> = {
  encounter: "PF2E.TabActionsEncounterLabel",
  exploration: "PF2E.TabActionsExplorationLabel",
  downtime: "PF2E.TabActionsDowntimeLabel",
  other: "pf2e-convenient-actions.action-category-other",
};

export const statisticGroupLabel: Record<string, string> = {
  skill: "PF2E.SkillLabel",
  lore: "PF2E.SkillLore",
  perception: "PF2E.Item.Class.FIELDS.perception.label",
  save: "PF2E.SavingThrow",
  class: "TYPES.Item.class",
  spellcasting: "PF2E.Actor.Creature.Spellcasting.ShortLabel",
};

export const last = <T>(arr: T[]) => arr[arr.length - 1];
export const first = <T>(arr: T[]) => arr[0];
