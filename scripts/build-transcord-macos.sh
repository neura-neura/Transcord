#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/.."
if [[ "$(uname -s)" != Darwin || "$(uname -m)" != arm64 ]]; then
    echo "Build Transcord for macOS on an Apple Silicon Mac." >&2
    exit 1
fi

root="$PWD"
revision=d2ca11f59747f1c4fb7c10a3fee62c2ef40186f2
mkdir -p "$root/dist/transcord"
stage="$(mktemp -d "$root/dist/.macos-build.XXXXXX")"
hex_archive="$stage/hex-3.3.0-macos-arm64.zip"
vencord_archive="$stage/Vencord-$revision.tar.gz"
resources_staged=false

cleanup() {
    if [[ "$resources_staged" == true ]]; then
        rm -rf vendor/macos vendor/vencord/runtime
        if [[ -d "$stage/old-macos" ]]; then mv "$stage/old-macos" vendor/macos; fi
        if [[ -d "$stage/old-vencord" ]]; then mv "$stage/old-vencord" vendor/vencord/runtime; fi
    fi
    rm -rf "$stage"
}
trap cleanup EXIT

download() {
    local url="$1" file="$2" hash="${3:-}"
    curl --fail --location --retry 2 --silent --show-error "$url" --output "$file"
    if [[ -n "$hash" ]]; then
        printf '%s  %s\n' "$hash" "$file" | shasum -a 256 -c -
    fi
}

download https://github.com/anomalyco/hex/releases/download/v3.3.0/hex-3.3.0-macos-arm64.zip \
    "$hex_archive" 1c28d6a1e790323ef199b481bc9231e6ad8e70a1785be84913e0a7bf0a6ebb39
download "https://codeload.github.com/Vendicated/Vencord/tar.gz/$revision" "$vencord_archive"

mkdir -p "$stage/engines/hex" "$stage/runtime"
ditto -x -k "$hex_archive" "$stage/hex"
codesign --verify --deep --strict "$stage/hex/Hex.app"
ditto "$stage/hex/Hex.app" "$stage/engines/hex/Hex.app"
cp vendor/hex/settings-schema.macos.json "$stage/engines/hex/settings-schema.json"

tar -xf "$vencord_archive" -C "$stage"
(
    cd "$stage/Vencord-$revision"
    git init --quiet
    git config remote.origin.url https://github.com/Vendicated/Vencord.git
    for patch in audio-worklet plugin-repository github-author; do
        git apply "$root/vendor/vencord/$patch.patch"
    done
    cp "$root/vendor/vencord/RepositoryImport.tsx" src/components/settings/tabs/plugins/
    cp "$root/vendor/vencord/TranscordLocalization.ts" src/utils/
    npx --yes pnpm@12.15.0 install --frozen-lockfile
    VENCORD_HASH="${revision:0:7}" node scripts/build/build.mjs --standalone --disable-updater
    cp dist/vencordDesktop* LICENSE "$stage/runtime/"
    printf '{}\n' > "$stage/runtime/package.json"
)

if [[ -d vendor/macos ]]; then mv vendor/macos "$stage/old-macos"; fi
if [[ -d vendor/vencord/runtime ]]; then mv vendor/vencord/runtime "$stage/old-vencord"; fi
resources_staged=true
mv "$stage/engines" vendor/macos
mv "$stage/runtime" vendor/vencord/runtime

npx --yes pnpm@12.16.1 install --frozen-lockfile
node node_modules/tsx/dist/cli.mjs scripts/build/build.mts
CSC_IDENTITY_AUTO_DISCOVERY=false node node_modules/electron-builder/out/cli/cli.js \
    --mac dmg --arm64 --publish never -c.mac.identity=- -c.mac.notarize=false "-c.directories.output=$stage/output"

installer="Transcord-macOS-arm64.dmg"
mv -f "$stage/output/$installer" "$root/dist/transcord/$installer"
find "$root/dist/transcord" -maxdepth 1 -type f \
    \( -name 'Transcord-[0-9]*-macOS-arm64.dmg' -o -name 'Transcord-*-macOS-arm64.dmg.blockmap' \) -delete
