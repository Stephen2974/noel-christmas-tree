# Noël 的美术素材与提示词

站点使用内置 ImageGen 生成了十组插画及纹理。下列路径均相对于本目录，列出网页实际使用的 WebP 文件与完整提示词。竖屏冰湖和雪夜村庄分别以各自的横屏图为参考。鹿群、松枝、装饰球与礼盒使用保留透明度的图集，纪念品和明信片按画面分别裁切并编码。编号与 [纪念品配置](src/keepsakes.ts) 对应。

星光树、银河、彗星、冰晶、烟花与冰面的光影由[序幕粒子系统](src/cinema)实时绘制。礼物树的形状由[三维模型](src/scene/model.ts)程序化生成。玻璃球、立体金星、灯串、雪花、唱片、开盒动画与[树形标识](public/tree.svg)均由代码绘制。

## 星光序幕 · 极光冰湖

- [`public/art/lake.webp`](public/art/lake.webp)

```text
Use case: stylized-concept, ultra-wide horizontal 16:9 background art plate for a romantic, expensive cinematic animated scene. A dreamy, almost photographic alpine valley in the middle of a deep winter night under the magic of the aurora borealis. Stand on the frozen blue ice in the middle of the lake, looking straight out across to a far shore. The horizon is very low, exactly 71% down the frame. The bottom 29% of this composition is a perfectly flat and dark indigo icy lake in the foreground, glassy, with delicate horizontal frosty streaks, hints of reflections of teal light and scattered fine snow dust. No objects on foreground ice. It must be flat and unobstructed for CGI subjects later.
Only in the band between 53 and 72% of frame height: layered majestic jagged northern snow peaks rise on either side, absolutely tiny and low toward the center with a little bit of midnight blue atmospheric mist. A beautiful uneven dark, very finely detailed conifer forest with individual pointed tops and silhouettes of pine trees runs along the edges of the ice, on the distant shore. Slightly closer and taller snowy evergreen pines on far left and far right, diminishing toward the central vanishing point. No houses or civilization. No light sources in foreground.
Upper 2/3 is all sky: rich ink navy to soft ultramarine blue with a magnificent elegant translucent ribbon of northern lights draped on a diagonal in from the upper right, very delicate vertical pleated sweeping curtains of turquoise and mint green with a hint of violet, against a midnight star field, faint diffuse wisps of the Milky Way on the upper left. A very fine sprinkling of tiny realistic dim stars, no bright stars. Restrained exposure, enchanting north pole atmosphere, atmospheric perspective, deep midnight shadows. The center third must stay very dark navy and empty so that a CG glittering object can be put in later. Keep the moon OFF canvas, no sun, no objects, no deer, no people, no Christmas tree in center, no standalone tree, no light beams, no text, no letters, no marks, no title, no design elements. Wide establishing shot, beautifully graded, painterly realism.
```

## 星光序幕 · 冰湖竖屏

- [`public/art/lakephone.webp`](public/art/lakephone.webp)

```text
Use case: compositing. Reframe this background image into a vertical 9:16 portrait phone wallpaper. Preserve the exact atmosphere, dark value range, deep indigo blue color grading, exquisite painted almost photographic realism, and detailed silhouettes of the pine forest on BOTH sides. A new vertical composition, no stretching. The icy lake horizon crosses at exactly 75 percent from the top of the image. The lower 25% is a flat dark frozen lake with delicate horizontal ice striations and very faint teal reflection. The horizon between the pine trees should dip very low at the center, well below 2/3 down. A slightly closer pine forest on left and right edges. The top three quarters are dominated by a very dark starry night sky; a faint distant cloudy Milky Way higher on the left and a silky turquoise green aurora dancing off to the right, plenty of dark empty sky. The middle 50 percent must remain very dark blue and very empty to accommodate VFX. Like the reference, no deer, no people, no bright moon, no glow on the lake's center, no objects or text, no tree in the middle. Portrait composition, edge to edge.
```

## 星光序幕 · 鹿群图集

- [`public/art/deer.webp`](public/art/deer.webp)

