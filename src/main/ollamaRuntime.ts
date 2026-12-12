/*
 * Vesktop, a desktop app aiming to give you a snappier Discord Experience
 * Copyright (c) 2026 Vendicated and Vesktop contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { execFile } from "child_process";
import { createHash } from "crypto";
import { constants, createWriteStream } from "fs";
import { access, mkdtemp, rename, rm } from "fs/promises";
import { join } from "path";
import { Transform } from "stream";
import { pipeline } from "stream/promises";
import { promisify } from "util";

import { ensureModelFolder } from "./modelStorage";

const run = promisify(execFile);
const release = "0.40.14";
const archiveUrl = `https://github.com/ollama/ollama/releases/download/v${release}/ollama-darwin.tgz`;
const archiveHash = "f3bf9a528e908da0da5a2b3a4ad3252a369d62186501dc4880261e8d9023bff5";
const archiveSize = 186_686_970;

export interface OllamaRuntimePaths {
    executable: string;
    installedRuntime?: string;
    externalExecutables?: string[];
}

const executableExists = (path: string) =>
    access(path, constants.X_OK).then(
        () => true,
        () => false
    );

export async function findOllamaRuntime(paths: OllamaRuntimePaths) {
    if (paths.installedRuntime) {
        const executable = join(paths.installedRuntime, release, "ollama");
        if (await executableExists(executable)) return executable;
    }
    if (await executableExists(paths.executable)) return paths.executable;
    for (const executable of paths.externalExecutables ?? []) {
        if (!(await executableExists(executable))) continue;
        const version = await run(executable, ["--version"], {
            env: { ...process.env, OLLAMA_HOST: "127.0.0.1:1" },
            timeout: 1500
        }).catch(() => undefined);
        const match = /\bversion is (\d+)\.(\d+)\.(\d+)\b/.exec(
            (version?.stdout ?? "") + "\n" + (version?.stderr ?? "")
        );
        if (!match) continue;
        const [major, minor, patch] = match.slice(1).map(Number);
        if (major > 0 || minor > 40 || (minor === 40 && patch >= 14)) return executable;
    }
}

export async function installOllamaRuntime(
    paths: OllamaRuntimePaths,
    signal: AbortSignal,
    progress: (text: string) => void
) {
    const existing = await findOllamaRuntime(paths);
    signal.throwIfAborted();
    if (existing) return existing;
    const { installedRuntime } = paths;
    if (!installedRuntime) throw new Error("No se encontró el motor de Ollama incluido.");

    await ensureModelFolder("Ollama", installedRuntime, 900_000_000);
    const stage = await mkdtemp(join(installedRuntime, ".install-"));
    const archive = join(stage, "ollama.tgz");
    try {
        progress("Descargando Ollama…");
        const response = await fetch(archiveUrl, { signal });
        if (!response.ok || !response.body) throw new Error("No se pudo descargar Ollama.");
        const hash = createHash("sha256");
        let bytes = 0;
        await pipeline(
            response.body,
            new Transform({
                transform(chunk: Buffer, _encoding, callback) {
                    bytes += chunk.length;
                    if (bytes > archiveSize)
                        return callback(new Error("La descarga de Ollama tiene un tamaño inesperado."));
                    hash.update(chunk);
                    progress("Descargando Ollama · " + Math.floor((100 * bytes) / archiveSize) + " %");
                    callback(null, chunk);
                }
            }),
            createWriteStream(archive, { flags: "wx" }),
            { signal }
        );
        if (bytes !== archiveSize || hash.digest("hex") !== archiveHash) {
            throw new Error("No se pudo verificar la descarga de Ollama.");
        }
        progress("Instalando Ollama…");
        await run("/usr/bin/tar", ["-xf", archive, "-C", stage], { signal });
        const binary = join(stage, "ollama");
        if (!(await executableExists(binary))) throw new Error("El motor de Ollama está incompleto.");
        await rm(archive);
        signal.throwIfAborted();
        const destination = join(installedRuntime, release);
        await rename(stage, destination);
        return join(destination, "ollama");
    } finally {
        await rm(stage, { force: true, recursive: true });
    }
}
