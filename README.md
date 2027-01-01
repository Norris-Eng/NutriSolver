# Your New Usual

**Your usual, matched.** Tap the meal you'd normally eat and get a plant-based plate with about the same protein, measured in cups, spoons and blocks. Swap any part in one tap and the rest re-measures itself. Or plan a week of plates that share ingredients, with one shopping list for all of them.

No typing, no account, no server, no tracking. It is a static page that runs entirely on the visitor's device and works offline after the first visit.

## Run it

```bash
cd frontend
npm install
npm run dev
```

`npm test` runs the checks, `npm run lint` lints, and `npm run build` writes the site to `frontend/dist`. Those files can be served from any static host, at any path.

## Put it online

The app's home is [yournewusual.com](https://yournewusual.com/), on Cloudflare. `frontend/wrangler.jsonc` is all it needs there. Connect the repository under **Workers & Pages** with `frontend` as the root directory and `npm run build` as the build command, attach the address under **Settings → Domains & Routes**, and every merge to `main` goes live. `npx wrangler deploy --dry-run` in `frontend` rehearses it without sending anything.

It started out on GitHub Pages, and links and Home Screen icons from that time still open there. Once the new address works, run the **Forward the old address** workflow from the **Actions** tab, which refuses to run before that. From then on the old address serves the page in `frontend/moved`. Browsers keep what people save per address, so that page sends it along, with the link they came for.

If the app moves again, its address is in `frontend/src/config.js`, `frontend/index.html`, `frontend/moved/index.html` and that workflow, and the tests say so if they disagree. The About page names the host.

## Why it works this way

- **It starts from what you already eat.** Most tools ask for a goal, a weight and a food diary before they give anything back. Here a plate is on the screen before the first tap.
- **Animal foods are only ever something to match.** They appear in the list of usual meals and in the comparison, never in a suggestion. The first page says every plate is plant-based on purpose, and links to the reasons.
- **Names lead with taste.** In experiments, putting "vegan" on a dish makes fewer people choose it ([Berke and Larson, 2023](https://www.media.mit.edu/publications/the-negative-impact-of-vegetarian-and-vegan-labels-results-from-randomized-controlled-experiments-with-us-consumers/)), and making plants the default makes more people choose them ([a set of three trials, 2022](https://www.frontiersin.org/journals/sustainable-food-systems/articles/10.3389/fsufs.2022.1001157/full)).
- **Portions come from a list, not a formula's exact answer.** The solver tries every sensible combination of amounts ("½ cup", "¾ cup") and keeps the best, so it can never answer with 109.6 grams of doughnut.
- **Dishes are templates of parts that belong together.** Any swap still makes a meal.
- **A week is planned as a whole.** Plates are picked to share ingredients and to use up what won't keep, and still answer the meal they stand in for. Over 240 random weeks of four dinners, that took the shopping list from 19 or 20 things to about 12.
- **The comparison shows the unflattering numbers too.** Matching protein with beans and tofu often costs 50 to 150 more calories, and the page says so.
- **Detail waits to be asked for.** The first page shows protein, calories and minutes. Carbs, fats, sodium, iron and calcium are one tap further, and one setting turns every number off.
- **A dislike changes as little as possible.** Rule out a food from the plate it's on, and only that part of the dish changes. If a long list of dislikes leaves nothing to suggest, the app bends and says so. It never bends on allergens.

## Where things are

```
frontend/src/data      foods, pack sizes, dishes, usual meals, emissions, and the USDA snapshot
frontend/src/engine    solver, suggestions and swaps, weeks, wording, recipes, storage, links
frontend/src/art       code that draws each plate (there are no image files)
frontend/src/ui        the pages
frontend/moved         what the app's first address serves: a page that sends people to the new one
frontend/test          checks for all of the above
legacy/azure           the original Azure version, kept for reference
```

**To add a food**, give it an entry in `foods.js` with its USDA id, add the id to the options of the dishes it suits in `dishes.js`, draw it in `art/foods.js`, say how it's sold in `packs.js`, add it to a group in `KINDS` if people would rule it out by a plainer name ("beans"), and run `node scripts/usda-snapshot.mjs` to fetch its numbers. If its cooking line mentions something it doesn't list, like a squeeze of lime, name that in `also`, so it reaches the recipe and the shopping list. Then add its id to the **end** of the list in `codes.js`: links store foods by their place in that list, so changing the order would break every link already sent. The same goes for new dishes and usual meals. The tests will say what's missing.

**To change the address people write to**, change `CONTACT` in `frontend/src/config.js`.

**To rename the app**, change `frontend/src/config.js`, `frontend/index.html`, `frontend/moved/index.html` and `frontend/public/manifest.webmanifest`. It started out as NutriSolver, and three things nobody sees still say so, because something depends on each: this repository (its GitHub Pages address, and every link sent from there), the project name in `frontend/wrangler.jsonc` (it has to match Cloudflare's) and the key that saved plates are stored under.

## Links for coaches

`#coach` makes a link that opens the app under a coach's name, with a short note and a link to their own page. It can carry a week of plates too, and then it opens on that week and its shopping list. Clients can copy a short summary of how the week went and send it back themselves.

It is meant as one link for all of a coach's clients, who adjust it for themselves. It can set a protein target, a plate size and foods to leave out, but starts with none of them: the [American Council on Exercise](https://www.acefitness.org/resources/pros/expert-articles/6248/nutrition-scope-of-practice-what-you-can-do-as-a-personal-trainer/), for one, tells trainers not to make individual recommendations or give clients specific meal plans, and state rules differ.

Everything is inside the link. Nothing is stored anywhere, and anyone who has the link can read what's in it, so it's no place for a client's name or health details.

## Data and credits

- Nutrition: U.S. Department of Agriculture, Agricultural Research Service, [FoodData Central](https://fdc.nal.usda.gov/) (public domain). Each food in `foods.js` carries the id of its record.
- Emissions: Poore and Nemecek (2018), processed by [Our World in Data](https://ourworldindata.org/environmental-impacts-of-food), CC BY 4.0. These are world averages, good for comparing two plates and not for accounting.
- How long fresh food keeps: [The Food Keeper](https://web1.augusta.edu/student-affairs/documents/foodkeeperbrochure.pdf), Food Marketing Institute and Cornell University. Pack sizes in `packs.js` are estimates of typical U.S. packs.
- Typeface: [Gabarito](https://github.com/naipefoundry/gabarito), SIL Open Font License 1.1.
- Code: all rights reserved, see [LICENSE](LICENSE). Versions up to `0d38d45` were released under MIT, and copies of those keep that license. Libraries keep their own licenses, which the build collects in `licenses.txt`.

These are meal ideas, not medical or dietary advice.

## The original version

`legacy/azure` holds the first version: a Python solver on Azure Functions with PostgreSQL and Terraform. Its own [README](legacy/azure/README.MD) describes it. Nothing in it runs or deploys any more, and its two deploy workflows are kept as files in `legacy/azure/workflows`. The matching front end is in the git history at `6acd59e`.