```text
Use case: stylized concept. Asset type: transparent cut-out atlas, two separate sprites for an elegant animated 3D winter night fable. True alpha - fully transparent background. Wide horizontal composition 3:2. EXACTLY TWO SEPARATE FULL-BODY SILVER WHITE REINDEER, a majestic stag with tall ornate branching antlers on the LEFT half, a graceful slender hind without antlers with her head bowed sniffing the snowy ground on the RIGHT half. No contact or overlap between them, wide transparent vertical gutter in the middle. Stag on left facing right in perfect side profile, has one foreleg lifted lightly, head tilted up gazing at the heavens, long natural curved multi-branch antlers. Hind on right in profile facing LEFT, peaceful, neck arched down so nose almost touches her hooves. Both animals visible from hooves to antler tips, generous transparent padding. Realistic elegant animal proportions, delicate believable legs, sculpted photographic white fur touched with sparkling silver ice flecks. Dreamy, enchanted, ethereal animal spirits with luminous ivory white fur, pale glacial blue shading and cold white rim light, tips of the antlers like warm starlight. Beautiful sophisticated naturalistic digital art, high contrast, simple enough to read at small size on a dark background. They should be isolated cleanly with no external glow except tiny sparkle points on their fur, absolutely NO ground, NO fog or base, NO shadow, NO scenery or third deer, no oval or border, no type. No cartoon style, no ornaments on the deer, no red noses.
```


## 雪夜横屏全景

- [`public/art/bg.webp`](public/art/bg.webp)

```text
Use case: stylized-concept. Create the panoramic environment plate only for a magical Christmas night in a tiny snow-covered alpine village. A cinematic, gorgeously detailed, romantic high-end 3D animation film matte painting, soft luminous painterly realism. Wide 16:9 landscape, 2048x1152 or larger. Deep rich midnight navy blue cobalt indigo sky fading to hazy luminous periwinkle blue at the low horizon. Cold silvery blue moonlight illumines rolling soft pillowy snow, with very subtle lilac shadows. A few hundred tiny faint natural stars and very faint wisps of night clouds, a delicate elegant, small, very luminous creamy crescent moon suspended at x 80%, y 24% with an ethereal halo. Leave the upper 62% of the entire image as OPEN CLEAN DARK BLUE NIGHT SKY, especially the entire left side above the village as negative space. The bottom third: Layered misty distant blue mountain ridges low on horizon. An intimate small cluster of cozy steep chocolate timber chalets with glowing amber honey orange windows and thick snowy sloping roofs, golden dots of cozy lights strung at the eaves, tucked into the far LEFT and far RIGHT edges of the mid ground, at height 68% to 81%, a little charming church with a narrow steeple to the right amongst the cottages. Very subtle chimney smoke. Small groups of snowy blue fir trees mixed in with houses to left and right, receding into mist. LARGE EMPTY CENTER. The central 44 percent width is a completely open, unobstructed, flat snow-covered clearing, and all lower foreground from y 81% to bottom is a pristine open snowy ground gently undulating, touched with moonlight, softly sparkling snow crystals. The distant lantern light of the village reflects ever so softly on snow. Extremely immersive dreamy luminous depth, magical quiet, sophisticated color grading, elegant winter fairytale. No object in front, no central tree, no central subject, no footprints, no sleigh, no characters, no people, no decorations in the sky, no street, no railing, no close lampposts, no road, no huge trees, no large snowflakes, no borders, no typography or text of any kind, no watermark. Full bleed.
```

## 竖屏雪景

- [`public/art/mobile.webp`](public/art/mobile.webp)

```text
Use case: compositing. The image is a background plate for a website. Recompose this exact same cozy starry winter village illustration as a vertical 9:19 phone wallpaper, full bleed, tall portrait, native resolution. Preserve all the style, midnight deep blue luminous gradient sky with many tiny subtle stars, glowing amber windows, snowy houses, ivory creamy crescent moon, mountains, open snowy clearing, the same lighting, colors and painterly texture of this background. Crucial layout: the upper 63% of the image is just the gorgeous dark open blue night sky, with the small luminous crescent moon placed on the right at x 83%, y 24%. Snowy houses are on the far left and extreme right edges, small and grouped low around y 70%–77%, with plenty of open space for a very large central subject that will be composited later. Snowy ground bottom 24%. Keep the center empty. No new central tree or objects, no characters, no text, no logos, no stars bigger than small dots. Vertical composition.
```

## 松枝材质图集

- [`public/art/bough.webp`](public/art/bough.webp)

```text
Use case: stylized-concept. A high quality botanical foliage texture atlas for a premium realistic 3D Christmas tree. TRUE TRANSPARENT ALPHA background. A wide landscape canvas containing exactly FOUR fully isolated separate fir boughs, arranged in a two by two regular grid, one whole bough in each of four equal rectangular quadrants, with clear transparent margin on all sides. Each bough is a short wide dense bushy spray from a real lush Nordmann fir Christmas tree with MANY smaller twig tips fanning out like a feather. Seen straight on from the side, horizontal, all have a short stem on the left extending to the tip on the right. Slightly drooping branch with upward curling tips, very full, natural, irregular, fluffy, luxurious layers of short fine detailed pine needles all along the small twigs. Every spray at least twice as wide as tall. Needle bases very dark forest green in shadow with rich deep emerald and touches of moonlit blue green, subtly frosted on the top. Realistic diffuse soft lighting from upper left, snow catches cool pale moonlight. Upper left: clean lush deep fir green bough, broad. Upper right: a flatter feathered softer fir bough with just the tips touched by cold pale icy frost. Lower left: bushy spray green with a thin dusting of fine white powdery snow on upper surfaces of branches. Lower right: more drooping tips of dense natural fir spray with a few scattered, uneven light white clusters of snow on top of the needles. High definition clean edges. Absolutely no ornaments or decorations, no berries, no lights, no pine cones, no detached needles or flakes, no text, no lines, no frame. Leave clean margins between and around the cutouts, nothing clipped.
```

