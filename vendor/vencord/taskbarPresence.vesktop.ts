/*
 * Transcord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import { tcText } from "@utils/TranscordLocalization";
import type { MessageJSON } from "@vencord/discord-types";
import { MessageFlags } from "@vencord/discord-types/enums";
import {
    ChannelStore,
    GuildMemberStore,
    MediaEngineStore,
    RelationshipStore,
    SelectedChannelStore,
    SnowflakeUtils,
    UserGuildSettingsStore,
    UserStore,
    VoiceStateStore
} from "@webpack/common";

import { neuraAuthor } from "./_assets/neuraAuthor";

type VoiceIndicator = "idle" | "speaking" | "muted";
type TaskbarNative = {
    setVoice(state: VoiceIndicator | null): Promise<void>;
    flashTrayMessage?(enabled: boolean): Promise<void>;
};

function nativeTaskbar() {
    return (window as Window & { VesktopNative?: { taskbarPresence?: TaskbarNative } }).VesktopNative?.taskbarPresence;
}

let cleanup: (() => void) | undefined;
let voiceChannel: string | undefined;
let speaking = false;
let lastIndicator: VoiceIndicator | null | undefined;
const recentMessages = new Set<string>();
function shouldNotify(message: MessageJSON, userId: string) {
    if (message.flags & MessageFlags.SUPPRESS_NOTIFICATIONS) return false;

    const channel = ChannelStore?.getChannel(message.channel_id);
    if (!channel) return false;

    const guildId = channel.guild_id || null;
    const notifications = UserGuildSettingsStore;
    if (notifications?.isGuildOrCategoryOrChannelMuted?.(guildId, channel.id)) return false;
    if (notifications?.allowNoMessages?.(channel)) return false;
    if (channel.isPrivate() || notifications?.allowAllMessages?.(channel)) return true;
    if (message.mentions?.some(user => user.id === userId)) return true;
    if (!guildId) return false;

    if (message.mention_everyone && !notifications?.isSuppressEveryoneEnabled?.(guildId)) return true;
    const roles = GuildMemberStore?.getMember(guildId, userId)?.roles;
    return (
        !notifications?.isSuppressRolesEnabled?.(guildId) &&
        !!roles &&
        !!message.mention_roles?.some(role => roles.includes(role))
    );
}

function updateVoice() {
    const channel = SelectedChannelStore?.getVoiceChannelId() ?? undefined;
    if (channel !== voiceChannel) {
        voiceChannel = channel;
        speaking = false;
    }

    const userId = UserStore?.getCurrentUser()?.id;
    const voice = channel && userId ? VoiceStateStore?.getVoiceStateForChannel(channel, userId) : undefined;
    const muted =
        MediaEngineStore?.isSelfMute() ||
        MediaEngineStore?.isSelfDeaf() ||
        voice?.mute ||
        voice?.deaf ||
        voice?.suppress;
    if (muted || !channel) speaking = false;

    const indicator = settings.store.showVoice && channel ? (muted ? "muted" : speaking ? "speaking" : "idle") : null;
    if (lastIndicator === indicator) return;

    lastIndicator = indicator;
    void nativeTaskbar()?.setVoice(indicator);
}

const settings = definePluginSettings({
    showVoice: {
        type: OptionType.BOOLEAN,
        get description() { return tcText("Show my voice status on the taskbar, Dock, or menu bar"); },
        default: true,
        onChange: () => {
            if (cleanup) updateVoice();
        }
    },
    flashOnMessage: {
        type: OptionType.BOOLEAN,
        get description() { return tcText("Flash the tray or menu bar icon for new message notifications"); },
        default: true,
        onChange: enabled => {
            if (cleanup && !enabled) void nativeTaskbar()?.flashTrayMessage?.(false);
        }
    }
});

export default definePlugin({
    name: "TaskbarPresence",
    get description() { return tcText("Show your voice status and flash the tray or menu bar icon for new message notifications."); },
    authors: [neuraAuthor],
    settings,

    start() {
        const native = nativeTaskbar();
        if (!native) return;

        const stores = [SelectedChannelStore, MediaEngineStore, VoiceStateStore].filter(store => store != null);
        for (const store of stores) store.addChangeListener(updateVoice);

        cleanup = () => {
            for (const store of stores) store.removeChangeListener(updateVoice);
            void native.setVoice(null);
            void native.flashTrayMessage?.(false);
            voiceChannel = undefined;
            speaking = false;
            lastIndicator = undefined;
            recentMessages.clear();
        };
        updateVoice();
    },

    stop() {
        cleanup?.();
        cleanup = undefined;
    },

    flux: {
        SPEAKING({ userId, speakingFlags }: { userId: string; speakingFlags: number }) {
            if (!cleanup || userId !== UserStore?.getCurrentUser()?.id) return;

            // The low bit represents microphone activity. Other bits can also be set for screen-share audio.
            speaking = (speakingFlags & 1) !== 0;
            updateVoice();
        },
        MESSAGE_CREATE({ message, optimistic }: { message?: MessageJSON; optimistic?: boolean }) {
            if (!cleanup || !settings.store.flashOnMessage || optimistic || !message) return;

            const authorId = message.author?.id;
            const currentUserId = UserStore?.getCurrentUser()?.id;
            if (
                !authorId ||
                !currentUserId ||
                authorId === currentUserId ||
                !message.id ||
                recentMessages.has(message.id) ||
                RelationshipStore?.isBlocked(authorId) ||
                RelationshipStore?.isIgnored(authorId)
            )
                return;

            const age = Date.now() - (SnowflakeUtils?.extractTimestamp(message.id) ?? 0);
            if (!Number.isFinite(age) || age < -60_000 || age > 30_000) return;

            if (!shouldNotify(message, currentUserId)) return;

            if (recentMessages.size >= 256) recentMessages.delete(recentMessages.values().next().value!);
            recentMessages.add(message.id);
            void nativeTaskbar()?.flashTrayMessage?.(true);
        }
    }
});
