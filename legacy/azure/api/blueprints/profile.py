import azure.functions as func
import logging
import json
from shared.algorithm import get_macros_from_profile

profile_bp = func.Blueprint()

@profile_bp.route(route="calculate_profile", auth_level=func.AuthLevel.ANONYMOUS)
def CalculateProfile(req: func.HttpRequest) -> func.HttpResponse:
    logging.info('Processing CalculateProfile request with State Ledger.')
    try:
        req_body = req.get_json()

        profile = {
            "weight": float(req_body.get('weight', 70)),
            "height": float(req_body.get('height', 170)),
            "age": int(req_body.get('age', 30)),
            "gender": req_body.get('gender', 'male'),
            "activity": float(req_body.get('activity', 1.2)),
            "meals": int(req_body.get('meals', 3)),
            "remaining_meals": int(req_body.get('remaining_meals', 3)),
            "consumed": req_body.get('consumed', {"calories": 0, "protein": 0, "fat": 0})
        }

        targets = get_macros_from_profile(profile)

        return func.HttpResponse(json.dumps(targets), mimetype="application/json", status_code=200)

    except Exception as e:
        return func.HttpResponse(f"Error: {str(e)}", status_code=500)
