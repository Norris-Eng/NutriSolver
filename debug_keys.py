import json

INPUT_FILENAME = "fndds_2024.json"

try:
    with open(INPUT_FILENAME, 'r', encoding='utf-8') as f:
        data = json.load(f)
        # Handle root structure (List vs Dict)
        if isinstance(data, dict):
            # Try to find the main list key
            keys = list(data.keys())
            target_key = "SurveyFoods" if "SurveyFoods" in keys else keys[0]
            items = data[target_key]
        else:
            items = data

        print(f"--- JSON STRUCTURE INSPECTION ---")
        item = items[0] # Grab the first food item

        print(f"ROOT KEYS FOUND: {list(item.keys())}")

        # Check for the 8-digit code
        print("\n--- LOOKING FOR 8-DIGIT CODES ---")
        for k, v in item.items():
            if isinstance(v, int) and len(str(v)) == 8:
                print(f"✅ CANDIDATE FOUND: '{k}': {v} (This looks like a foodCode!)")
            elif isinstance(v, str) and v.isdigit() and len(v) == 8:
                print(f"✅ CANDIDATE FOUND: '{k}': {v} (String format)")

except Exception as e:
    print(f"Error: {e}")
