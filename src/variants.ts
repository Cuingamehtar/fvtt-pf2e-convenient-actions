import { Action } from "@7h3laughingman/pf2e-types";

export async function getVariant(params: { action: Action; event: PointerEvent }) {
  const variants = params.action.variants;
  if (variants.size == 0) {
    return params;
  }
  var choices = Object.fromEntries(
    [...variants.entries()]
      .map(([k, v]) => [k, _loc(v.name ?? v.slug)])
      .toSorted(([, a], [, b]) => a.localeCompare(b, game.i18n.lang)),
  );
  const field = new foundry.data.fields.StringField({
    required: true,
    choices,
    initial: Object.entries(choices).toSorted(([, a], [, b]) =>
      a.localeCompare(b, game.i18n.lang),
    )[0][0],
  });

  const res: { variant?: string } = await foundry.applications.api.DialogV2.input({
    window: { title: "pf2e-convenient-actions.select-variant" },
    content: `<div>${field.toInput({ name: "variant" }).outerHTML}</div>`,
    ok: { label: "COMMON.Confirm", icon: "fa-solid fa-check" },
  });
  const variant = res?.variant ? variants.get(res.variant) : undefined;
  return variant && { action: variant, event: params.event };
}