## 挂饰材质图集

- [`public/art/baubles.webp`](public/art/baubles.webp)

```text
Use case: stylized-concept. Transparent texture atlas of exactly nine different ornaments for a real-time 3D Christmas tree. Square, 3 columns x 3 rows of evenly spaced, isolated objects. TRUE transparent background. Each object must fit entirely within its own square cell, with clean empty margins, no touching other objects. Straight front view, as if hanging, no strings above. These are stunning highly detailed realistic premium product renders, cozy Christmas evening lighting, lots of golden fairy light reflections in metal surfaces, warm golden highlights from upper left, subtle blue winter rim light from right. Rich, saturated, luxurious. No floor, no cast shadows, no borders or grid, no text.
First row: 1. a large sumptuous deep scarlet velvet ribbon bow with gold stitched edges, two loops and two curled, hanging fishtail ends. 2. Two small polished golden brass Christmas bells tied together by a small bright red satin bow and little holly berries. 3. A golden glitter 5 pointed star ornament in 3D faceted gold with radiant champagne highlights, upright and symmetrical.
Middle row: 4. A perfectly round shiny deep crimson red Christmas bauble with intricate very delicate golden snowflakes on the surface, small brass cap on top. 5. A perfect sphere clear luminous glass Christmas bauble filled with super bright warm golden fairy lights and glowing gold dust inside, little metallic gold cap on top. 6. A reflective golden Christmas bauble with vertical fluted spiral stripes of golden glitter, little brass cap on top.
Bottom row: 7. A candy cane with beautiful red and ivory stripes and a tiny emerald satin bow. 8. A plush red heart-shaped ruby glass Christmas ornament with fancy gold filigree edges and little hanging cap. 9. A charming tiny gingerbread man, white icing, red buttons and red scarf. Each ornament is fully visible without any glowing halo outside the edges or shadows, true transparency. No tree branches, no extra objects, no typography, no branding.
```

## 礼盒材质图集

- [`public/art/gifts.webp`](public/art/gifts.webp)

```text
Use case: stylized-concept. Create a gorgeous premium 3D product shot atlas of EXACTLY six different spectacular Christmas gift boxes for an interactive holiday website, on fully TRANSPARENT background. Landscape format 1536x1024. Perfectly regular grid 3 columns by 2 rows of 6 isolated objects, each centered in its own square cell, each gift fills about 80 percent of its cell, with wide clean transparent margins around each, fully visible, no overlap. Exactly one gift per square. This is a luxury Christmas at night, sumptuous hand-tied glossy satin ribbons with magnificent loops and graceful wavy tails, all ribbons go across both ways and under their box, thin gold foil print on wrapping, edges catch golden fairy lights, warm soft highlights and beautiful soft cool moonlit blue fill on shadow side. Realistic high end film detail. Little perspective, not isometric, all viewed slightly from above so can see a bit of each lid, and three-quarter so can see front and side. Top left: classic square bright crimson red gift box with metallic golden ribbon and large gold bow, slightly turned to left, embossed tiny gold dots on red wrapping paper. Top middle: luxurious warm ivory white square present with thick scarlet red satin ribbon tied into a gorgeous large red bow on top, turned slightly to the right. Top right: a square jewel emerald green gift with little gold star print on paper and luminous champagne gold ribbon and bow, slightly turned left. Bottom left: wide gold foil rectangular gift box, patterned tone-on-tone fine snowflakes, magnificent red satin ribbon bow, slightly turned right. Bottom middle: tall narrow deep burgundy red box with a subtle snowflake pattern, cream ivory gold bow on top, turned right. Bottom right: ivory and red candy stripe wrapped box with luxurious green ribbon and bow, slightly turned left. True clean alpha cutouts, no ground, no exterior shadows, no reflected light outside object contours. No tags, no text, no outlines, no lines or frames or drawings, no visible layout markings, no other props.
```

## 拆开礼物后的纪念品

