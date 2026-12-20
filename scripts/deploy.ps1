param(
  [switch]$Push,
  [string]$CommitMsg = "chore: deploy personal website update"
)
$ErrorActionPreference = "Stop"
$RepoRoot = Split-Path -Parent $PSScriptRoot
Set-Location $RepoRoot

Write-Host "[1/4] Checking JS syntax..." -ForegroundColor Cyan
foreach ($js in @("assets\study-shell.js", "assets\study-3d.js", "assets\study-2d.js")) {
  if (Test-Path $js) {
    node --check $js
    if ($LASTEXITCODE -ne 0) { throw "Syntax error in $js" }
  }
}

Write-Host "[2/4] Packaging and uploading to Guangzhou ECS..." -ForegroundColor Cyan
$TmpTar = Join-Path $env:TEMP "chenqiyue-site-deploy.tar.gz"
python -c "
import tarfile, os
items = ['index.html','404.html','robots.txt','sitemap.xml','site.webmanifest','assets']
with tarfile.open(r'$TmpTar', 'w:gz') as tf:
    for it in items:
        if os.path.exists(it):
            tf.add(it, arcname=it)
"
scp -P 443 $TmpTar root@120.24.49.174:/tmp/chenqiyue-site-deploy.tar.gz
ssh -p 443 root@120.24.49.174 'tar -xzf /tmp/chenqiyue-site-deploy.tar.gz -C /www/wwwroot/chenqiyue.ccwu.cc/public/ && rm -f /tmp/chenqiyue-site-deploy.tar.gz && find /www/wwwroot/chenqiyue.ccwu.cc/public -maxdepth 3 -type f \( -name "*.html" -o -name "*.css" -o -name "*.js" -o -name "*.json" -o -name "*.xml" -o -name "*.svg" \) -exec gzip -9 -k -f {} + && nginx -t && systemctl reload nginx && echo ECS_DEPLOY_OK'
Remove-Item -Force $TmpTar -ErrorAction SilentlyContinue

Write-Host "[3/4] Verifying live https://chenqiyue.cn/ ..." -ForegroundColor Cyan
curl.exe -sI https://chenqiyue.cn/ | Select-String -Pattern "HTTP/|cache-control:|content-security-policy:|permissions-policy:|x-swift-cachetime|eagleid"

if ($Push) {
  Write-Host "[4/4] Pushing to GitHub..." -ForegroundColor Cyan
  git add -A
  git commit -m $CommitMsg
  git push origin HEAD
} else {
  Write-Host "[4/4] Done! (Pass -Push to also commit & push to GitHub)" -ForegroundColor Green
}
