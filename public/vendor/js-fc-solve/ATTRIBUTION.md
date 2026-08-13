# js-fc-solve (vendored)

These files are the pre-built JavaScript/WebAssembly distribution of
[Freecell Solver](https://github.com/shlomif/fc-solve) by Shlomi Fish,
compiled to JS/WASM with Emscripten ("js-fc-solve"). They are not
published on npm, so they were downloaded directly from the official
demo site:

    https://fc-solve.shlomifish.org/js/

Files included:

- `require.js` — RequireJS (AMD module loader), MIT License,
  https://github.com/requirejs/requirejs
- `libfreecell-solver.min.js` / `libfreecell-solver.wasm` — the
  Freecell Solver engine compiled to WebAssembly
- `web-fc-solve.js`, `web-fcs-api-base.js`, `fcs-validate.js`,
  `capitalize-cards.js`, `web-fc-solve--expand-moves.js`,
  `french-cards.js`, `prange.js` — supporting JS modules from the same
  distribution

Freecell Solver is distributed under the MIT/Expat License, Copyright
(c) Shlomi Fish. See https://fc-solve.shlomifish.org/docs/distro/COPYING.html
for the full license text.

Note: the asm.js fallback (`libfreecell-solver-asm.js`) from the
original distribution was intentionally omitted here; this app targets
WebAssembly-capable browsers only.
