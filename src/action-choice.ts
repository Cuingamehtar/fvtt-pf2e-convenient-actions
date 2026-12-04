import { ActorPF2e } from "@7h3laughingman/pf2e-types";

import { statisticsField } from "./act-enricher";
import { actionGroup, isSimpleAction } from "./actions";
import { actionGroupLabel, sortByGroupAndLabel } from "./utils";

export async function selectAction(actor?: ActorPF2e, defaultStatistic?: string) {
  if (!actor) return undefined;
  const statisticField = statisticsField(actor, defaultStatistic);
  if (!statisticField) return undefined;

  const actionField = new foundry.data.fields.StringField({
    required: true,
    choices: Object.fromEntries(
      sortByGroupAndLabel(
        [...game.pf2e.actions.values()]
          .filter((a) => !isSimpleAction(a))
          .map((a) => ({
            slug: a.slug,
            label: a.name,
            group: actionGroup(a),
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
  const action = game.pf2e.actions.get(res.action ?? "");
  return (
    action && {
      action,
      statistic: res.statistic,
      event: res.event,
    }
  );
}
