# Third-party notices

## Cyberpunk hero shader

The `cyberpunk` variant inside `src/components/common/HeroShader.jsx` is adapted
from **"#curiouslyminded — 1_LiveShaderCodingSession"** by Eliza SJ
(https://www.elizasj.com/) and ilithya (https://www.ilithya.rocks/), published
at https://codepen.io/ilithya/pen/KKgazXp.

Only the uniform names were shortened (`u_resolution` → `uRes`,
`u_time` → `uTime`); the maths and palette follow the original. The original is
MIT licensed:

```
The MIT License (MIT)

Copyright (c) 2026 ilithya (https://codepen.io/ilithya/pen/KKgazXp)

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## Lo-fi hero shader

The `lofi` variant inside `src/components/common/HeroShader.jsx` is adapted
from **"Maybe Coffee"** by Matthias Hurrle (@atzedent), published at
https://codepen.io/atzedent/pen/vYrbzXL.

The maths and sepia palette are unchanged; it was ported from GLSL ES 3.00
(WebGL2) to ES 1.00 (WebGL1) with mechanical edits only. The original is MIT
licensed:

```
The MIT License (MIT)

Copyright (c) 2026 Matthias Hurrle (https://codepen.io/atzedent/pen/vYrbzXL)

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## Red Oak hero shader (garden theme)

The `garden` variant inside `src/components/common/HeroShader.jsx` (shown in
the theme picker as **Red Oak**) is adapted from **"Red Oak"** by Darryl
Huffman, published at https://codepen.io/darrylhuffman/pen/OjjPBN.

The grain maths is unchanged; the fixed red base colour is replaced with the
active theme's accent so the effect matches the theme. The original is MIT
licensed:

```
The MIT License (MIT)

Copyright (c) 2026 Darryl Huffman (https://codepen.io/darrylhuffman/pen/OjjPBN)

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## Synthwave hero shader

The `synthwave` variant inside `src/components/common/HeroShader.jsx` is
adapted from **"GLSL: Tri Noise Soup"** by Liam Egan, published at
https://codepen.io/shubniggurath/pen/gvvVvY.

The maths is unchanged; the local variable named `colour` was renamed so it
does not shadow the function of the same name, and the animation clock was
matched to the pen's frame-rate-based speed. The original is MIT licensed:

```
The MIT License (MIT)

Copyright (c) 2026 Liam Egan (https://codepen.io/shubniggurath/pen/gvvVvY)

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## Sunset hero gradient

The sunset hero background in `src/components/common/HeroGradient.jsx` and
`src/styles/hero-gradient.css` is adapted from **"Background gradient moves
with mouse"** by Mark Boots, published at
https://codepen.io/MarkBoots/pen/LYjvEJj.

The gradient stack, colours and blend modes are unchanged; the pointer offset
is measured against the hero layer instead of the document body, and the
pointermove listener lives on `window` so it also fires over the hero's text
and buttons. The original is MIT licensed:

```
The MIT License (MIT)

Copyright (c) 2026 Mark Boots (https://codepen.io/MarkBoots/pen/LYjvEJj)

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```
