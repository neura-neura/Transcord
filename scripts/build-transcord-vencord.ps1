$ErrorActionPreference = "Stop"
$root = Split-Path $PSScriptRoot
$revision = "d2ca11f59747f1c4fb7c10a3fee62c2ef40186f2"
$workspace = Join-Path $root "dist"
$source = Join-Path $workspace "Vencord-$revision"
$archive = Join-Path $workspace "Vencord-$revision.tar.gz"
$runtime = Join-Path $root "vendor/vencord/runtime"
$patch = Join-Path $root "vendor/vencord/translate.patch"

New-Item -ItemType Directory -Force $workspace, $runtime | Out-Null
if (!(Test-Path -LiteralPath (Join-Path $source "package.json"))) {
    curl.exe --fail --location --retry 2 "https://codeload.github.com/Vendicated/Vencord/tar.gz/$revision" --output $archive
    if ($LASTEXITCODE -ne 0) { throw "Could not download Vencord source." }
    tar.exe -xf $archive -C $workspace
    if ($LASTEXITCODE -ne 0) { throw "Could not extract Vencord source." }
}
Push-Location $source
try {
    if (!(Test-Path -LiteralPath ".git")) {
        git init --quiet
        if ($LASTEXITCODE -ne 0) { throw "Could not initialize the Vencord build directory." }
    }
    git config remote.origin.url https://github.com/Vendicated/Vencord.git
    if ($LASTEXITCODE -ne 0) { throw "Could not configure the Vencord build directory." }
    git apply --reverse --check $patch 2>$null
    if ($LASTEXITCODE -ne 0) {
        git apply $patch
        if ($LASTEXITCODE -ne 0) { throw "Could not patch Vencord Translate." }
    }
    npx.cmd --yes pnpm@12.15.0 install --frozen-lockfile
    if ($LASTEXITCODE -ne 0) { throw "Could not install Vencord dependencies." }
    $previousHash = $env:VENCORD_HASH
    try {
        $env:VENCORD_HASH = $revision.Substring(0, 7)
        node scripts/build/build.mjs --standalone --disable-updater
        if ($LASTEXITCODE -ne 0) { throw "Could not build Vencord." }
    } finally {
        $env:VENCORD_HASH = $previousHash
    }
    Copy-Item -Path "dist/vencordDesktop*" -Destination $runtime -Force
    Copy-Item -LiteralPath LICENSE -Destination $runtime -Force
    '{}' | Set-Content (Join-Path $runtime "package.json") -Encoding ascii
} finally {
    Pop-Location
}
