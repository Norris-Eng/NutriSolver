import { DISHES } from '../data/dishes.js';
import { USUALS } from '../data/usuals.js';
import { CONTACT, PREVIEW } from '../config.js';
import { Page, Write } from './bits.jsx';

const Out = ({ to, children }) => <a href={to} target="_blank" rel="noopener noreferrer">{children}</a>;

export default function About() {
  return (
    <Page title="How this works" className="prose">
      <p className="lead">Tell it what you’d normally eat. It finds a plate with about the same protein, in amounts you can measure with a cup, a spoon or by counting.</p>

      <h2>Why every plate is plant-based</h2>
      <p>On purpose. For most people, plants can match the protein they already eat, usually with more fiber and lower emissions, and no animals needed. You don’t have to call yourself anything to eat like this once, or often.</p>

      <h2>How it picks</h2>
      <p>There are {USUALS.length} everyday meals to start from and {DISHES.length} kinds of dish to answer with. For each plate it tries every sensible combination of portions and keeps the one closest to your target. That’s arithmetic done on your device. No AI is involved.</p>
      <p>Plates often come out 50 to 150 calories higher than the meal they match, because beans and tofu bring some carbs or fat along with their protein. The comparison under each plate shows it either way.</p>

      <h2>How it plans a week</h2>
      <p>It looks for plates that use the same ingredients, without straying far from the meals you picked or giving you the same dinner twice. Over 240 test weeks, four dinners planned together needed about 12 things from the store. The same four picked one at a time needed 19 or 20.</p>
      <p>The list counts in whole packs, using typical U.S. sizes, so check yours. How long fresh things keep comes from the <Out to="https://web1.augusta.edu/student-affairs/documents/foodkeeperbrochure.pdf">Food Keeper</Out>, by the Food Marketing Institute and Cornell University.</p>

      <h2>Where the numbers come from</h2>
      <p>Nutrition is from the U.S. Department of Agriculture’s <Out to="https://fdc.nal.usda.gov/">FoodData Central</Out>. Real food varies: treat grams as close and calories as roughly right.</p>
      <p>The label warnings come from U.S. labels in the same database. Even “plant-based” on the front doesn’t rule out egg or milk, and recipes change, so trust the label in your hand.</p>
      <p>Salt you add yourself isn’t counted, for either plate. Broth and teriyaki are counted as the low-sodium kind, because regular ones have two to five times the salt. Sugar isn’t listed, because USDA has no added-sugar figure for most of these foods.</p>
      <p>Iron from plants is harder to absorb, so the <Out to="https://ods.od.nih.gov/factsheets/Iron-Consumer/">National Institutes of Health</Out> says people who don’t eat meat need almost twice as much. Vitamin C on the same plate helps: peppers, broccoli, tomatoes or a squeeze of lemon.</p>
      <p>Emissions are world averages from Poore and Nemecek (2018), through <Out to="https://ourworldindata.org/environmental-impacts-of-food">Our World in Data</Out> (CC BY). Beef uses their lower, dairy-herd figure, and cooking oil is left out on both sides. Good enough to compare two plates, not to do your accounts. Most plates come out well below the meal they match. The exceptions are mostly things with little meat or cheese in them to begin with, like pancakes or a PB&amp;J, where the plate brings a lot more protein.</p>

      <h2>If you eat this way all the time</h2>
      <p>Take vitamin B12. Plant foods don’t naturally contain it and you can’t do without it. Fortified foods or a supplement cover it, and the <Out to="https://ods.od.nih.gov/factsheets/VitaminB12-Consumer/">National Institutes of Health</Out> explains how much. If beans are new to you, build up over a couple of weeks so your stomach can keep up.</p>

      <h2>What it isn’t</h2>
      <p>Medical advice. If you have kidney disease, diabetes, a history of disordered eating, or you’re pregnant, talk to a dietitian who knows you before changing much.</p>
      <p>Sized for children. The ideas can work for a family, but the amounts are for an adult. For a child who eats only plants, <Out to="https://pmc.ncbi.nlm.nih.gov/articles/PMC12580465/">European pediatric guidance</Out> calls for a B12 supplement and regular check-ins with a doctor and a dietitian.</p>

      <h2>What it knows about you</h2>
      <p>What you pick, save and set up stays on this device. There are no accounts, ads or trackers. If someone sends you a plate or a week, it travels inside the link, and they can’t see what you do with it.</p>
      {!PREVIEW && <p>Cloudflare hosts this page and, like any host, <Out to="https://www.cloudflare.com/privacypolicy/">sees visitors’ IP addresses</Out>.</p>}
      <p>On an iPhone, Safari clears a site’s data after 7 days without a visit. A copy on your Home Screen isn’t affected, and the <a href="#plates">Saved</a> page there shows how to add one. While those steps are open, the page’s address holds what you’ve saved, so the new icon can have it too. Close them before you share the page.</p>
      <h2>Questions, mistakes and ideas</h2>
      <p>Write to <Write about="a question or idea">{CONTACT}</Write>. If a number looks wrong, say which plate it was on.</p>
      {!PREVIEW && <p className="small">Built with open-source software and the Gabarito typeface. <a href="./licenses.txt">Their licenses</a></p>}
    </Page>
  );
}
