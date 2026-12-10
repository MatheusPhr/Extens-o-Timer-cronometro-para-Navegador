
let criandoDocumento = null;

async function tocarAlarme() {
    if (criandoDocumento) {
        await criandoDocumento;
        return;
    }

    const jaExiste = await chrome.offscreen.hasDocument();

    if (jaExiste) {
        chrome.runtime.sendMessage({
            action: "playAlarm"
        }).catch(() => {});
        return;
    }

    criandoDocumento = chrome.offscreen.createDocument({
        url: "alarm.html",
        reasons: ["AUDIO_PLAYBACK"],
        justification: "Reproduzir o alarme do temporizador."
    });

    try {
        await criandoDocumento;
    } finally {
        criandoDocumento = null;
    }
}

// PARAR ALARME
chrome.runtime.onMessage.addListener((message) => {
    if (message.action === "stopAlarm") {
        (async () => {
            const existe = await chrome.offscreen.hasDocument();

            if (existe) {
                await chrome.offscreen.closeDocument();
            }
        })().catch(error => {
            console.error("Erro ao parar alarme:", error);
        });
    }
});

// FINALIZAR TEMPORIZADOR
chrome.alarms.onAlarm.addListener(async (alarm) => {
    if (alarm.name === "timerFinished") {

        await chrome.storage.local.set({
            timerRunning: false,
            timerEndTime: null,
            remainingTime: 0,
            timerFinished: true
        });

        chrome.action.setBadgeBackgroundColor({
            color: "#7c3aed"
        });

        chrome.action.setBadgeText({
            text: "FIM"
        });

        chrome.notifications.create("timerNotification", {
            type: "basic",
            iconUrl: "icon.png",
            title: "Temporizador finalizado!",
            message: "O tempo acabou!",
            priority: 2
        });

        await tocarAlarme();
    }
});
