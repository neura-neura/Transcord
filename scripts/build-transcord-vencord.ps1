param([string]$PluginRepository)

$ErrorActionPreference = "Stop"
$root = Split-Path $PSScriptRoot
$revision = "d2ca11f59747f1c4fb7c10a3fee62c2ef40186f2"
$workspace = Join-Path $root "dist"
$archive = Join-Path $workspace "Vencord-$revision.tar.gz"
$runtime = Join-Path $root "vendor/vencord/runtime"
$extract = Join-Path $workspace "vencord-bundled"
$temporaryWorkspace = $null
if ($PluginRepository) {
    $PluginRepository = (Resolve-Path -LiteralPath $PluginRepository).Path
    $runtime = Join-Path $PluginRepository "bundle"
    $temporaryWorkspace = Join-Path $workspace ("vencord-repository-" + [guid]::NewGuid())
    $extract = $temporaryWorkspace
}
$source = Join-Path $extract "Vencord-$revision"
$patches = @(
    (Join-Path $root "vendor/vencord/audio-worklet.patch")
    (Join-Path $root "vendor/vencord/plugin-repository.patch")
    (Join-Path $root "vendor/vencord/github-author.patch")
)
if ($PluginRepository) {
    foreach ($name in @("translate.patch", "translate-localization.patch")) {
        $translatePatch = Join-Path $PluginRepository "patches/$name"
        if (Test-Path -LiteralPath $translatePatch) { $patches += $translatePatch }
    }
}

New-Item -ItemType Directory -Force $workspace, $runtime | Out-Null
if (!(Test-Path -LiteralPath (Join-Path $source "package.json"))) {
    if (!(Test-Path -LiteralPath $archive)) {
        curl.exe --fail --location --retry 2 "https://codeload.github.com/Vendicated/Vencord/tar.gz/$revision" --output "$archive.download"
        if ($LASTEXITCODE -ne 0) { throw "Could not download Vencord source." }
        Move-Item -LiteralPath "$archive.download" -Destination $archive
    }
    New-Item -ItemType Directory -Force $extract | Out-Null
    tar.exe -xf $archive -C $extract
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
    foreach ($patch in $patches) {
        $alreadyApplied = & {
            $ErrorActionPreference = "Continue"
            git apply --reverse --check $patch 2>$null
            $LASTEXITCODE -eq 0
        }
        if (!$alreadyApplied) {
            git apply $patch
            if ($LASTEXITCODE -ne 0) { throw "Could not apply Vencord patch $patch." }
        }
    }
    if ($PluginRepository -and (Test-Path -LiteralPath (Join-Path $PluginRepository "plugins"))) {
        $userPlugins = Join-Path $source "src/userplugins"
        New-Item -ItemType Directory -Force $userPlugins | Out-Null
        Get-ChildItem -LiteralPath (Join-Path $PluginRepository "plugins") |
            Copy-Item -Destination $userPlugins -Recurse -Force
    }
    Copy-Item -LiteralPath (Join-Path $root "vendor/vencord/RepositoryImport.tsx") -Destination "src/components/settings/tabs/plugins" -Force
    Copy-Item -LiteralPath (Join-Path $root "vendor/vencord/TranscordLocalization.ts") -Destination "src/utils" -Force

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
    if ($PluginRepository) {
        $manifest = [ordered]@{ format = 1; native = [ordered]@{}; files = [ordered]@{} }
        foreach ($name in @("vencordDesktopMain.js", "vencordDesktopPreload.js")) {
            $manifest.native[$name] = (Get-FileHash -LiteralPath "dist/$name").Hash.ToLowerInvariant()
        }
        foreach ($name in @("vencordDesktopRenderer.js", "vencordDesktopRenderer.css")) {
            Copy-Item -LiteralPath "dist/$name" -Destination $runtime -Force
            $manifest.files[$name] = (Get-FileHash -LiteralPath (Join-Path $runtime $name)).Hash.ToLowerInvariant()
        }
        $manifest | ConvertTo-Json -Depth 3 | Set-Content (Join-Path $PluginRepository "transcord-plugins.json") -Encoding ascii
        Copy-Item -LiteralPath LICENSE -Destination $PluginRepository -Force
    } else {
        Copy-Item -Path "dist/vencordDesktop*" -Destination $runtime -Force
        Copy-Item -LiteralPath LICENSE -Destination $runtime -Force
        '{}' | Set-Content (Join-Path $runtime "package.json") -Encoding ascii
    }
} finally {
    Pop-Location
    if ($temporaryWorkspace) {
        $resolvedWorkspace = (Resolve-Path -LiteralPath $workspace).Path
        $resolvedTemporary = (Resolve-Path -LiteralPath $temporaryWorkspace).Path
        if ((Split-Path $resolvedTemporary -Parent) -eq $resolvedWorkspace -and
            (Split-Path $resolvedTemporary -Leaf) -like "vencord-repository-*") {
            Remove-Item -LiteralPath $resolvedTemporary -Recurse -Force
        }
    }
}
