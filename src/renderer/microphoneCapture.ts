/* SPDX-License-Identifier: GPL-3.0-or-later */

export async function createMicrophoneCapture(
    context: AudioContext,
    stream: MediaStream,
    onFrame: (samples: Float32Array) => void
) {
    const source = context.createMediaStreamSource(stream);
    let processor: AudioWorkletNode | ScriptProcessorNode | undefined;
    if (context.audioWorklet) {
        try {
            await context.audioWorklet.addModule("vesktop://static/transcord-capture.js");
            const worklet = new AudioWorkletNode(context, "transcord-capture", {
                channelCount: 1,
                channelCountMode: "explicit",
                outputChannelCount: [1]
            });
            worklet.port.onmessage = event => onFrame(event.data);
            processor = worklet;
        } catch (error) {
            if (context.state === "closed") throw error;
            console.warn("[Transcord] AudioWorklet unavailable. Using compatibility capture.", error);
        }
    }
    if (!processor) {
        const fallback = context.createScriptProcessor(2048, 1, 1);
        fallback.onaudioprocess = event => onFrame(event.inputBuffer.getChannelData(0));
        processor = fallback;
    }
    source.connect(processor).connect(context.destination);
    return () => {
        source.disconnect();
        processor.disconnect();
        if ("port" in processor) processor.port.close();
        else processor.onaudioprocess = null;
    };
}

export async function openDiscordMicrophone(deviceId?: string, deviceName?: string) {
    const media = navigator.mediaDevices;
    const audio = { channelCount: 1, echoCancellation: true, noiseSuppression: true };
    if (!deviceId || deviceId === "default") return media.getUserMedia({ audio });

    const capture = (id: string) => media.getUserMedia({ audio: { ...audio, deviceId: { exact: id } } });
    try {
        return await capture(deviceId);
    } catch (error) {
        if (!(error instanceof DOMException) || !["NotFoundError", "OverconstrainedError"].includes(error.name))
            throw error;
    }

    // Discord can store a native device ID, while Chromium uses an origin-scoped ID.
    let devices = await media.enumerateDevices();
    if (!devices.some(device => device.kind === "audioinput" && device.label)) {
        const permissionStream = await media.getUserMedia({ audio });
        try {
            devices = await media.enumerateDevices();
        } finally {
            permissionStream.getTracks().forEach(track => track.stop());
        }
    }
    const matches = devices.filter(device =>
        device.kind === "audioinput" && device.deviceId !== "default" && device.deviceId !== "communications" &&
        device.label && device.label.trim().toLowerCase() === deviceName?.trim().toLowerCase()
    );
    if (matches.length !== 1) throw new DOMException("Discord input device unavailable", "OverconstrainedError");
    return capture(matches[0].deviceId);
}
