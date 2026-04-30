import azure.functions as func
import logging
import os
import json
from shared.database import get_db_connection

hydration_bp = func.Blueprint()

@hydration_bp.route(route="seed", auth_level=func.AuthLevel.ANONYMOUS)
def SeedDB(req: func.HttpRequest) -> func.HttpResponse:
    logging.info('Starting Mass Hydration...')
    conn = get_db_connection()
    if not conn:
        return func.HttpResponse("Database Unavailable", status_code=500)
    try:
        cur = conn.cursor()

        # Directory Traversal Protocol: Move up one level from blueprints/ to api/
        script_dir = os.path.dirname(os.path.realpath(__file__))
        parent_dir = os.path.dirname(script_dir)
        json_path = os.path.join(parent_dir, "nutrisolver_seed_data.json")

        if not os.path.exists(json_path):
            return func.HttpResponse(f"Error: Seed file not found at {json_path}", status_code=500)

        with open(json_path, 'r') as f:
            data = json.load(f)

        cur.execute("TRUNCATE TABLE ingredients RESTART IDENTITY;")
        for item in data:
            cur.execute("""
                INSERT INTO ingredients (usda_id, name, category, role, macros, cuisines, is_vegan)
                VALUES (%s, %s, %s, %s, %s::jsonb, %s::jsonb, %s)
            """, (item['usda_id'], item['name'], item.get('category','Unknown'), item['role'], json.dumps(item.get('macros',{})), json.dumps(item.get('cuisines',[])), item['is_vegan']))
        conn.commit()
        return func.HttpResponse(f"Hydrated {len(data)} items.", status_code=200)
    except Exception as e:
        conn.rollback()
        return func.HttpResponse(f"Seeding Failed: {str(e)}", status_code=500)
    finally:
        conn.close()
