# Stick MMO world map

The [Rift City theme](theme.md) applies to every island. Give each neighbourhood its own racket, visible in its signs, props and street life.

## World 01 · Rift City

### The House Always Wins

Rift City covers 4,096 × 2,560 world pixels. The casino owns the middle island. Even the pawn shop gets a red carpet. Across the southern walk, the trailer park calls itself **The Estates** and advertises a pool barely big enough for a flamingo.

- **Old Town** starts at Station Square. Cross the canal on Red Bridge for Last Call Bar or take Swing Bridge back past the canal houses.
- **The Works** lies east across North Walk. Follow the road around the Foundry and the scrapyard to the Dive Bar.
- **House Island** has four entrances. Take either red arch from the side landings or the stairs halfway along North Walk or South Walk. Walk around the roulette fountain and head up the casino carpet to enter.
- **The Strip** is south of Old Town. The road loops behind the strip club, motel and wedding chapel. The 24-hour diner and basketball court sit below the road.
- **The Estates** lies east across South Walk. Circle the pool, then go north through the flamingo gate to return to The Works.

## Playing the city

- Start beside the Runner Fountain in Station Square. Walk with WASD, the arrow keys or the left thumbstick. The camera stays close to your character.
- Tap the [minimap](../src/features/minimap/README.md) in the upper left to see the districts and crossings. The blue dot follows you, even on the cable car. The city stays live. Tap × or outside the map, or press Escape to return.
- For a full circuit, follow the northern road east, take the eastern footbridges south, cross South Walk west and follow the western footbridges north. Each side landing also has a pair of stone stairways.
- For a shortcut, walk to either cable terminal, select **Ride cable car** and wait for the next cabin. It carries you between Old Town and The Works.
- The blue figure is you. Mint rings identify nearby players in your room. The online count includes distant players. Unmarked pedestrians move locally. If another player blocks your route, steer around them.

See the [map authoring guide](../src/features/world-map/README.md) for collision, rendering and extension instructions. The following mockups and narrative describe the original design.

## Original two-cliff concept

**One city, two floating cliffs, three ways across.** From the fountain in Station Square, you can see a pair of stick figures racing over the red arch bridge. Look up and a yellow cable car is crossing the same gap. Look down and someone is halfway across a swaying footbridge, with nothing under them but clouds.

![Rift City seen from above. The station, market and casino occupy the western cliff. A red bridge connects them to an arena, scrapyard and fire station on the eastern cliff. A cable car crosses behind the bridge and a footbridge hangs below it.](mockups/rift-city.png)

