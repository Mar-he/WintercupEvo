output "app_url" {
  description = "Public URL of the deployed application"
  value       = "https://${azurerm_container_app.main.ingress[0].fqdn}"
}

output "resource_group" {
  description = "Resource group name"
  value       = azurerm_resource_group.main.name
}

output "acr_login_server" {
  description = "Container Registry login server"
  value       = azurerm_container_registry.main.login_server
}

output "container_app_name" {
  description = "Container App name"
  value       = azurerm_container_app.main.name
}

output "latest_revision" {
  description = "Latest deployed revision"
  value       = azurerm_container_app.main.latest_revision_name
}
