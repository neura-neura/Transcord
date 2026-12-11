/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Transcord contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { Button } from "@components/Button";
import { Card } from "@components/Card";
import { Heading } from "@components/Heading";
import { Paragraph } from "@components/Paragraph";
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
                if (mounted) setMessage("No se pudo leer el repositorio configurado.");
            });
        return () => {
            mounted = false;
        };
    }, []);

    async function importRepository() {
        setBusy(true);
        setMessage("Consultando GitHub…");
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
            setMessage("Repositorio importado. Reiniciando Transcord…");
            await app.relaunch();
        } catch {
            setMessage("No se pudo importar el repositorio.");
        } finally {
            setBusy(false);
        }
    }

    async function restoreBundled() {
        setBusy(true);
        setMessage("Restaurando los plugins integrados…");
        try {
            await pluginRepository.clear();
            await app.relaunch();
        } catch {
            setMessage("No se pudieron restaurar los plugins integrados.");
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
                <Heading tag="h4">Repositorio de plugins</Heading>
                <Paragraph>Pega la URL de un repositorio público con plugins compilados para Transcord.</Paragraph>
                <TextInput
                    aria-label="URL del repositorio de GitHub"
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
                        {current?.url === url.trim() ? "Buscar cambios" : "Importar desde GitHub"}
                    </Button>
                    {current && (
                        <Button variant="secondary" type="button" onClick={restoreBundled} disabled={busy}>
                            Restaurar plugins integrados
                        </Button>
                    )}
                </div>
                <div role="status">{message && <Paragraph>{message}</Paragraph>}</div>
            </form>
        </Card>
    );
}