[Open the original 1672 × 941 mockup](mockups/rift-city.png) · [Station Square at street level](#station-square-at-street-level) · [Casino exterior and interior](game-ui-plan.md#casino-mockups)

## Reading the map

West means the left side of the illustration. East means the right. The back edge is north for this guide. **Rift City** takes its name from the open sky between the cliffs. Even with the buildings reduced to silhouettes, the clock tower, red arch and round arena tell you which way you are facing.

| Crossing                 | West approach          | East approach                | What makes it different                                                                                |
| ------------------------ | ---------------------- | ---------------------------- | ------------------------------------------------------------------------------------------------------ |
| **Cable Car** · north    | Behind Central Station | Above the arena steps        | The highest crossing. The yellow cabin gives people on both sides a moving point of reference.         |
| **Red Bridge** · centre  | Station Square         | The junction below the arena | A broad road with a clear view from end to end. The most visible place for a chase or a group to meet. |
| **Swing Bridge** · south | Steps beside the diner | Steps below the fire station | A narrow wooden footbridge below street level. Both stairways are visible from the edge of the rift.   |

The outer streets connect the approaches on each side. The three crossings give the city two loops. A group can leave the square by one route and come back by another.

## West · Old Town

This is the social side of the city. Broad paving, striped awnings and bright house fronts leave space for people to gather. The most useful direction a newcomer can hear is **“Meet me at the runner.”**

| Place               | How to find it                                                                              | Role in the city                                                                                                                           |
| ------------------- | ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| **Central Station** | Red brick, a copper roof, a large clock and glass train sheds along the back edge           | The tallest western landmark and a possible arrival point. The clock faces the square.                                                     |
| **Station Square**  | Open plaza between the station and Red Bridge                                               | The main meeting place. A bronze stick figure runs on the spot above the **Runner Fountain**. The joke works even at map scale.            |
| **Market Row**      | The line of stepped gables and striped stalls to the left of the fountain                   | Small shops and market stands frame one side of the plaza. A quieter street wraps behind the houses.                                       |
| **Casino**          | The emerald building with a gold fan, red diamonds and a lit marquee on the front boulevard | The link between the city overview and the existing street and cutaway studies. Keep the fan recognisable even when the lettering is tiny. |
| **Corner Diner**    | Red and white awnings between the casino and the western stairs                             | A meeting spot for the lower crossing. The outdoor stools face the approach to Swing Bridge.                                               |
| **Cliffside Court** | The fenced orange basketball court at the front edge                                        | A more intimate gathering place. The fence and trees separate it from the busy boulevard while leaving the casino in view.                 |

### Station Square at street level

![The blue player stands beside the Runner Fountain. Groups gather at the market stalls and Central Station while two figures race towards Red Bridge.](mockups/station-square.png)

[Open the full-size Station Square mockup](mockups/station-square.png)

The station clock, bronze runner and red arch are all visible from the player's position. Small groups gather around the fountain and striped stalls, leaving a clear path to the bridge. The blue head and broken ivory ring make the player easy to spot in the crowd.

The **42 online** count and speech bubbles are illustrative details in this concept.

## East · The Works

The skyline changes from gables and a clock to floodlights, steel stairs and a crane. The action comes from the contrast between a wide, exposed road and tighter spaces around the industrial buildings.

| Place             | How to find it                                                                             | Role in the city                                                                                                                                 |
| ----------------- | ------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| **The Foundry**   | Round brick arena on the high side, with red and blue seating and an open ring             | The eastern landmark. A former industrial shell now frames a fighting arena. Exterior stairs show how the upper terrace relates to the street.   |
| **The Scrapyard** | Yellow crane, suspended crate, scrap pile and stacks of bright containers at the far right | Short sightlines and tight corners suggest a change of pace after crossing the bridge. The hanging crate makes the cliff edge easy to spot.      |
| **Mill Street**   | Workshop sheds, apartment balconies and laundry between the yard and the junction          | The residential side of the industrial district. A future rooftop shortcut could link the workshops to the arena stairs. Its exact path is open. |
| **Fire Station**  | Two red engines in open bays above the eastern footbridge steps                            | An unmistakable place to regroup on the lower route. The road beside it bends back towards Red Bridge.                                           |
| **The Spillway**  | A pipe in the front cliff pours a stream into the clouds                                   | A visual reminder of the drop. The water disappears into mist before it reaches anything solid.                                                  |

## How the city could feel in motion

**The first minute.** Imagine coming out of Central Station. The clock is behind you, the runner is straight ahead and the red arch rises beyond the market. You can stop at the fountain and watch other people cross before deciding where to go.

**The high loop.** Take Red Bridge from the square, turn uphill at the eastern junction and climb the outside of the arena. From the cable car, look back down at the route you just took. Return behind the station. The same bridge has gone from a road under your feet to a landmark below.

**The low loop.** Start at the casino, pass the diner and take the steps down to Swing Bridge. Climb beside the fire station and turn back across Red Bridge. In a chase, two groups leaving the square in different directions could come into view again at the fire station corner.

The two loops can be walked today. The cabin makes a round trip every eight seconds. Combat rules, rooftops and building interiors remain open design questions.

## Keeping the world recognisable

- **At world scale**, keep the blue gap open between the cliffs. The red arch should read first, followed by the station clock and the arena ring. The yellow cabin and low timber deck should still be distinguishable when the image is small.
- **At street scale**, keep the outlined style, yellow crossings, pale kerbs and simple coloured heads from the [art plan](game-ui-plan.md). Leave quiet ground around people. Let stalls, balconies and roof fittings carry the detail.
- **At the doorway**, carry one recognisable shape inside. The casino's gold fan moves from the marquee to the wall behind reception. The station clock and arena floodlights offer similar cues for future studies.
- **In English**, use the same short names on maps, signs and in dialogue. “Meet at the runner” and “Take Swing Bridge to the fire station” should work without coordinates.

## Beyond Rift City

The wider world can be a chain of floating cities. Give each a silhouette that players can recognise across the clouds. Rift City owns the split cliffs and red arch. A future city might wrap around a flooded crater or climb the sides of a single tall rock. Central Station leaves room for a connection beyond the current skyline. Destinations and travel between cities are still open.
