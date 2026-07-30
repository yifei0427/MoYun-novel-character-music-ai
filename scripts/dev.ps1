$env:PORT="5000"

Write-Host "Starting HTTP service on port $env:PORT..."

pnpm tsx watch src/server.ts