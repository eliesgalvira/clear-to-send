# Clear to Send

Interactive companion for Anàlisi i Avaluació de Xarxes (AAX, UPC ETSETB 230066): birth-death queues, Erlang B and C, optimal flow bifurcation, Aloha and CSMA.

```sh
pnpm install
pnpm dev      # http://localhost:5173
pnpm check    # typecheck, lint, format, tests
```

The formulas live in `src/domain` and `src/domain/exams.test.ts` checks them against answers from real AAX finals, the 2021 practical control and Labs 2 to 4. `pnpm shots` (with `pnpm dev` running) saves full-page screenshots at 1440, 1080 and 390 px into `shots/` and fails on console errors or horizontal overflow.

Product and design decisions: [PRODUCT.md](PRODUCT.md), [DESIGN.md](DESIGN.md).
