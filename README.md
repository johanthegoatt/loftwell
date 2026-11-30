# Loftwell

[![test](https://github.com/johanthegoatt/loftwell/actions/workflows/test.yml/badge.svg)](https://github.com/johanthegoatt/loftwell/actions/workflows/test.yml)

Put in your loft size and what's already up there, and Loftwell works out how many rolls of mineral-wool insulation to buy to reach the recommended depth, how to lay them between and over the joists, and how much it cuts the heat lost through the roof. It draws a section through the loft floor to scale so you can see the existing layer and the top-up against the target. Everything runs in your browser — nothing is uploaded.

With **Woolly the loft roll**, who keeps you from squashing it.

## What it works out

- **The top-up** — the recommended depth is about **270 mm** of mineral wool. If there's already some down, Loftwell tops it up to 270 rather than starting again, and tells you when you're already there.
- **How to lay it** — the first layer fills **between the joists**; once that's level with the top of the joists, the rest goes **over the joists at right angles**, so the timber is covered too (bare joists are a cold line across the ceiling). Loftwell splits the depth into the "between" and "over" layers.
- **The rolls** — loft roll is sold by how much floor one roll covers at its thickness, so the rolls are the loft area over that coverage, times the number of layers the top-up takes at the roll you're buying.
- **The heat loss** — the U-value (heat through the ceiling per m² per degree) before and after, worked out from the depth and the wool's conductivity, and the percentage drop in roof heat loss, checked against the Building Regs benchmark.

## Why the numbers

The **270 mm** recommended depth, the **between-and-over-joists** method and the eaves-ventilation reminder follow the **Energy Saving Trust** and the **National Insulation Association**. The **0.16 W/m²K** benchmark is the **Building Regulations Approved Document L** target U-value for an insulated roof. U-values are worked out from the insulation depth and a mineral-wool conductivity of **0.044 W/mK**, with a rough fixed allowance for the ceiling build and the air surfaces — a planning figure, not a full SAP calculation. Roll coverages are mid-range manufacturer figures (about 8.0 m² for a 100 mm roll, 5.6 m² for 170 mm, 4.7 m² for 200 mm) and every figure is editable, so check the pack and don't squash the wool — pressed-down wool is thinner wool.

## Run it

Open `index.html` in a browser. No build, no server, no dependencies.

## Test

```
npm test
```

Runs the engine tests (`node --test`) over `src/core.js`, which holds the sums with no DOM, so the maths is checked on its own.

## Licence

MIT.
