import azure.functions as func
import json
from shared.database import get_db_connection

ingredients_bp = func.Blueprint()

@ingredients_bp.route(route="ingredients", auth_level=func.AuthLevel.ANONYMOUS)
def GetIngredient(req: func.HttpRequest) -> func.HttpResponse:
    role = req.params.get('role')
    cuisine = req.params.get('cuisine')
    vegan_only = req.params.get('vegan')
    search_term = req.params.get('search')

    sql = "SELECT usda_id, name, role, macros, cuisines FROM ingredients WHERE 1=1"
    params = []

    if search_term:
        sql += " AND name ILIKE %s"
        params.append(f"%{search_term}%")
    if role:
        sql += " AND role = %s"
        params.append(role.upper())
    if cuisine and cuisine != "ALL":
        sql += " AND cuisines @> %s"
        params.append(json.dumps([cuisine.upper()]))
    if vegan_only and vegan_only.lower() == 'true':
        sql += " AND is_vegan = TRUE"

    sql += " ORDER BY RANDOM() LIMIT 20;"

    conn = get_db_connection()
    if not conn:
        return func.HttpResponse("Database Unavailable", status_code=500)
    try:
        cur = conn.cursor()
        cur.execute(sql, tuple(params))
        rows = cur.fetchall()
        results = [{"id": r[0], "name": r[1], "role": r[2], "macros": r[3], "cuisines": r[4]} for r in rows]
        return func.HttpResponse(json.dumps(results), mimetype="application/json", status_code=200)
    except Exception as e:
        return func.HttpResponse(f"Server Error: {str(e)}", status_code=500)
    finally:
        conn.close()
