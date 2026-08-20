#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

SKIP_BUILD=false
for arg in "$@"; do
  if [[ "$arg" == "--skip-build" ]]; then
    SKIP_BUILD=true
  fi
done

if [[ -f .env.deploy ]]; then
  set -a
  # shellcheck disable=SC1091
  source .env.deploy
  set +a
fi

if ! command -v aws >/dev/null 2>&1; then
  echo "Error: AWS CLI is not installed. See https://docs.aws.amazon.com/cli/latest/userguide/getting-started-install.html"
  exit 1
fi

if [[ -z "${S3_BUCKET:-}" ]]; then
  echo "Error: S3_BUCKET is not set. Copy .env.deploy.example to .env.deploy and set your bucket name."
  exit 1
fi

AWS_ARGS=()
if [[ -n "${AWS_REGION:-}" ]]; then
  AWS_ARGS+=(--region "$AWS_REGION")
fi

if [[ -n "${AWS_PROFILE:-}" ]]; then
  export AWS_PROFILE
fi

if [[ "$SKIP_BUILD" == false ]]; then
  echo "Building..."
  npm run build
fi

if [[ ! -d dist ]]; then
  echo "Error: dist/ not found. Run npm run build first."
  exit 1
fi

echo "Syncing assets to s3://${S3_BUCKET}/..."
aws s3 sync dist/ "s3://${S3_BUCKET}/" \
  "${AWS_ARGS[@]}" \
  --delete \
  --exclude "index.html" \
  --cache-control "public, max-age=31536000, immutable"

echo "Uploading index.html..."
aws s3 cp dist/index.html "s3://${S3_BUCKET}/index.html" \
  "${AWS_ARGS[@]}" \
  --cache-control "public, max-age=0, must-revalidate" \
  --content-type "text/html"

if [[ -n "${CLOUDFRONT_DISTRIBUTION_ID:-}" ]]; then
  echo "Creating CloudFront invalidation..."
  aws cloudfront create-invalidation \
    "${AWS_ARGS[@]}" \
    --distribution-id "$CLOUDFRONT_DISTRIBUTION_ID" \
    --paths "/*"
fi

echo "Deploy complete."
