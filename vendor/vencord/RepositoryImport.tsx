/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Transcord contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { Button } from "@components/Button";
import { Card } from "@components/Card";
import { Heading } from "@components/Heading";
import { Paragraph } from "@components/Paragraph";
import { useTcText } from "@utils/TranscordLocalization";
import { TextInput, useEffect, useState } from "@webpack/common";

interface Selection {
    url: string;
    commit: string;
}

export function RepositoryImport() {
    const api = window.VesktopNative?.pluginRepository;
    return api ? <RepositoryForm /> : null;
}

function RepositoryForm() {
    const t = useTcText();
    const { app, pluginRepository } = window.VesktopNative;
    const [url, setUrl] = useState("");
    const [current, setCurrent] = useState<Selection | null>(null);
    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState("");

    useEffect(() => {
        let mounted = true;
        pluginRepository
            .get()
            .then((selection: Selection | null) => {
                if (!mounted || !selection) return;
                setCurrent(selection);
                setUrl(value => value || selection.url);
            })
            .catch(() => {
                if (mounted) setMessage(t("Could not read the configured repository."));
            });
        return () => {
            mounted = false;
        };
    }, []);

    async function importRepository() {
        setBusy(true);
        setMessage(t("Checking GitHub…"));
        try {
            const result = await pluginRepository.import(url);
            if (result.status === "cancelled") {
                setMessage("");
                return;
            }
            if (result.status === "error") {
                setMessage(result.message);
                return;
            }
            setCurrent(result.repository);
            setMessage(t("Repository imported. Restarting Transcord…"));
            await app.relaunch();
        } catch {
            setMessage(t("Could not import the repository."));
        } finally {
            setBusy(false);
        }
    }

    async function restoreBundled() {
        setBusy(true);
        setMessage(t("Restoring bundled plugins…"));
        try {
            await pluginRepository.clear();
            await app.relaunch();
        } catch {
            setMessage(t("Could not restore bundled plugins."));
        } finally {
            setBusy(false);
        }
    }

    return (
        <Card variant="normal" defaultPadding={false} style={{ marginTop: 12, padding: 12 }}>
            <form
                onSubmit={event => {
                    event.preventDefault();
                    if (!busy && url.trim()) void importRepository();
                }}
                style={{ display: "grid", gap: 8 }}
            >
                <Heading tag="h4">{t("Plugin repository")}</Heading>
                <Paragraph>{t("Paste the URL of a public GitHub repository with plugins built for Transcord.")}</Paragraph>
                <TextInput
                    aria-label={t("GitHub repository URL")}
                    placeholder="https://github.com/usuario/plugins"
                    value={url}
                    onChange={setUrl}
                    disabled={busy}
                />
                {current && (
                    <Paragraph style={{ overflowWrap: "anywhere" }}>
                        {current.url} · {current.commit.slice(0, 12)}
                    </Paragraph>
                )}
                <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                    <Button type="submit" disabled={busy || !url.trim()}>
                        {current?.url === url.trim() ? t("Check for updates") : t("Import from GitHub")}
                    </Button>
                    {current && (
                        <Button variant="secondary" type="button" onClick={restoreBundled} disabled={busy}>
                            {t("Restore bundled plugins")}
                        </Button>
                    )}
                </div>
                <div role="status">{message && <Paragraph>{message}</Paragraph>}</div>
            </form>
        </Card>
    );
}
