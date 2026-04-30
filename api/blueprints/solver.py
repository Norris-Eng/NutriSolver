import azure.functions as func
import logging
import json
from shared.database import get_db_connection
from shared.algorithm import optimize_portion_sizes

solver_bp = func.Blueprint()

@solver_bp.route(route="solve", auth_level=func.AuthLevel.ANONYMOUS)
def SolveMeal(req: func.HttpRequest) -> func.HttpResponse:
    logging.info('Processing SolveMeal request.')

    try:
        req_body = req.get_json()
    except ValueError:
        return func.HttpResponse("Invalid JSON", status_code=400)

    target_cals = req_body.get('target_calories', 600)
    target_prot = req_body.get('target_protein', 30)
    target_fat  = req_body.get('target_fat', 20)
    cuisine     = req_body.get('cuisine', 'ASIAN')
    is_vegan    = req_body.get('is_vegan', True)
    locked_vars = req_body.get('locked_vars', {})

    conn = get_db_connection()
    if not conn:
        return func.HttpResponse("Database Unavailable", status_code=500)

    try:
        cur = conn.cursor()
        team = []
        roles = ["BASE", "ANCHOR", "SIDE", "BOOSTER"]

        for role in roles:
            # OPTION A: Locked (Deterministic)
            if role in locked_vars:
                sql = "SELECT name, role, macros FROM ingredients WHERE usda_id = %s"
                cur.execute(sql, (locked_vars[role],))
                row = cur.fetchone()
                if row:
                    team.append((row[0], row[1], row[2]))
                    continue # Skip to next role

            # OPTION B: Auto-Pilot (Stochastic)
            sql = "SELECT name, role, macros FROM ingredients WHERE role = %s"
            params = [role]

            # --- DIETICIAN FIX: Density Pre-Screening ---
            if role == "ANCHOR" and target_prot > 40:
                # Force high-yield isolates (>= 15g protein per 100g) for aggressive targets
                sql += " AND CAST(macros->>'protein' AS NUMERIC) >= 15.0"

            # --- CHEF FIX: Culinary Matrix Lock ---
            if cuisine and cuisine != "ALL":
                sql += " AND cuisines @> %s"
                params.append(json.dumps([cuisine]))

            if is_vegan:
                sql += " AND is_vegan = TRUE"

            sql += " ORDER BY RANDOM() LIMIT 1"

            cur.execute(sql, tuple(params))
            row = cur.fetchone()

            if row:
                team.append((row[0], row[1], row[2]))
            else:
                # --- NO AESTHETIC COMPROMISE ---
                error_msg = f"Solver Error: The Culinary Matrix failed to find a valid {role} for cuisine '{cuisine}'."
                if target_prot > 40 and role == "ANCHOR":
                    error_msg += " (Aggressive protein target required a high-density isolate that was not found)."
                return func.HttpResponse(error_msg, status_code=404)

        if len(team) < 4:
             return func.HttpResponse("Solver Error: Not enough ingredients found.", status_code=404)

        targets = {"calories": target_cals, "protein": target_prot, "fat": target_fat}
        meal_components, final_stats = optimize_portion_sizes(team, targets)

        response = {
            "targets": targets,
            "achieved": {k: round(v) for k, v in final_stats.items()},
            "meal": meal_components
        }

        return func.HttpResponse(json.dumps(response), mimetype="application/json", status_code=200)

    except Exception as e:
        logging.error(f"Solver failed: {e}")
        return func.HttpResponse(f"Server Error: {str(e)}", status_code=500)
    finally:
        conn.close()
