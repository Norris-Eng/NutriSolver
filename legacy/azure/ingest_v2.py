import json
import os

# --- CONFIGURATION ---
INPUT_FILENAME = "fndds_2024.json"
OUTPUT_FILE = "api/nutrisolver_seed_data.json"

class MagnumIngester:
    def __init__(self):
        self.raw_data = []
        self.processed_data = []

    def load_local_file(self):
        print(f"Reading {INPUT_FILENAME}...")
        if not os.path.exists(INPUT_FILENAME):
            print(f"❌ ERROR: {INPUT_FILENAME} not found.")
            return False

        try:
            with open(INPUT_FILENAME, 'r', encoding='utf-8') as f:
                data = json.load(f)
                self.raw_data = data.get('SurveyFoods', data.get('foods', []))
            print(f"✅ Loaded {len(self.raw_data)} items.")
            return True
        except Exception as e:
            print(f"❌ JSON Load Error: {e}")
            return False

    def _get_nutrient(self, item, nutrient_id):
        nutrients = item.get('foodNutrients', [])
        for n in nutrients:
            n_data = n.get('nutrient', {})
            n_id = n_data.get('id') or n.get('nutrientId')
            if n_id == nutrient_id:
                return n.get('amount', 0.0)
        return 0.0

    def decide_role(self, code_str, desc, macros):
        if not code_str or len(code_str) < 4: return "Unassigned"

        first_digit = code_str[0]
        desc_lower = desc.lower()
        p = macros['protein']
        f = macros['fat']

        # --- 1. DAIRY (Milk/Butter/Cheese) ---
        if first_digit == '1':
            return "BOOSTER"

        # --- 2/3. MEAT/EGGS/SEAFOOD ---
        elif first_digit in ['2', '3']: return "ANCHOR"

        # --- 4. LEGUMES, NUTS, SEEDS ---
        elif first_digit == '4':
            # Soy Sauce / Flavor Trap
            if any(x in desc_lower for x in ["sauce", "shoyu", "tamari", "beverage", "milk"]):
                return "BOOSTER"
            # Density Filter
            if p < 4.0: return "BOOSTER"
            # Nut Butter Filter
            elif f > p: return "BOOSTER"
            else: return "ANCHOR" # True Beans/Tofu

        # --- 5. GRAINS ---
        elif first_digit == '5': return "BASE"

        # --- 6/7. FRUITS/VEG ---
        elif first_digit == '6': return "SIDE"
        elif first_digit == '7':
            return "BASE" if code_str.startswith('71') else "SIDE"

        # --- 8. FATS (Oils/Dressings) ---
        elif first_digit == '8':
            return "BOOSTER"

        # --- 9. BEVERAGES ---
        elif first_digit == '9':
            return "BOOSTER"

        return "Unassigned"

    def process(self):
        print("STARTING V2.2 INGESTION (MARINE & BYPRODUCT PATCH)...")

        count_success = 0

        # EXHAUSTIVE EXCLUSION LIST
        non_vegan_keywords = [
            # Mammals & Poultry
            "beef", "chicken", "pork", "turkey", "lamb", "bacon", "sausage", "veal", "venison",
            # Marine Life & Crustaceans
            "fish", "crab", "shrimp", "lobster", "clam", "oyster", "mussel", "scallop",
            "squid", "octopus", "anchovy", "sardine", "tuna", "salmon", "crawfish",
            # Dairy & Byproducts
            "cheese", "milk", "egg", "butter", "cream", "honey", "lard", "yoghurt", "yogurt",
            "gelatin", "whey", "casein", "ghee", "tallow"
        ]

        for item in self.raw_data:
            desc = item.get('description', "Unknown")
            food_code = str(item.get('foodCode', ''))

            macros = {
                "calories": self._get_nutrient(item, 1008),
                "protein":  self._get_nutrient(item, 1003),
                "fat":      self._get_nutrient(item, 1004),
                "carbs":    self._get_nutrient(item, 1005),
            }

            role = self.decide_role(food_code, desc, macros)

            if role == "Unassigned" or role == "FLAVOR": continue

            is_vegan = True

            # Auto-flag primary meat/dairy categories
            if food_code[0] in ['1','2','3']: is_vegan = False

            # Text scan for hidden non-vegan ingredients
            if is_vegan:
                desc_lower = desc.lower()
                for term in non_vegan_keywords:
                    # Token matching to avoid partial word triggers (e.g. 'crab' in 'crabapple')
                    # Pad with spaces to ensure standalone word or check start/ends
                    if term in desc_lower.split() or term in desc_lower:
                        # EXCEPTIONS
                        if term == "milk" and any(x in desc_lower for x in ["soy", "almond", "coconut", "rice", "oat", "hemp"]): continue
                        if term == "butter" and any(x in desc_lower for x in ["peanut", "almond", "apple", "cocoa", "sunflower"]): continue
                        if term == "cream" and any(x in desc_lower for x in ["ice", "coconut"]): continue
                        if term == "egg" and ("veggie" in desc_lower or "eggplant" in desc_lower): continue
                        if term == "cheese" and ("head" in desc_lower or "macaroni" in desc_lower and "vegan" in desc_lower): continue
                        if term == "crab" and "apple" in desc_lower: continue
                        if term == "honey" and "dew" in desc_lower: continue

                        is_vegan = False
                        break

            self.processed_data.append({
                "usda_id": food_code,
                "name": desc,
                "role": role,
                "is_vegan": is_vegan,
                "macros": macros
            })
            count_success += 1

        print(f"Results: Generated {count_success} cleanly filtered items.")

    def save(self):
        with open(OUTPUT_FILE, 'w') as f:
            json.dump(self.processed_data, f, indent=2)
        print(f"Saved to {OUTPUT_FILE}")

if __name__ == "__main__":
    ingester = MagnumIngester()
    if ingester.load_local_file():
        ingester.process()
        ingester.save()
