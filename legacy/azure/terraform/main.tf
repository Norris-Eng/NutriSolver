terraform {
  required_providers {
    azurerm = {
      source  = "hashicorp/azurerm"
      version = "~> 3.0"
    }
  }
}

provider "azurerm" {
  features {}
}

# 1. Resource Group
resource "azurerm_resource_group" "rg" {
  name     = "rg-${var.project_name}-${var.environment}"
  location = var.location
}

# 2. PostgreSQL Flexible Server
# B_Standard_B1ms is the cheapest burstable tier
resource "azurerm_postgresql_flexible_server" "postgres" {
  name                   = "psql-${var.project_name}-${var.environment}"
  resource_group_name    = azurerm_resource_group.rg.name
  location               = azurerm_resource_group.rg.location
  version                = "16"
  administrator_login    = "nutriadmin"
  administrator_password = var.db_password
  zone                   = "1"

  storage_mb   = 32768
  storage_tier = "P4"
  sku_name     = "B_Standard_B1ms"
}

# 3. Database inside the Server
resource "azurerm_postgresql_flexible_server_database" "db" {
  name      = "nutrisolver_db"
  server_id = azurerm_postgresql_flexible_server.postgres.id
  collation = "en_US.utf8"
  charset   = "UTF8"
}

# 4. Firewall Rule: Allowing my ip so I can push data
resource "azurerm_postgresql_flexible_server_firewall_rule" "allow_me" {
  name             = "allow-architect-local"
  server_id        = azurerm_postgresql_flexible_server.postgres.id
  start_ip_address = var.my_ip_address
  end_ip_address   = var.my_ip_address
}

# 5. Firewall Rule: Allow Azure Services (future App Service/Functions)
resource "azurerm_postgresql_flexible_server_firewall_rule" "allow_azure" {
  name             = "allow-azure-services"
  server_id        = azurerm_postgresql_flexible_server.postgres.id
  start_ip_address = "0.0.0.0"
  end_ip_address   = "0.0.0.0"
}

# OUTPUTS
output "postgres_server_host" {
  value = azurerm_postgresql_flexible_server.postgres.fqdn
}

output "postgres_db_name" {
  value = azurerm_postgresql_flexible_server_database.db.name
}

output "postgres_admin_user" {
  value = "nutriadmin"
}

# --- FUNCTION APP INFRASTRUCTURE ---

# 6. Storage Account (Function App needs this)
resource "azurerm_storage_account" "sa" {
  name                     = "st${var.project_name}${var.environment}${random_id.unique.hex}" # Must be unique globally
  resource_group_name      = azurerm_resource_group.rg.name
  location                 = azurerm_resource_group.rg.location
  account_tier             = "Standard"
  account_replication_type = "LRS"
}

# 7. Random ID for unique storage name
resource "random_id" "unique" {
  byte_length = 4
}

# 8. App Service Plan
resource "azurerm_service_plan" "plan" {
  name                = "plan-${var.project_name}-${var.environment}"
  resource_group_name = azurerm_resource_group.rg.name
  location            = azurerm_resource_group.rg.location
  os_type             = "Linux"
  sku_name            = "B1"  # Basic Tier (Dedicated)
}

# 9. The Function App (Python)
resource "azurerm_linux_function_app" "api" {
  name                = "func-${var.project_name}-${var.environment}"
  resource_group_name = azurerm_resource_group.rg.name
  location            = azurerm_resource_group.rg.location
  service_plan_id     = azurerm_service_plan.plan.id
  storage_account_name       = azurerm_storage_account.sa.name
  storage_account_access_key = azurerm_storage_account.sa.primary_access_key

  site_config {
    application_stack {
      python_version = "3.10" # Matches local env
    }

    cors {
      allowed_origins = [
        "https://${azurerm_static_web_app.frontend.default_host_name}"
      ]
      support_credentials = false
    }
  }

  # AUTOMATICALLY INJECT THE DB CONNECTION STRING
  app_settings = {
    "DB_CONNECTION_STRING" = "dbname=nutrisolver_db user=nutriadmin password=${var.db_password} host=${azurerm_postgresql_flexible_server.postgres.fqdn} sslmode=require"
    "ENABLE_ORYX_BUILD"    = "false"
    "SCM_DO_BUILD_DURING_DEPLOYMENT" = "false"
  }
}

# OUTPUT THE URL
output "function_app_name" {
  value = azurerm_linux_function_app.api.name
}

output "function_app_url" {
  value = azurerm_linux_function_app.api.default_hostname
}

# 10. The Frontend Host (Static Web App)
resource "azurerm_static_web_app" "frontend" {
  name                = "swa-${var.project_name}-${var.environment}"
  resource_group_name = azurerm_resource_group.rg.name
  location            = "centralus" # Keeping close to API
  sku_tier            = "Free"
  sku_size            = "Free"
}

# OUTPUT THE DEPLOYMENT KEY
output "swa_deployment_token" {
  value     = azurerm_static_web_app.frontend.api_key
  sensitive = true
}

output "frontend_url" {
  value = azurerm_static_web_app.frontend.default_host_name
}
