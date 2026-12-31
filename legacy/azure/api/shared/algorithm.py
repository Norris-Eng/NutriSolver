import logging
import numpy as np
from scipy.optimize import minimize

PORTION_BOUNDS = {
    "BASE":   (100, 400),
    "ANCHOR": (80,  300),
    "SIDE":   (50,  250),
    "BOOSTER": (10,  60)
}

def optimize_portion_sizes(ingredients, targets):
    try:
        import numpy as np
        from scipy.optimize import minimize
    except ImportError as e:
        logging.error(f"CRITICAL: Math libraries failed to load. {e}")
        raise e

    densities = []
    bounds = []
    names = []
    required_protein = targets.get('protein', 0)

    for name, role, macros in ingredients:
        names.append(name)
        c_g = float(macros.get('calories', 0)) / 100.0
        p_g = float(macros.get('protein', 0)) / 100.0
        f_g = float(macros.get('fat', 0)) / 100.0
        carb_g = float(macros.get('carbs', macros.get('carbohydrate', 0))) / 100.0

        densities.append([c_g, p_g, f_g, carb_g])

        # Pull baseline static bounds
        role_bound = list(PORTION_BOUNDS.get(role, (50, 200)))

        # DYNAMIC BOUND EXPANSION
        # If this is the ANCHOR, stretch the upper bound to make sure the protein target is mathematically possible
        if role == "ANCHOR" and p_g > 0.05:
            theoretical_yield = role_bound[1] * p_g
            if required_protein > theoretical_yield:
                # Expand bound to hit target + 10% buffer, hard-capped at 600g to prevent stomach distension
                required_grams = (required_protein / p_g) * 1.10
                role_bound[1] = min(max(role_bound[1], required_grams), 600)

        bounds.append(tuple(role_bound))

    densities = np.array(densities)

    # Calculate Implied Carbs
    remainder_cals = targets['calories'] - (targets['protein']*4 + targets['fat']*9)
    target_carbs = max(0, remainder_cals / 4)

    target_vec = np.array([
        targets['calories'],
        targets['protein'],
        targets['fat'],
        target_carbs
    ])

    def objective(grams_array):
        total_macros = np.dot(grams_array, densities)
        error = np.sum((total_macros - target_vec) ** 2)
        return error

    x0 = [sum(b)/2 for b in bounds]
    result = minimize(objective, x0, method='SLSQP', bounds=bounds)

    # 4. FORMAT RESULTS
    optimized_meal = []
    total_stats = {"calories": 0, "protein": 0, "fat": 0, "carbs": 0}

    for i, grams in enumerate(result.x):
        final_g = round(grams, 1)
        c = final_g * densities[i][0]
        p = final_g * densities[i][1]
        f = final_g * densities[i][2]
        carb = final_g * densities[i][3]

        total_stats["calories"] += c
        total_stats["protein"] += p
        total_stats["fat"] += f
        total_stats["carbs"] += carb

        optimized_meal.append({
            "name": names[i],
            "role": ingredients[i][1], # Pass role back for UI
            "grams": final_g,
            "macros": {
                "calories": round(c),
                "protein": round(p),
                "fat": round(f),
                "carbs": round(carb)
            }
        })

    return optimized_meal, total_stats

def calculate_tdee(weight_kg, height_cm, age, gender, activity_multiplier):
    s_val = 5 if gender.lower() == 'male' else -161
    bmr = (10 * weight_kg) + (6.25 * height_cm) - (5 * age) + s_val
    return bmr * activity_multiplier

def get_macros_from_profile(profile):
    # 1. Calculate Daily TDEE
    tdee = calculate_tdee(
        profile['weight'],
        profile['height'],
        profile['age'],
        profile['gender'],
        profile['activity']
    )

    # 2. Macro Split Strategy
    daily_protein_g = (tdee * 0.30) / 4
    daily_fat_g = (tdee * 0.35) / 9

    # 3. The Daily State Ledger Logic
    consumed = profile.get('consumed', {"calories": 0, "protein": 0, "fat": 0})
    remaining_meals = profile.get('remaining_meals', profile.get('meals', 3))

    if remaining_meals <= 0:
        remaining_meals = 1

    # Calculate exact deficits
    remaining_cals = max(0, tdee - consumed.get('calories', 0))
    remaining_prot = max(0, daily_protein_g - consumed.get('protein', 0))
    remaining_fat = max(0, daily_fat_g - consumed.get('fat', 0))

    # 4. BIOLOGICAL CAPACITY CEILINGS (40% Rule)
    # A human should generally not consume more than 40% of daily TDEE in one sitting (optimally)
    max_cals = tdee * 0.40
    max_prot = daily_protein_g * 0.40
    max_fat = daily_fat_g * 0.40

    # 5. Intercept and cap targets
    target_cals = min(remaining_cals / remaining_meals, max_cals)
    target_prot = min(remaining_prot / remaining_meals, max_prot)
    target_fat = min(remaining_fat / remaining_meals, max_fat)

    return {
        "daily_baseline": {
            "calories": int(tdee),
            "protein": int(daily_protein_g),
            "fat": int(daily_fat_g)
        },
        "consumed_today": consumed,
        "biological_caps": {
            "max_calories_per_meal": int(max_cals),
            "max_protein_per_meal": int(max_prot),
            "max_fat_per_meal": int(max_fat)
        },
        "per_meal_target": {
            "calories": int(target_cals),
            "protein": int(target_prot),
            "fat": int(target_fat)
        },
        # Expose raw deficit so frontend can warn user if cap was enforced
        "uncapped_deficit": {
            "calories": int(remaining_cals / remaining_meals),
            "protein": int(remaining_prot / remaining_meals)
        }
    }
