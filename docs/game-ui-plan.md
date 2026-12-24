# Stick MMO · Game art and UI plan

Use the [Rift City theme guide](theme.md) for new art and copy. Let the player spot the entrance first and the predatory fine print on the welcome mat second.

**Draw a tiny, believable city around the simplest possible people.** A casino entrance gets a canopy, brass trim, a row of warm bulbs and a reflection in the glass. The person outside gets a circle and five strokes. That difference in detail is where the humour and the readability come from.

This document records the original visual studies. The playable [Rift City](world-map.md#playing-the-city) keeps the outlined characters, bold landmarks and close framing. Its streets now run horizontally. The perspective notes below refer to the concept art.

[Casino mockups](#casino-mockups) · [Ten references](#ten-references) · [Drawing guide](#drawing-guide) · [Colour and light](#colour-and-light) · [Interface](#interface) · [Art review](#art-review)

## Casino mockups

### Exterior at dusk

![Two stick figures outside the casino beneath a gold-lit emerald marquee.](mockups/casino-exterior.png)

A blue-headed stick figure stands on warm grey paving outside a casino at dusk. A deep green canopy edged in small gold lights carries the word **CASINO** between two red diamonds. A red runner leads to glass doors flanked by brass posts. A second figure with a coral head waits by the entrance. Leave the paving quiet around their feet. A small dark strip in the top left reads **Stick MMO 2 online**.

### Cutaway interior

![A red carpet leads to reception between a roulette table on the left and three slot machines on the right.](mockups/casino-interior.png)

Inside, the same gold trim follows the two back walls. The red runner ends at a curved reception counter. Wall lamps cast warm light across the dark green panels. The nearer walls are absent. A thin floor edge meets near-black space. The figure and the status strip are as legible as outside.

The red diamonds and gold fan above the entrance reappear behind the reception desk. These details tie the two views together while leaving other buildings free to have their own visual identity.

## Ten references

Numbers follow the upload order. The source game is identifiable from images 1, 2 and 9 and [XGen Studios' listing for Stick RPG 2](https://store.steampowered.com/app/307640/Stick_RPG_2_Directors_Cut). The observations come from the supplied images. The last column gives a new direction for Stick MMO. The hex values are **samples**, taken as the median of each RGB channel in a 7 × 7 patch centred at the listed pixel, measured from the top left. They include any shading and compression in the files.

| Image and size                             | What the image shows                                                                                                                                                                                       | Sample                           | What to carry forward                                                                                                                                                |
| ------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **1 · Portrait crop** 308 × 405            | The road runs out of frame. A narrow green lip, ochre seam and deep vertical rock faces expose the thickness of the ground. White paper overlaps the darkest face.                                         | Grass `#4BB016` (53, 268)        | In a narrow title crop, keep one recognisable roof, the cut edge and some sky. Let the illustration bleed off the sides.                                             |
| **2 · Title** 720 × 450                    | Dark fragments enter from both sides. A smaller, softer silhouette sits farther back. The open cyan gap carries a sharp white mark and two stacked dark buttons.                                           | Sky `#88D3E6` (195, 48)          | Leave negative space in the illustration before adding type. Reduce detail and contrast with distance. Keep the title and labels sharp.                              |
| **3 · Wooded exterior** 720 × 450          | The foreground roof has vents, pipes and skylights. The canopy has irregular lobes and hard-edged patches of shade. A pale curved path separates the figures from both masses.                             | Foliage `#6E8128` (652, 133)     | Put small marks at the edges. Give black legs an uninterrupted patch of lighter ground. Break rigid diagonals with organic curves.                                   |
| **4 · Meeting room** 565 × 353             | A dark oval table cuts across a grey tile grid. Coloured heads form a ring around it. Small papers, graphs and a plant explain the room. The near edges disappear into black.                              | Tile `#A3A3A1` (91, 218)         | Establish the room with one distinctive furniture silhouette. Vary seated and standing heights. Leave gaps between heads and chair backs.                            |
| **5 · Bright counter interior** 1280 × 720 | An acid-yellow counter, red floor sections and green chairs compete for attention. Repeated registers and planters organise the scene. The central figure stands on plain brown flooring.                  | Counter `#E9FF00` (542, 300)     | Allow one loud surface. Reduce the saturation of the others. Keep the central floor quiet and separate white symbol bubbles from pale walls with ink.                |
| **6 · Shopfront with dialogue** 720 × 450  | Warm pavement, a pink wall, a tiny object on a sill and two figures remain visible below a pair of dark panels. The speaker name has a blue accent. The kerb, drain and cone establish scale.              | Wall `#C38182` (472, 201)        | Use small street details to frame a human moment. Give text a dark backing, preserve the sightline between the heads and keep the relevant prop visible.             |
| **7 · Classroom** 768 × 480                | Repeated white desks make a strong rhythm. A laptop, loose sheet and uneven board drawings break it. Bright heads and white bubbles stand out against the brown floor.                                     | Wall `#A2483A` (648, 141)        | Repeat a simple object, then change one instance. Leave every other surface bare. Check that heads remain distinct where rows overlap.                               |
| **8 · Illuminated frontage** 565 × 353     | Tiny bulbs, a green fascia and narrow beams sit opposite pale steps. The asphalt is nearly neutral. A thin white kerb and yellow paint lead the eye through the dark frame.                                | Asphalt `#28282A` (388, 227)     | Make light local. Draw a bright rim and a few small points, then let adjacent surfaces stay dark. Preserve the figure's silhouette against the glass.                |
| **9 · Wide illustration** 1920 × 1200      | Rooflines, grouped trees, a pale dome and bold facade bands still read at miniature scale. Clouds show through around the irregular perimeter. The dark underside gives the whole illustration weight.     | Earth seam `#5F4410` (561, 1003) | For wide promotional art, simplify buildings to roof, facade and one identifying shape. Preserve sky between silhouettes. Treat the arrangement as composition only. |
| **10 · Cutaway shop** 1066 × 700           | Blue wall stripes follow two diagonals. Warm floor planks, slim shelf legs, boxes and a counter surround a broad empty centre. The floor has a visible front face. There is no full edge HUD in this crop. | Floor `#CBB47C` (506, 357)       | Use this as the clearest construction reference. Align every shelf with a wall, cluster detail around the boundary and inspect the room without any overlay.         |

### What changes with viewing distance

| View                     | Read first                 | Read second                                     | Detail to lose first                               |
| ------------------------ | -------------------------- | ----------------------------------------------- | -------------------------------------------------- |
| Title or cover (1, 2, 9) | Name against sky           | One miniature silhouette with a heavy underside | Window divisions, roof fittings, individual leaves |
| Street (3, 6, 8)         | Coloured head and pose     | Facade, verge or pool of light                  | Surface texture, small lettering, distant fittings |
| Cutaway (4, 5, 7, 10)    | People against clear floor | One furniture group, then wall colour           | Floor seams, individual papers and shelf contents  |

The world overview shows the floating land and clouds. In Rift City, the gap between the cliffs also brings the sky into view from the bridges. Street scenes fill the frame with buildings and pavement. Rooms end at a visible slab.

## Drawing guide

### Projection and line

Use smooth, outlined 2D shapes with a fixed elevated view. Keep posts and wall corners vertical. Parallel edges stay parallel. A circle on the floor becomes an ellipse, while a head or speech bubble stays round on the screen.

The kerb in image 8 rises about 108 px across 200 px, or 28.4°. In image 10 the left wall rises about 356 px across 600 px and the right drops 144 px across 250 px, about 30.7° and 29.9°. These are approximate readings of visible edges. [Tile Based Worlds explains the difference between 30° isometric axes and a 2:1 game diamond](https://tilebasedworlds.com/tutorial/a-tilted-world/isometric-projection/).

**Use ±30° from horizontal as the shared drawing guide.** For a quick template, draw a diamond 104 units wide and 60 high. Raise verticals from its corners. Reuse those two slopes for a roof, a table, a kerb and a sign seen along a wall. This template sets an angle only. It implies no tile size or map grid.

At a 1280 × 720 study size, start with 3 px dark outer contours on people and major silhouettes, 2 px object divisions and 1 px low-contrast seams. Round the ends of limbs. Keep architectural corners crisp. If floorboards are as dark as legs, lighten the boards first. Preserve smooth diagonals and dismiss the blur and compression of the smaller captures.

### People and scale

In images 3 and 6 the central blue head spans about 16 px and the standing figure about 64 px. In image 5 the corresponding dimensions are roughly 34 and 128 px. Use the ratio across drawings. The absolute size can vary with framing.

| Part         | Proposed construction at 1280 × 720                                                                                                                        |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Whole figure | Start at 104 px tall. Use a 26 px head diameter as one unit, **D**. Anchor at the midpoint between the feet.                                               |
| Head         | One flat coloured disc. Leave the face blank at this scale. A small rim on a dark background is enough.                                                    |
| Body         | One slightly bent spine from 1D to 2.5D below the crown. Two arms hang separately, with small gaps at the elbows. Two legs diverge to the ground at 4D.    |
| Pose         | Shift weight onto one foot. For a seated pose, lower the hips and bend the knees while keeping the head size. Let a counter hide the lower body naturally. |
| Separation   | Start with a subtle flattened contact shadow about 1D wide. On dark asphalt, try a narrow warm edge on the figure before brightening the whole scene.      |

**Crowd study.** Draw six figures together, including two with identical head colours. Give one a bent posture and one a short brim. Try a broken cream oval with a dark rim at the feet of the focal figure. Keep it visible in greyscale. If the drawing needs six labels or six glows to read, simplify the background and vary the silhouettes first. This applies [Riot's guidance on silhouette, hierarchy and visual noise](https://www.leagueoflegends.com/en-us/news/dev/clarity-in-league/) to much simpler figures.

### How to finish a scene

1. **Block in three values.** Use a dark framing mass, a mid-tone ground and a lighter focal surface. Check the figure before drawing any texture.
2. **Give objects weight.** Show the top, a lit side and a darker return. Add a thin contact line under a sill, shoe, chair leg or planter. Let the front edge of a desk cover knees and its rear legs sit behind them.
3. **Choose one identifying detail.** A diamond-shaped light, a scalloped awning or a row of velvet ropes should explain the setting even with the sign hidden.
4. **Group the small marks.** Draw two or three roof fittings together, a few offset tree crowns or one cluster of shelf stock. Leave a neighbouring plane almost empty. Avoid lines that appear to grow out of heads.
5. **Add the human imperfection.** One crooked lampshade or mismatched chair is enough. Use English for all signs and labels. Use pen strokes for incidental text too small to read.

## Colour and light

The blue heads in images 3, 5 and 10 sample as `#004EC0`, `#0195FB` and `#004FBF` respectively. The family of colours is more consistent than the exact shade. The following **proposed palette** keeps the blues vivid, lifts the darkest street surfaces and gives highlights a warm tint.

| Role              | Suggested colours                                                                | Use                                                                                           |
| ----------------- | -------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| Ink and ground    | Ink `#12151B` · asphalt `#363941` · paving `#B6A996`                             | Separate contours, road and footpath even in shade. Reserve ink for the deepest areas.        |
| Sky and landscape | Sky `#83D8E9` · leaf `#79983A` · canopy shade `#354F23` · earth `#79512C`        | Soft cloud edges above a crisp grass lip. Keep the exposed soil darker than the greens.       |
| Built surfaces    | Enamel `#24584C` · plaster `#D48B79` · timber `#D9B77D`                          | Choose one painted surface per composition. Repeat it in one small detail inside.             |
| People            | Blue `#147DE8` · coral `#EF6254` · mint `#29C695` · saffron `#F3B63E`            | Use pure colour in small discs. Keep nearby scenery quieter. No meaning depends on hue alone. |
| Interface         | Panel `#12151B` · ivory `#FCF7E9` · readout `#68DBFF` · secondary text `#A4B5C4` | Give text solid backing. Reserve the brightest cyan for short information on dark surfaces.   |

**Light studies of the same drawing**

- **Daylight, like image 3.** Light from the upper left. Keep the top plane brightest, lower the value of the right face and place a compact shadow below and to the right. Shade foliage in two or three irregular patches.
- **Warm street, like image 6.** Push the paving towards ochre and the wall towards salmon. Keep the blue head clean. Use one thin warm highlight on a brass door handle to draw the eye towards the entrance.
- **After dark, like image 8.** Lower the brightness of the surroundings. Give the enamel sign a few warm bulbs, one narrow reflection and a small pool of light below. Keep the lettering crisp. Check that the black legs still read.
- **Indoor light, like images 4 and 10.** Use a gentle falloff towards the exposed floor edge. Show a strip of floor thickness against a near-black surround. Keep the centre light enough to separate thin chair legs and people.

These are alternative colour studies. Paint the essential shading into the illustration so it reads on the [current Canvas renderer](../src/main.ts) with no lighting effects. Never tint the screen text with the scene.

## Interface

### What the references teach

Across images 3–8 the top left has a long gauge, the centre a loose paper date, and the right a bright numerical display and illustrated objects. A small display and expressive face sit at the lower left. In image 3 the top bar is about 40 of 450 px high, with the paper tab hanging lower. The middle stays open. Image 6 adds a second band for dialogue. Images 4, 5, 7 and 10 place small white symbols next to people.

Carry over the **placement, material contrast and economy of space**. The heart, calendar, money, clock, face and other symbols describe the reference game. They do not specify features for Stick MMO. Leave unused areas of the frame empty.

### Visual vocabulary

| Element         | Art direction                                                                                                                                                                                                                                     |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Title study     | Set **Stick MMO** on one line in heavy ivory type on a dark enamel sign. Add a thin cyan edge and nest it in open sky. In portrait, crop the scenery before shrinking the lettering.                                                              |
| Menu sample     | If illustrating a button, use dark enamel, a thin pale rim, a narrow upper highlight and a shallow bottom edge. A focus sample gets an outer cream keyline and dark gap. A pressed sample loses the lower edge. Use **Close** as a type specimen. |
| Status strip    | A compact, square-ended ink panel with a single lighter top edge. Keep the name in warm white and the connection string in cyan. Proposed English examples include **Connecting…**, **Reconnecting…**, **2 online** and **Offline**.              |
| In-world mark   | A round white bubble with a dark edge, short tail and one simple black shape. Offset it above and beside the head. Point the tail at the owner. In a crowded sketch, separate tails and avoid covering another face.                              |
| Dialogue sample | One opaque ink panel, cyan speaker, warm white sentence and a small separate closing label. Align text to the left. Keep decorative corners outside the text area.                                                                                |

Use the system sans serif already present in [the starter styles](../src/app/base.css). Start with bold 40–56 px title type, 18 px dialogue on a 26 px line and 16 px status text on a 22 px line. Use tabular numerals for counts. Keep the slight industrial feel of the reference displays through colour and spacing. Avoid segmented lettering for sentences.

### Two composition sketches

The top strip is the existing content in a proposed treatment. The lower text is a **typesetting sample only**. Dots and labels in the open space indicate the illustration. An ordinary frame can omit the entire dialogue area.

```text
1280 × 720
┌─────────────────────────────────────────────────────────────┐
│ [ Stick MMO   2 online ]                                    │
│                                                             │
│  ┌─────────────────────────────┐                            │
│  │ Alex                  Close │              CASINO        │
│  │ The hall is open.           │            ╱               │
│  └─────────────────────────────┘           ╱                │
│                                  ●       ●                  │
│                                 ╱│╲     ╱│╲                 │
│                                 ╱ ╲     ╱ ╲                 │
│                                                             │
└─────────────────────────────────────────────────────────────┘

390 × 844
┌───────────────────────────────┐
│ [ Stick MMO   2 online ]      │
│                               │
│                  CASINO       │
│                ╱              │
│               ╱               │
│          ●       ●            │
│         ╱│╲     ╱│╲           │
│         ╱ ╲     ╱ ╲           │
│                               │
│  ┌─────────────────────────┐  │
│  │ Alex              Close │  │
│  │ The hall is open.       │  │
│  └─────────────────────────┘  │
└───────────────────────────────┘
```

Use the [project's two review sizes](../tests/play.mjs) as artboards. Maintain the existing 20 px left and 16 px top margins or a larger device safe inset. On desktop, keep the dialogue specimen below the strip and within roughly a third of the width. In portrait, move it to the bottom with breathing room above the safe inset. Let long strings wrap before reducing type. Crop the illustration to keep the figures legible. Keep the HUD at screen scale and the bubbles attached to their subjects.

**Contrast check.** On opaque `#12151B`, the proposed ivory, cyan and secondary text give approximately 17.1:1, 11.5:1 and 8.7:1 respectively. These are calculated colour pairs. Recheck the rendered result wherever a highlight or illustration sits behind type. Use [Xbox Accessibility Guideline 102](https://learn.microsoft.com/en-us/xbox/accessibility/xbox-accessibility-guidelines/102) as a review target of at least 4.5:1 for standard text and important small symbols against the least favourable part of the background.

## Art review

Review these as stills before committing to a larger set of artwork.

| Study                                         | Question to answer at actual display size                                                                                                                                   |
| --------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tall and wide title crops                     | Can you read the name immediately and still see sky, a roof silhouette and the cut edge? Does the design stand on its own without the reference logo or island arrangement? |
| Same frontage in daylight and after dark      | Can you recognise it with the sign covered? Are the blue head, black limbs and brass trim distinct in both versions?                                                        |
| Matching cutaway                              | Do the wall trim, counter and floor seams agree on the angles? Can you see which objects sit in front of the people?                                                        |
| Six figures, then the same frame in greyscale | Can you find the focal figure and match each visible bubble to its owner without relying on colour?                                                                         |
| Both UI sketches with **Reconnecting…**       | Does the longest status fit without clipping? Are the heads, the small story detail and every line of English text clear at both sizes?                                     |

If a frame feels busy, remove a seam, a reflection or a repeated prop before adding more outlines. The most useful test is whether a single coloured circle and five strokes can still hold your attention.
