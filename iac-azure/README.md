# Azure Container Apps – Terraform Deployment

Deploy **Tournament Evo** (Blazor Server + SQLite) to Azure Container Apps with scale-to-zero, persistent storage, and managed identity.

## Architecture

```
Internet
  │
  ▼
Azure Container Apps  (scale 0 → 1)
  ├── Blazor Server app (.NET 10)
  └── /data  ──▶  Azure Files (SQLite persistence)

Azure Container Registry  (Basic – image storage)
Log Analytics Workspace   (logs & diagnostics)
```

## Prerequisites

| Tool | Version | Install |
|------|---------|---------|
| Azure CLI | ≥ 2.60 | [Install](https://learn.microsoft.com/cli/azure/install-azure-cli) |
| Terraform | ≥ 1.5 | [Install](https://developer.hashicorp.com/terraform/install) |
| Azure Subscription | — | [Free trial](https://azure.microsoft.com/free) |

> **No local Docker needed** – images are built in the cloud via ACR Tasks.

## Quick Start

### 1. Authenticate

```bash
az login
az account list -o table          # note your Subscription ID
az account set --subscription "YOUR_SUBSCRIPTION_ID"
```

### 2. Configure

```bash
cd iac-azure
cp terraform.tfvars.example terraform.tfvars
```

Edit `terraform.tfvars` and set your **subscription ID**:

```hcl
subscription_id = "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
```

### 3. Deploy

```bash
terraform init
terraform plan        # review what will be created
terraform apply       # type 'yes' to confirm
```

Deployment takes **3–5 minutes**. When complete, Terraform prints:

```
app_url = "https://ca-tournamentevo-prod.<hash>.westeurope.azurecontainerapps.io"
```

Open that URL in your browser.

### 4. Verify

```bash
curl -s -o /dev/null -w "%{http_code}" "$(terraform output -raw app_url)"
# → 200
```

## Updating the App

After changing code in `app-evo/`, bump the image tag:

```bash
terraform apply -var="image_tag=v2"
```

Or force a rebuild of the current tag:

```bash
terraform apply -replace="terraform_data.image_build"
```

## Tear Down

```bash
terraform destroy     # removes ALL Azure resources
```

## Cost Breakdown

| Resource | Monthly Cost |
|----------|-------------|
| Container Registry (Basic) | ~$5.00 |
| Container Apps (Consumption, scale-to-zero) | ~$0–2.00 |
| Azure Files (1 GB LRS) | ~$0.06 |
| Log Analytics (< 5 GB free tier) | $0.00 |
| DDoS Protection (Basic, included) | $0.00 |
| **Total** | **~$5–7** |

When the app is scaled to zero (no traffic), compute cost is **$0**.

## Configuration Reference

| Variable | Default | Description |
|----------|---------|-------------|
| `subscription_id` | — | **(required)** Azure subscription ID |
| `location` | `westeurope` | Azure region |
| `project` | `tournamentevo` | Project name (lowercase alphanumeric) |
| `environment` | `prod` | Environment name |
| `image_tag` | `v1` | Docker image tag (change to redeploy) |
| `container_cpu` | `0.25` | CPU cores (0.25, 0.5, 1, 2) |
| `container_memory` | `0.5Gi` | Memory (must match CPU tier) |
| `max_replicas` | `1` | Max replicas (keep at 1 for SQLite) |

## Outputs

| Output | Description |
|--------|-------------|
| `app_url` | Public HTTPS URL of the application |
| `resource_group` | Azure resource group name |
| `acr_login_server` | Container Registry login server |
| `container_app_name` | Container App name |
| `latest_revision` | Currently deployed revision name |

## Notes

- **SQLite persistence**: The database file lives on an Azure Files share mounted at `/data`. Data survives container restarts, scale-to-zero events, and redeployments.
- **Scale-to-zero**: The app scales to 0 replicas after ~5 minutes of inactivity. First request after idle has a **cold start of 5–10 seconds**.
- **Max replicas = 1**: SQLite does not support concurrent writers. Keep `max_replicas` at 1.
- **DDoS**: Azure DDoS Basic is included at no cost. For additional WAF/DDoS, place Cloudflare (free tier) in front.
- **.NET 10**: If the `mcr.microsoft.com/dotnet/sdk:10.0` image is not yet available, change the Dockerfile tags to `10.0-preview`.
