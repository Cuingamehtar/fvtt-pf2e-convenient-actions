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
    list.push({ slug, label: value.label, group: "PF2E.SkillLabel" });
  }

  // lore
  for (const lore of Object.values(actor.skills).filter((s) => s.lore)) {
    list.push({ slug: lore.slug, label: lore.label, group: "PF2E.SkillLore" });
  }

  list.push({
    slug: "perception",
    label: "PF2E.Item.Class.FIELDS.perception.label",
    group: "PF2E.Item.Class.FIELDS.perception.label",
  });

  // saves
  list.push({
    slug: "fortitude",
    label: "PF2E.Item.Class.FIELDS.savingThrows.fortitude.label",
    group: "PF2E.SavingThrow",
  });
  list.push({
    slug: "reflex",
    label: "PF2E.Item.Class.FIELDS.savingThrows.reflex.label",
    group: "PF2E.SavingThrow",
  });
  list.push({
    slug: "will",
    label: "PF2E.Item.Class.FIELDS.savingThrows.will.label",
    group: "PF2E.SavingThrow",
  });

  // spellcasting
  for (const { entry } of actor.spellcasting.collections.values()) {
    const statistic = entry.statistic;
    if (statistic) {
      list.push({
        slug: statistic.slug,
        label: entry.name,
        group: "PF2E.Actor.Creature.Spellcasting.ShortLabel",
      });
    }
  }

  return list;
}
