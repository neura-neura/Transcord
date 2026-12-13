/*
 * Vesktop, a desktop app aiming to give you a snappier Discord Experience
 * Copyright (c) 2026 Transcord contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { createHash, randomUUID } from "crypto";
import { readFileSync } from "fs";
import { copyFile, mkdir, rename, rm, writeFile } from "fs/promises";
import { join } from "path";

import { BrowserWindow, dialog } from "electron";
import type { PluginRepositoryResult, PluginRepositorySelection } from "shared/pluginRepository";
import { transcordText } from "shared/transcordText";

import { DATA_DIR } from "./constants";
import { State } from "./settings";

const t = (text: string, values?: Record<string, string | number>) =>
    transcordText(State.store.discordLocale, text, values);

const directory = join(DATA_DIR, "plugin-repository");
const selectionFile = join(directory, "selection.json");
const manifestFile = "transcord-plugins.json";
const nativeFiles = ["vencordDesktopMain.js", "vencordDesktopPreload.js"] as const;
const rendererFiles = ["vencordDesktopRenderer.js", "vencordDesktopRenderer.css"] as const;
const commitPattern = /^[a-f0-9]{40}$/;
const repositoryPattern = /^https:\/\/github\.com\/([a-z\d][a-z\d-]{0,38})\/([a-z\d_.-]{1,100})\/?$/i;
const maxFileBytes = 4 * 1024 * 1024;
const sha256 = (data: Buffer) => createHash("sha256").update(data).digest("hex");

interface Manifest {
    format: 1;
    native: Record<(typeof nativeFiles)[number], string>;
    files: Record<(typeof rendererFiles)[number], string>;
}

interface Selection extends PluginRepositorySelection {
    manifest: Manifest;
    runtime: string;
}

export function readPluginRepository(bundled: string): (Selection & { path: string }) | undefined {
    try {
        const selection: Selection = JSON.parse(readFileSync(selectionFile, "utf8"));
        if (!commitPattern.test(selection.commit) || !repositoryPattern.test(selection.url)) return;
        if (!/^[a-f0-9]{40}-[a-f0-9-]{36}$/.test(selection.runtime) || !selection.runtime.startsWith(selection.commit))
            return;

        const path = join(directory, selection.runtime);
        validateManifest(selection.manifest, bundled);
        for (const name of [...nativeFiles, ...rendererFiles]) {
            const hashes = name in selection.manifest.native ? selection.manifest.native : selection.manifest.files;
            if (sha256(readFileSync(join(path, name))) !== (hashes as Record<string, string>)[name]) return;
        }

        return { ...selection, path };
    } catch {
        return;
    }
}

function validateManifest(manifest: Manifest, bundled: string) {
    if (manifest?.format !== 1 || !manifest.native || !manifest.files) {
        throw new Error(t("The repository needs a format 1 transcord-plugins.json manifest."));
    }
    for (const name of nativeFiles) {
        if (manifest.native[name] !== sha256(readFileSync(join(bundled, name)))) {
            throw new Error(t("This plugin build requires a different version of Vencord."));
        }
    }
    if (
        rendererFiles.some(
            name => typeof manifest.files[name] !== "string" || !/^[a-f0-9]{64}$/.test(manifest.files[name])
        )
    ) {
        throw new Error(t("The manifest must include SHA-256 checksums for the compiled JavaScript and CSS."));
    }
}

async function readGitHub(url: string, accept: string) {
    const response = await fetch(url, {
        headers: { Accept: accept, "User-Agent": "Transcord" },
        redirect: "error",
        signal: AbortSignal.timeout(20_000)
    });
    if (response.status === 404) throw new Error(t("GitHub could not find the file in a public repository."));
    if (!response.ok || !response.body)
        throw new Error(t("GitHub returned status {status}.", { status: response.status }));

    const chunks: Buffer[] = [];
    let size = 0;
    for await (const chunk of response.body as AsyncIterable<Uint8Array>) {
        size += chunk.byteLength;
        if (size > maxFileBytes) throw new Error(t("The file exceeds the 4 MB limit."));
        chunks.push(Buffer.from(chunk));
    }
    return Buffer.concat(chunks, size);
}

let importing = false;

export async function importPluginRepository(
    win: BrowserWindow,
    bundled: string,
    input: unknown
): Promise<PluginRepositoryResult> {
    const match = typeof input === "string" && input.length < 200 && repositoryPattern.exec(input.trim());
    const repo = match && match[2].replace(/\.git$/i, "");
    if (!match || !repo || repo === "." || repo === "..") {
        return {
            status: "error",
            message: t("Enter the repository URL, for example https://github.com/user/plugins.")
        };
    }
    if (importing) return { status: "error", message: t("An import is already in progress.") };

    importing = true;
    try {
        const owner = match[1];
        const url = `https://github.com/${owner}/${repo}`;
        const refs = await readGitHub(
            `${url}.git/info/refs?service=git-upload-pack`,
            "application/x-git-upload-pack-advertisement"
        );
        // GitHub advertises HEAD in the first ref of the Git v0 response.
        const [, commit] =
            /^001e# service=git-upload-pack\n0000[\da-f]{4}([a-f0-9]{40}) HEAD\0/.exec(refs.toString()) ?? [];
        if (!commit) throw new Error(t("GitHub did not return a valid commit."));

        const raw = (file: string) =>
            readGitHub(`https://raw.githubusercontent.com/${owner}/${repo}/${commit}/${file}`, "*/*");
        let manifest: Manifest;
        try {
            manifest = JSON.parse((await raw(manifestFile)).toString());
        } catch (error) {
            throw new Error(
                t("Could not read {file} from the repository.", { file: manifestFile }) +
                    (error instanceof Error && !(error instanceof SyntaxError) ? " " + error.message : "")
            );
        }
        validateManifest(manifest, bundled);

        const { response } = await dialog.showMessageBox(win, {
            type: "warning",
            title: t("Import plugins from GitHub"),
            message: t("Load plugins from this repository?"),
            detail: [
                url,
                t("Commit {commit}", { commit: commit.slice(0, 12) }),
                "",
                t(
                    "This repository will run code inside Transcord after restarting. Import only repositories you trust."
                )
            ].join("\n"),
            buttons: [t("Cancel"), t("Import")],
            defaultId: 0,
            cancelId: 0,
            noLink: true
        });
        if (response === 0) return { status: "cancelled" };

        const files = await Promise.all(
            rendererFiles.map(async name => {
                const bytes = await raw(`bundle/${name}`);
                if (sha256(bytes) !== manifest.files[name])
                    throw new Error(t("The checksum does not match for {file}.", { file: name }));
                return { name, bytes };
            })
        );
        const runtime = `${commit}-${randomUUID()}`;
        const target = join(directory, runtime);
        await mkdir(target, { recursive: true });
        await Promise.all([
            ...files.map(({ name, bytes }) => writeFile(join(target, name), bytes)),
            ...nativeFiles.map(name => copyFile(join(bundled, name), join(target, name))),
            writeFile(join(target, "package.json"), "{}")
        ]);

        const selection: Selection = { url, commit, manifest, runtime };
        await writeFile(selectionFile + ".tmp", JSON.stringify(selection));
        await rename(selectionFile + ".tmp", selectionFile);
        return { status: "ok", repository: { url, commit } };
    } catch (error) {
        return {
            status: "error",
            message:
                error instanceof Error && error.name === "Error" ? error.message : t("Could not import the repository.")
        };
    } finally {
        importing = false;
    }
}

export function clearPluginRepository() {
    return rm(selectionFile, { force: true });
}
