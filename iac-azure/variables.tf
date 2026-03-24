# ─────────────────────────────────────────────
# Required
# ─────────────────────────────────────────────

variable "subscription_id" {
  description = "Azure subscription ID"
  type        = string
}

# ─────────────────────────────────────────────
# Optional – sensible defaults
# ─────────────────────────────────────────────

variable "location" {
  description = "Azure region for all resources"
  type        = string
  default     = "westeurope"
}

variable "project" {
  description = "Project name used for resource naming (lowercase, no spaces)"
  type        = string
  default     = "tournamentevo"

  validation {
    condition     = can(regex("^[a-z0-9]+$", var.project))
    error_message = "Project name must be lowercase alphanumeric only."
  }
}

variable "environment" {
  description = "Environment name (dev, staging, prod)"
  type        = string
  default     = "prod"
}

variable "image_tag" {
  description = "Docker image tag. Change this value to trigger a rebuild & redeploy."
  type        = string
  default     = "v1"
}

variable "container_cpu" {
  description = "CPU cores for the container (0.25, 0.5, 1, 2)"
  type        = number
  default     = 0.25
}

variable "container_memory" {
  description = "Memory for the container in Gi (must match CPU tier)"
  type        = string
  default     = "0.5Gi"
}

variable "max_replicas" {
  description = "Maximum number of container replicas (1 for SQLite)"
  type        = number
  default     = 1
}
