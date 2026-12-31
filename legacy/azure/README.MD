# NutriSolver: Azure Serverless Architecture

![License](https://img.shields.io/badge/license-MIT-green)

An infrastructure-first demonstration of a modular, serverless application deployed on Azure.

This repository was not optimized for consumer use. It exists to showcase automated provisioning, domain-driven API design, and cloud-native state management using Terraform, alongside advanced math optimization for nutritional targeting.

## Infrastructure Topology

The environment is defined in code (`terraform/main.tf`) and relies on the `azurerm` provider to orchestrate the following:

* **Compute:** Azure Linux Function App running Python 3.10 on a B1 Dedicated Service Plan.
* **State:** Azure PostgreSQL Flexible Server (v16) on a burstable `B_Standard_B1ms` tier, injected dynamically into the Function App environment variables.
* **Storage:** Locally Redundant Storage (LRS) Account handling Function App operational telemetry.
* **Edge:** Azure Static Web App providing global content delivery for a React/Vite frontend.

## API Architecture

The backend utilizes modular routing. `api/function_app.py` registers blueprints to isolate domain logic:

* `solver`: Algorithmic evaluation utilizing `scipy.optimize.minimize` (SLSQP) to calculate exact ingredient portion sizes against target macro constraints.
* `profile`: Identity state encapsulation, calculating TDEE and enforcing 40% biological capacity ceilings for realistic meal distribution.
* `ingredients`: Datastore interaction for nutritional primitives, featuring randomized querying with matrix filtering (cuisine types, vegan constraints, protein-density pre-screening).
* `hydration`: Database ingestion protocol for truncating and seeding the PostgreSQL instance with base `nutrisolver_seed_data.json` records.

## Threat Modeling & Deferred Hardening

* The /solve endpoint executes an unconstrained SLSQP optimization matrix. Production deployment requires an API Gateway enforcing rate-limiting (e.g., Token Bucket algorithm) to mitigate algorithmic denial-of-service (L7) attacks against the compute tier.
* The PostgreSQL datastore relies on the 0.0.0.0 firewall exception for Azure service ingress to maintain an infrastructure footprint. Production elevation requires VNet subnet delegation to isolate database traffic to the Function App's virtual network, eliminating public endpoint exposure.

## State of the Build

`Disclaimer`: This is an incomplete architectural foundation, not a production-ready backend. The domain complexity of stochastic metabolic optimization is high, and this repository represents the initial infrastructure topology and mathematical proof-of-concept.

Current status:

**Provisioned & Functional**
* Full infrastructure-as-code deployment pipeline.
* Database ingress and firewall exception handling for local architect debugging.
* SciPy optimization matrix with dynamic bound expansion for stochastic meal generation.
* Frontend Vite scaffolding.

**Pending Implementation**
* **UI/API Binding:** The React frontend needs explicit fetch integration with the Function App endpoints.
* **CI/CD Orchestration:** GitHub Actions pipelines (`main_func-nutrisolver-dev.yml` and `azure-static-web-apps.yml`) are present but need deployment token binding.

## Deployment Sequence

Make sure the Azure CLI is authenticated and `var.db_password` / `var.my_ip_address` are defined in `terraform.tfvars`.

```bash
cd terraform
terraform init
terraform plan -out=tfplan
terraform apply "tfplan"
