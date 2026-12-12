/*
 * Vesktop, a desktop app aiming to give you a snappier Discord Experience
 * Copyright (c) 2026 Vendicated and Vesktop contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

// The optional native addon is installed on Linux only.
export type VenmicNode = Record<string, string>;

export interface VenmicLink {
    include: VenmicNode[];
    exclude: VenmicNode[];
    only_speakers?: boolean;
    only_default_speakers?: boolean;
    ignore_devices?: boolean;
    mute?: boolean;
    workaround?: VenmicNode[];
}

export interface VenmicPatchBay {
    list(properties: string[]): VenmicNode[];
    link(data: VenmicLink): boolean;
    unlink(): void;
    unmute(): void;
}

export interface VenmicAddon {
    PatchBay: {
        new (): VenmicPatchBay;
        hasPipeWire(): boolean;
    };
}
