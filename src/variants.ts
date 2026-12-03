import { Action } from "@7h3laughingman/pf2e-types";

export async function getVariant(action: Action) {
    const variants = action.variants;
    if (variants.size == 0) {
        return action;
    }
    var choices = Object.fromEntries(
        variants.entries().map(([k, v]) => [k, _loc(v.name ?? v.slug)]),
    );
    const field = new foundry.data.fields.StringField({
        choices,
        initial: Object.values(choices).toSorted((a, b) =>
            a.localeCompare(b, game.i18n.lang),
        )[0],
    });

    const res: { variant?: string } =
        await foundry.applications.api.DialogV2.input({
            window: { title: "Select Variant" },
            content: `<div>${field.toInput({ name: "variant" }).outerHTML}</div>`,
            ok: { label: "Confirm", icon: "fa-solid fa-check" },
        });
    return res?.variant ? variants.get(res.variant) : undefined;
}
