# ─────────────────────────────────────────────
# Locals
# ─────────────────────────────────────────────

locals {
  name_suffix = "${var.project}-${var.environment}"

  # ACR and Storage names must be alphanumeric only (no hyphens)
  acr_name     = "cr${var.project}${var.environment}"
  storage_name = "st${var.project}${var.environment}"

  common_tags = {
    Project     = var.project
    Environment = var.environment
    ManagedBy   = "terraform"
  }
}

# ─────────────────────────────────────────────
# Resource Group
# ─────────────────────────────────────────────

resource "azurerm_resource_group" "main" {
  name     = "rg-${local.name_suffix}"
  location = var.location
  tags     = local.common_tags
}

# ─────────────────────────────────────────────
# Container Registry  (Basic ≈ $5/mo)
# ─────────────────────────────────────────────

resource "azurerm_container_registry" "main" {
  name                = local.acr_name
  resource_group_name = azurerm_resource_group.main.name
  location            = azurerm_resource_group.main.location
  sku                 = "Basic"
  admin_enabled       = false
  tags                = local.common_tags
}

# ─────────────────────────────────────────────
# Managed Identity  (secure ACR pull – no passwords)
# ─────────────────────────────────────────────

resource "azurerm_user_assigned_identity" "main" {
  name                = "id-${local.name_suffix}"
  resource_group_name = azurerm_resource_group.main.name
  location            = azurerm_resource_group.main.location
  tags                = local.common_tags
}

resource "azurerm_role_assignment" "acr_pull" {
  scope                = azurerm_container_registry.main.id
  role_definition_name = "AcrPull"
  principal_id         = azurerm_user_assigned_identity.main.principal_id
}

# Azure AD RBAC propagation can take up to 30 s
resource "time_sleep" "rbac_propagation" {
  depends_on      = [azurerm_role_assignment.acr_pull]
  create_duration = "30s"
}

# ─────────────────────────────────────────────
# Log Analytics  (free tier: 5 GB/mo ingestion)
# ─────────────────────────────────────────────

resource "azurerm_log_analytics_workspace" "main" {
  name                = "law-${local.name_suffix}"
  resource_group_name = azurerm_resource_group.main.name
  location            = azurerm_resource_group.main.location
  sku                 = "PerGB2018"
  retention_in_days   = 30
  tags                = local.common_tags
}

# ─────────────────────────────────────────────
# Storage Account + File Share  (SQLite persistence)
# ─────────────────────────────────────────────

resource "azurerm_storage_account" "main" {
  name                     = local.storage_name
  resource_group_name      = azurerm_resource_group.main.name
  location                 = azurerm_resource_group.main.location
  account_tier             = "Standard"
  account_replication_type = "LRS"
  tags                     = local.common_tags
}

resource "azurerm_storage_share" "data" {
  name               = "appdata"
  storage_account_id = azurerm_storage_account.main.id
  quota              = 1 # 1 GB – more than enough for SQLite
}

# ─────────────────────────────────────────────
# Container Apps Environment  (Consumption plan)
# ─────────────────────────────────────────────

resource "azurerm_container_app_environment" "main" {
  name                       = "cae-${local.name_suffix}"
  resource_group_name        = azurerm_resource_group.main.name
  location                   = azurerm_resource_group.main.location
  log_analytics_workspace_id = azurerm_log_analytics_workspace.main.id
  tags                       = local.common_tags
}

resource "azurerm_container_app_environment_storage" "data" {
  name                         = "appdata"
  container_app_environment_id = azurerm_container_app_environment.main.id
  account_name                 = azurerm_storage_account.main.name
  share_name                   = azurerm_storage_share.data.name
  access_key                   = azurerm_storage_account.main.primary_access_key
  access_mode                  = "ReadWrite"
}

# ─────────────────────────────────────────────
# Build & Push Docker Image  (ACR Tasks – no local Docker needed)
# ─────────────────────────────────────────────

resource "terraform_data" "image_build" {
  triggers_replace = var.image_tag

  provisioner "local-exec" {
    command = "az acr build --registry ${azurerm_container_registry.main.name} --image tournament-evo:${var.image_tag} ${path.module}/../app-evo"
  }

  depends_on = [azurerm_container_registry.main]
}

# ─────────────────────────────────────────────
# Container App
# ─────────────────────────────────────────────

resource "azurerm_container_app" "main" {
  name                         = "ca-${local.name_suffix}"
  container_app_environment_id = azurerm_container_app_environment.main.id
  resource_group_name          = azurerm_resource_group.main.name
  revision_mode                = "Single"
  tags                         = local.common_tags

  identity {
    type         = "UserAssigned"
    identity_ids = [azurerm_user_assigned_identity.main.id]
  }

  registry {
    server   = azurerm_container_registry.main.login_server
    identity = azurerm_user_assigned_identity.main.id
  }

  ingress {
    external_enabled = true
    target_port      = 8080
    transport        = "auto"

    traffic_weight {
      percentage      = 100
      latest_revision = true
    }
  }

  template {
    min_replicas    = 0
    max_replicas    = var.max_replicas
    revision_suffix = lower(replace(var.image_tag, ".", "-"))

    container {
      name   = "tournament-evo"
      image  = "${azurerm_container_registry.main.login_server}/tournament-evo:${var.image_tag}"
      cpu    = var.container_cpu
      memory = var.container_memory

      env {
        name  = "ASPNETCORE_ENVIRONMENT"
        value = "Production"
      }

      env {
        name  = "ASPNETCORE_FORWARDEDHEADERS_ENABLED"
        value = "true"
      }

      env {
        name  = "ConnectionStrings__DefaultConnection"
        value = "Data Source=/data/tournament.db"
      }

      volume_mounts {
        name = "data"
        path = "/data"
      }
    }

    volume {
      name         = "data"
      storage_name = azurerm_container_app_environment_storage.data.name
      storage_type = "AzureFile"
    }

    http_scale_rule {
      name                = "http-scaling"
      concurrent_requests = "10"
    }
  }

  depends_on = [
    terraform_data.image_build,
    time_sleep.rbac_propagation,
    azurerm_container_app_environment_storage.data,
  ]
}
