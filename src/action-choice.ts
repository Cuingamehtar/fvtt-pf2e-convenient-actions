import { CreaturePF2e } from "@7h3laughingman/pf2e-types";

import { statisticsField } from "./act-enricher";
import { ConvenientAction } from "./convenient-action";
import { actionGroupLabel, sortByGroupAndLabel } from "./utils";

export async function selectAction(actor?: CreaturePF2e, defaultStatistic?: string) {
  if (!actor) return undefined;
  const statisticField = statisticsField(actor, defaultStatistic);
  if (!statisticField) return undefined;

  const actions = ConvenientAction.getAllActions();

  const actionField = new foundry.data.fields.StringField({
    required: true,
    choices: Object.fromEntries(
      sortByGroupAndLabel(
        actions.map((a) => ({
          slug: a.slug,
          label: a.label,
          group: a.group,
        })),
        ["encounter", "exploration", "downtime", "other"],
      ).map((a) => [a.slug, { label: a.label, group: actionGroupLabel[a.group] }]),
    ),
  });

  const res: { statistic: string; action: string; event: PointerEvent | SubmitEvent } | null =
    await foundry.applications.api.DialogV2.input({
      window: { title: "pf2e-convenient-actions.select-action" },
      content:
        statisticField.toFormGroup(
          { label: _loc("pf2e-convenient-actions.statistic") },
          { name: "statistic", localize: true },
        ).outerHTML +
        actionField.toFormGroup(
          { label: _loc("PF2E.ActionTypeAction") },
          { name: "action", localize: true },
        ).outerHTML,
      ok: {
        label: "COMMON.Confirm",
        icon: "fa-solid fa-check",
        callback: (event, button) => {
          const form = new foundry.applications.ux.FormDataExtended(button.form).object;
          return { statistic: String(form.statistic), action: String(form.action), event };
        },
      },
    });
  if (!res) return;
  const action = actions.find((a) => a.slug === res.action);
  return (
    action && {
      action,
      statistic: res.statistic,
      event: res.event,
    }
  );
}