- [`public/keepsakes/0.webp`](public/keepsakes/0.webp)
- [`public/keepsakes/1.webp`](public/keepsakes/1.webp)
- [`public/keepsakes/2.webp`](public/keepsakes/2.webp)
- [`public/keepsakes/3.webp`](public/keepsakes/3.webp)
- [`public/keepsakes/4.webp`](public/keepsakes/4.webp)
- [`public/keepsakes/5.webp`](public/keepsakes/5.webp)
- [`public/keepsakes/6.webp`](public/keepsakes/6.webp)
- [`public/keepsakes/7.webp`](public/keepsakes/7.webp)
- [`public/keepsakes/8.webp`](public/keepsakes/8.webp)
- [`public/keepsakes/9.webp`](public/keepsakes/9.webp)
- [`public/keepsakes/10.webp`](public/keepsakes/10.webp)
- [`public/keepsakes/11.webp`](public/keepsakes/11.webp)

```text
Use case: stylized-concept. Asset type: transparent PNG sprite atlas of twelve different exquisite Christmas keepsakes, for a romantic interactive winter website. 4 columns by 3 rows, landscape 4:3 ratio. EXACT regular grid of twelve square cells, EACH object fully isolated and fully visible with padding, objects centered inside their own cell, never touch or overlap. No cell lines, no shared setting, no ground plane, fully transparent background. High-end storybook animated movie quality, expensive tactile handmade materials, soft warm golden reflections, warm cream highlights and subtle cool blue rim light, cozy, whimsical, romantic, richly detailed, premium 3D miniature product renders. No text, no numbers, no writing anywhere. Each has a charming silhouette. All twelve objects similarly sized, centered and front facing with a tiny three-quarter turn, slightly from above.
Top row left to right: 1. cute seated caramel teddy bear wearing a crimson knitted scarf with a heart pin, 2. luxury glass Christmas snow globe containing a little snowy golden-lit cottage on wooden base, 3. dainty antique brass pocket watch with navy celestial face showing moon and stars, 4. pair of cozy red knitted mittens with ivory snowflake pattern and cream cuffs tied together with red wool.
Middle row left to right: 5. pretty single velvety red rose inside a little glass bell jar on gold pedestal, 6. ivory vintage ornate porcelain mug of hot chocolate with tiny marshmallows and candy cane, 7. soft cream plush bunny with floppy ears holding a red heart, 8. antique gold filigree key with a red ribbon in bow and tiny ruby heart.
Bottom row left to right: 9. a pair of classic white figure ice skates with red laces and gold blades, 10. a beautiful closed ivory envelope sealed with red heart-shaped wax and a tiny sprig of pine and red berries, 11. a tiny elegant ornate midnight blue and gold music box opened up with a tiny golden carousel horse inside, 12. an adorable plump little penguin with a red winter beanie with cream pompom and scarf. Preserve equal spacing, each object surrounded by ample transparent margin. Only these twelve objects. Clean sharp cutouts, no cast shadows outside objects, no outline, no watermark, no labels.
```

## 明信片风景画

- [`public/postcards/0.webp`](public/postcards/0.webp)
- [`public/postcards/1.webp`](public/postcards/1.webp)
- [`public/postcards/2.webp`](public/postcards/2.webp)
- [`public/postcards/3.webp`](public/postcards/3.webp)
- [`public/postcards/4.webp`](public/postcards/4.webp)
- [`public/postcards/5.webp`](public/postcards/5.webp)

```text
Use case: illustration-story. A single image sheet of 6 different gorgeous illustrated winter postcards, in a mathematically exact regular grid. Two COLUMNS across, three ROWS down, exactly six separate scenes landscape format, same size, each landscape rectangle fully filled, edges touch, no gaps or lines or white borders. Entire image roughly square. No lettering or typography at all. Make each scene an exquisite nostalgic hand-painted illustration, richly detailed layers of gouache on textured paper, lush palette of midnight blue snow, warm cream, vermilion scarves and golden glowing fairy lights, winter evening, cozy and romantic.
Upper left: a beautiful snowy cabin with warm windows in a forest of pines, a golden star overhead. Upper right: two tiny red cable cars cross in front of a glorious winter sunset above blue snowy alpine hills.
Middle left: a red rose blooming in a little flower pot on a cozy window sill, snowy Paris out the window, a candle. Middle right: two little rabbits in red and blue scarves watching falling stars on a snowy hill from behind, crescent moon deep inky sky.
Lower left: two distant bundled up people skating together hand in hand on a pond in a snowy European park lit by gold fairy lights. Lower right: a magical golden carousel on a Christmas night in a snow-covered town square.
Each of these six pictures is independent from the others. No text, no letters, no logos, no stamps, no labels. Perfect edge to edge unbroken 2 x 3 grid with no padding or borders.
```
