import azure.functions as func

from blueprints.solver import solver_bp
from blueprints.profile import profile_bp
from blueprints.ingredients import ingredients_bp
from blueprints.hydration import hydration_bp

app = func.FunctionApp()

app.register_functions(solver_bp)
app.register_functions(profile_bp)
app.register_functions(ingredients_bp)
app.register_functions(hydration_bp)
