# Web Attention Preview - Google Cloud Run deployment template
#
# Before using:
# 1. Replace <YOUR_GCP_PROJECT_ID>.
# 2. Create the Gemini API key secret manually in Google Secret Manager.
# 3. Do not put real API keys in this repository.

$PROJECT_ID = "<YOUR_GCP_PROJECT_ID>"
$SERVICE_NAME = "web-attention-preview"
$REGION = "asia-east1"
$SECRET_NAME = "gemini-api-key"

if ($PROJECT_ID -eq "<YOUR_GCP_PROJECT_ID>") {
    throw "Please set PROJECT_ID before deploying."
}

Write-Host "--- 1. Enabling APIs ---" -ForegroundColor Cyan
gcloud services enable run.googleapis.com artifactregistry.googleapis.com secretmanager.googleapis.com --project $PROJECT_ID

Write-Host "--- 2. Deploying to Cloud Run ---" -ForegroundColor Cyan
gcloud run deploy $SERVICE_NAME `
    --source . `
    --region $REGION `
    --project $PROJECT_ID `
    --platform managed `
    --no-allow-unauthenticated `
    --set-secrets="GEMINI_API_KEY=$SECRET_NAME`:latest" `
    --set-env-vars="NODE_ENV=production" `
    --timeout=120 `
    --memory=2Gi `
    --cpu=1

Write-Host "--- Deployment finished ---" -ForegroundColor Green
