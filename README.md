# AFTERGLOW

**Working title.** A single-player match-3 game about Mei, a seamstress starting out in a Beijing hutong with a torn work jacket and frayed jeans. Puzzle wins build her wardrobe as she moves through modern Beijing, Philadelphia, Boston, and Connecticut’s Gold Coast before reaching New York City.

## Play the draft

[Play Afterglow](https://kleinlab-yale.github.io/afterglow/).

From the project directory, run `npm start` to start the local preview server. It uses Node.js without external packages. The browser saves your active round, progress, wardrobe, lives, and sound preference. Refreshing during a round returns you to the same board with the same moves left. [Open the local game](http://127.0.0.1:8094).

On iPhone, play in landscape with the board in the center, goals at left, and puzzle controls at right. Swipe a piece toward a neighbor, or click and drag it with a mouse or trackpad. You can also select two adjacent pieces. After a clear, visit Mei’s Wardrobe to spend coins and change equipment, or start the next level. The wardrobe shows available items and a faded preview of the next reward. Later rewards stay behind an opaque lock. From the Wardrobe, open Journey to revisit completed levels.

To open Afterglow without Safari’s bars, use Safari’s Share menu and tap **Add to Home Screen**. Enable **Open as Web App** if shown, tap **Add**, then launch Afterglow from its icon. The Home Screen app keeps its own save. To continue in Safari with more room, choose **Hide Toolbar** in the Page Menu. [Apple’s Home Screen guide](https://support.apple.com/guide/iphone/open-as-web-app-iphea86e5236/ios), [Safari display controls](https://support.apple.com/guide/iphone/customize-your-safari-settings-iphb3100d149/ios).

Earlier saves keep their coins, purchases, and completed level numbers. A purchased piece becomes wearable at its current unlock level. Journey lets you replay the redesigned Lantern Lane with the cloth objective.

Move limits tighten after the first ten levels and again in Modern Beijing. From Level 26 onward, clearing patches also comes with a collection goal. Rounds already underway keep the board, goals, and moves they started with.

Mei can wear a necklace, earrings, hair bow, and bag together with any outfit. Use **Try on** to preview an unlocked item, **Buy** to add it to the wardrobe, and **Wear this** when you want Mei to put it on. Fresh Laces, Resoled Sneakers, and Terracotta Flats have full portraits with all five Hutong outfits. Later shoes offer **Choose outfit** when they need a different fit. Use **Wear with** in the preview to confirm the outfit and shoes together. Each chapter has its own scenery. An equipped ride can change the scene in its chapter, and an equipped local property becomes her wardrobe setting. The results screen previews newly unlocked upgrades and destinations.

Run `npm test` to check the puzzle engine, wardrobe progression, and play resources.

## Design blueprint

Fishdom combines limited-move match-3 objectives and power-ups with aquarium decoration. Playrix documents a default pool of five lives with 30-minute refills and a Lightning combination that clears all pieces and the first layer of obstacles. AFTERGLOW applies the puzzle-and-customization loop to Mei’s wardrobe and gives her campaign its own earned board clear. [Playrix level guide](https://playrix.helpshift.com/hc/en/4-fishdom/faq/15764-match-3-levels/), [Fishdom App Store listing](https://apps.apple.com/us/app/fishdom/id664575829), [Lives](https://playrix.helpshift.com/hc/en/4-fishdom/faq/15769-lives/), [Lightning](https://playrix.helpshift.com/hc/en/4-fishdom/faq/106-lightning/).

1. **Clear the cloth in Lantern Lane.** The opening puzzle gives you 34 moves to clear nine stitched patches in the center. Match pieces over cloth or hit it with a power move. The first ten levels introduce color collection, shaped boards, and combined goals in stages.
2. **Make small upgrades early.** The first clear awards 24–32 Style Coins and unlocks Fresh Patches, an 18-coin repair for Mei’s torn jacket and jeans. A fabric hair tie, replacement laces, a utility tote, and simple cotton layers follow before tailored clothing enters the wardrobe.
3. **Build toward New York.** Six chapters span 365 levels and 43 upgrades, including 12 outfits, 24 accessories, five rides, and two properties. At about one clear a day, the Skyline Gala takes roughly a year to reach.

| Chapter | Setting | Levels | Customization milestone |
| --- | --- | --- | --- |
| Hutong Beginnings | Beijing hutong | 1–25 | Jacket repairs, cotton layers, secondhand clothes, and everyday chambray workwear |
| Beijing Proper | Modern Beijing | 26–169 | Linen, wool, embroidered silk, Honda Civic after Level 90, and Studio Tailoring after Level 165 |
| Philadelphia | Philadelphia, PA | 170–219 | Honda Pilot, Center City Trench, Philadelphia Studio Loft, Land Rover Defender, and Philadelphia Runway Look |
| Boston | Boston, MA | 220–274 | The Meridian coupe after Level 235, pearl necklace, and leather weekender |
| The Gold Coast | Connecticut’s Gold Coast | 275–334 | Coastal Separates after Level 320 and the Gold Coast Estate after Level 325 |
| New York Nights | New York City | 335–365 | Sapphire Drops after Level 340 and the Skyline Gala at Level 365 |

You start with three lives. Losing a round or restarting one you’ve played spends a life. One life refills every two hours. At zero lives, wait for the next one before starting another round.

Open **Bicycle Run** from a Beijing Hutong puzzle. Time your throws to land parcels on lit doorsteps. The ride gets faster as you progress, with baskets and crates to hop over from Level 6. Each level offers one attempt every two hours, starting when you press **Start ride**. A successful delivery run earns one Large Firecracker. Drag it from beside the puzzle onto a tile to clear a 3 × 3 area without spending a move.

Open **Wok Rush** from a Modern Beijing puzzle. Earn at least four stars from each of five customers before closing. Wait for the ingredients to brown and **Stir-fry cooked** to appear. Serving the stir-fry early costs one star. Wrong ingredients, incorrect egg preparation, and long waits also lower a customer's rating. The first shift lasts two minutes. Later shifts add longer recipes, no-chili requests, another customer in line, and a shorter shift. Level 169 lasts one minute. Each level gives you one shift every two hours from **Start shift**, and a successful shift earns one Large Firecracker.

Egg orders start at Level 46. Add **Egg** and let it cook. The yolk is runny after five seconds and firm after fifteen. From Level 97, two customers can order at once. Tap a wok or use the left and right arrow keys to direct ingredients. Each wok has its own **Serve** button and egg timing.

Selected levels use fan, lantern, arch, or ribbon layouts. Match a 2×2 block on a shaped board for a firecracker that pops the pieces above, below, and on either side. Match four across for a row beam or four down for a column beam. An intersecting match makes a firecracker bundle that clears a 3×3 area, and five in a line makes a prism that clears a color. Slide a power piece toward a neighbor to fire it. A blast that hits another power piece sets off a chain. Earn one Supernova for every 24 stars from first-time clears where you didn’t use one. Fire it to clear every playable piece and marked patch without spending a move.

Philadelphia swaps the copper yuanbao ingot for a Liberty Bell. Boston has red baseball socks, Connecticut’s Gold Coast has split nutmegs, and New York City has golden apples. The same pieces appear in their collection goals and hints.

A first clear earns 24 Style Coins at Level 1, with the base amount increasing by two every 20 levels. Each unused move adds one coin, up to eight. A clear earns one star, with a second for four unused moves and a third for eight. Replays earn a smaller payment plus any increase in your best payout.

The current neighborhood or city fills the play screen. Goal icons, counts, and the score sit directly over the scene. Lanterns, silk spools, jade bi discs, brass coins, teacups, and yuanbao ingots have distinct silhouettes. Stitched or frosted markers appear wherever a level calls for them. Power pieces charge up, then lightning and sparks trace the pieces they clear. The built-in image generator created the city panoramas, transparent puzzle pieces, and wardrobe illustrations in [assets](./assets). The wardrobe art follows Mei from a mended work jacket through everyday separates, tailoring, and formal wear. Designer pieces use fictional labels. [Jade bi disc, National Palace Museum](https://digitalarchive.npm.gov.tw/opendata/Pub/DetailEng/800?dep=U&mode=full).

## What to test next

- **Opening difficulty.** Watch new players use the cloth marks to find their remaining targets and see how many moves it takes them to clear the board.
- **Early wardrobe choices.** Check whether players spend their first rewards on small repairs and accessories or save for the first outfit change.
- **Long-term pacing.** Measure actual clear rates, return visits, life recovery, and spending before tuning the 365-level campaign.
