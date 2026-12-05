import { AbstractConvenientAction } from "./convenient-action";
import { first } from "./utils";

export async function getVariant(
  action: AbstractConvenientAction,
  event: PointerEvent | SubmitEvent,
) {
  const variants = action.variants;
  if (variants.length == 1) {
    return { variant: first(variants), event };
  }
  var choices = Object.fromEntries(
    variants
      .toSorted((a, b) => _loc(a.label).localeCompare(_loc(b.label), game.i18n.lang))
      .map((v) => [v.slug, _loc(v.label ?? v.slug)]),
  );
  const field = new foundry.data.fields.StringField({
    required: true,
    choices,
  });

  const res: { variant?: string; event: PointerEvent | SubmitEvent } =
    await foundry.applications.api.DialogV2.input({
      window: { title: "pf2e-convenient-actions.select-variant" },
      content: `<div>${field.toInput({ name: "variant" }).outerHTML}</div>`,
      ok: {
        label: "COMMON.Confirm",
        icon: "fa-solid fa-check",
        callback: (event, button) => {
          const variant = String(
            new foundry.applications.ux.FormDataExtended(button.form).object.variant,
          );
          return { variant, event };
        },
      },
    });
  return res && { variant: variants.find((v) => v.slug === res?.variant), event: res.event };
}
