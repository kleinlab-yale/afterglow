# AFTERGLOW

**Working title.** A single-player match-3 game about Mei, a seamstress starting out in a Beijing hutong with a patched everyday outfit. Puzzle wins build her wardrobe as her story moves through Beijing, New York City, and Connecticut's Gold Coast.

## Play the draft

[Play Afterglow](https://kleinlab-yale.github.io/afterglow/).

From the project directory, run `npm start` to start the local preview server. It uses Node.js without external packages. The browser saves your active round, progress, wardrobe, lives, and sound preference. Refreshing during a round returns you to the same board with the same moves left. [Open the local game](http://127.0.0.1:8094).

On iPhone, play in landscape with the board in the center, goals at left, and puzzle controls at right. Swipe a piece toward a neighbor, or click and drag it with a mouse or trackpad. You can also select two adjacent pieces. After a clear, visit Mei’s Wardrobe to spend coins and change equipment, or start the next level. The wardrobe shows available items and a faded preview of the next reward. Later rewards stay behind an opaque lock. From the Wardrobe, open Journey to revisit completed levels.

To open Afterglow without Safari’s bars, use Safari’s Share menu and tap **Add to Home Screen**. Enable **Open as Web App** if shown, tap **Add**, then launch Afterglow from its icon. The Home Screen app keeps its own save. To continue in Safari with more room, choose **Hide Toolbar** in the Page Menu. [Apple’s Home Screen guide](https://support.apple.com/guide/iphone/open-as-web-app-iphea86e5236/ios), [Safari display controls](https://support.apple.com/guide/iphone/customize-your-safari-settings-iphb3100d149/ios).

Earlier saves keep their coins, purchases, and completed level numbers. A purchased piece becomes wearable at its current unlock level. Journey lets you replay the redesigned Lantern Lane with the cloth objective.

Mei’s portrait shows her equipped outfit and accessories. Each chapter has its own scenery. An equipped ride can change the scene in its chapter, and an equipped local property becomes her wardrobe setting. The results screen previews newly unlocked upgrades and destinations.

Run `npm test` to check the puzzle engine, wardrobe progression, and play resources.

## Design blueprint

Fishdom combines limited-move match-3 objectives and power-ups with aquarium decoration. Playrix documents a default pool of five lives with 30-minute refills and a Lightning combination that clears all pieces and the first layer of obstacles. AFTERGLOW applies the puzzle-and-customization loop to Mei’s wardrobe and gives her campaign its own earned board clear. [Playrix level guide](https://playrix.helpshift.com/hc/en/4-fishdom/faq/15764-match-3-levels/), [Fishdom App Store listing](https://apps.apple.com/us/app/fishdom/id664575829), [Lives](https://playrix.helpshift.com/hc/en/4-fishdom/faq/15769-lives/), [Lightning](https://playrix.helpshift.com/hc/en/4-fishdom/faq/106-lightning/).

1. **Clear the cloth in Lantern Lane.** The opening puzzle gives you 27 moves to clear all 49 stitched patches. Match pieces over cloth or hit it with a power move. The pieces refill after every match, and the cloth marks show what still needs clearing. Later levels vary the collection and obstacle goals.
2. **Make small upgrades early.** The first clear awards 24–32 Style Coins and unlocks Fresh Patches, an 18-coin repair for Mei’s existing jacket. A fabric hair tie, replacement laces, a utility tote, and simple cotton layers follow before tailored clothing enters the wardrobe.
3. **Build toward the Gold Coast.** Four chapters span 365 levels and 43 upgrades, including 12 outfits, 24 accessories, five rides, and two properties. At about one clear a day, the estate milestone takes roughly a year.

| Chapter | Setting | Levels | Customization milestone |
| --- | --- | --- | --- |
| Hutong Beginnings | Beijing hutong | 1–25 | Jacket repairs, cotton layers, secondhand clothes, and everyday chambray workwear |
| Beijing Proper | Central Beijing | 26–169 | Linen, wool, embroidered silk, Honda Civic after Level 90, and Studio Tailoring after Level 165 |
| New York Nights | New York City | 170–309 | Honda Pilot after Level 175, Manhattan trench, studio loft, Land Rover Defender after Level 210, runway look, and The Meridian coupe after Level 235 |
| The Gold Coast | Connecticut’s Gold Coast | 310–365 | Coastal separates at Level 320, Gold Coast Estate at Level 365 |

You start with five lives. Losing a round or restarting one you’ve played spends a life. A life refills every 30 minutes. At zero lives, wait for the next one before starting another round.

Selected levels use fan, lantern, arch, or ribbon layouts. Match a 2×2 block on a shaped board for a firecracker that pops the pieces above, below, and on either side. Match four across for a row beam or four down for a column beam. An intersecting match makes a firecracker bundle that clears a 3×3 area, and five in a line makes a prism that clears a color. Slide a power piece toward a neighbor to fire it. A blast that hits another power piece sets off a chain. Earn one Supernova for every 24 stars from first-time clears where you didn’t use one. Fire it to clear every playable piece and marked patch without spending a move.

A first clear earns 24 Style Coins at Level 1, with the base amount increasing by two every 20 levels. Each unused move adds one coin, up to eight. A clear earns one star, with a second for four unused moves and a third for eight. Replays earn a smaller payment plus any increase in your best payout.

The current neighborhood or city fills the play screen. Goal icons, counts, and the score sit directly over the scene. Lanterns, silk spools, jade bi discs, brass coins, teacups, and yuanbao ingots have distinct silhouettes. Stitched or frosted markers appear wherever a level calls for them. Power pieces charge up, then lightning and sparks trace the pieces they clear. The built-in image generator created the city panoramas, transparent puzzle pieces, and wardrobe illustrations in [assets](./assets). The wardrobe art follows Mei from a mended work jacket through everyday separates, tailoring, and formal wear. Designer pieces use fictional labels. [Jade bi disc, National Palace Museum](https://digitalarchive.npm.gov.tw/opendata/Pub/DetailEng/800?dep=U&mode=full).

## What to test next

- **Opening difficulty.** Watch new players use the cloth marks to find their remaining targets and see how many moves it takes them to clear the board.
- **Early wardrobe choices.** Check whether players spend their first rewards on small repairs and accessories or save for the first outfit change.
- **Long-term pacing.** Measure actual clear rates, return visits, life recovery, and spending before tuning the 365-level campaign.
