# ASCII glyph grids

Precomputed by `system/scripts/ascii/` (gen8.cjs, gen15.cjs). The JSON files are what ships; regenerate only
when a source image changes.

Files: portrait, sketch (footer drawing), maomao-small, miku-small, teto-small (footer cameos).

Each file has one object per theme:

    { "dark": Grid, "light": Grid }

    Grid = {
      cols: number,    // glyphs per row
      rows: number,    // number of rows
      w:    number,    // font weight to draw with (400, 500, 600, 700)
      g:    string,    // glyphs, row-major, length cols*rows; ' ' means empty (skip it)
      c:    string,    // colour key per glyph, same length and order as g; one character per cell
      pal:  string[]   // hex colours; the colour for key k is pal[ALPHA.indexOf(k)]
    }

    ALPHA = printable ASCII 33..126 without < > & \ " '   (94 - 6 = 88 chars, in code order)

Render rule (as in the v15 template): for row r take g.slice(r*cols, (r+1)*cols); for each non-space glyph j,
fill with pal[ALPHA.indexOf(c[j])] at x = (j % cols) * cellWidth, y = floor(j / cols) * cellHeight.
Cell width is 0.6em of a monospace font; row height follows the figure's box aspect.

Note: gen8.cjs also writes full-size maomao/miku/teto JSON. Those are not used by the site and were removed; delete them again after
regenerating (gen15.cjs produces the -small cameos from the same sources).
