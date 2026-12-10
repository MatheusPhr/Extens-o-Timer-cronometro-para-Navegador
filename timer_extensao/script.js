
// ELEMENTOS DO HTML

const timerTab = document.getElementById("timerTab");
const stopwatchTab = document.getElementById("stopwatchTab");

const timerSection = document.getElementById("timerSection");
const stopwatchSection = document.getElementById("stopwatchSection");

const timerDisplay = document.getElementById("timerDisplay");
const stopwatchDisplay = document.getElementById("stopwatchDisplay");

const minutesInput = document.getElementById("minutes");
const secondsInput = document.getElementById("seconds");


// VARIÁVEIS

let remainingTime = 1500;
let timerEndTime = null;
let timerRunning = false;
let timerInterval = null;

let stopwatchTime = 0;
let stopwatchStartTime = null;
let stopwatchRunning = false;
let stopwatchInterval = null;


// ALTERNAR ABAS

timerTab.addEventListener("click", () => {
    timerTab.classList.add("active");
    stopwatchTab.classList.remove("active");

    timerSection.classList.add("active");
    stopwatchSection.classList.remove("active");
});

stopwatchTab.addEventListener("click", () => {
    stopwatchTab.classList.add("active");
    timerTab.classList.remove("active");

    stopwatchSection.classList.add("active");
    timerSection.classList.remove("active");
});


// ATUALIZAR TEMPORIZADOR

function updateTimerDisplay() {
    const minutes = Math.floor(remainingTime / 60);
    const seconds = remainingTime % 60;

    timerDisplay.textContent =
        String(minutes).padStart(2, "0") + ":" +
        String(seconds).padStart(2, "0");
}

function refreshTimer() {
    if (!timerRunning) return;

    remainingTime = Math.max(
        0,
        Math.ceil((timerEndTime - Date.now()) / 1000)
    );

    updateTimerDisplay();

    if (remainingTime <= 0) {
        timerRunning = false;
        clearInterval(timerInterval);

        chrome.storage.local.set({
            timerRunning: false,
            timerEndTime: null,
            remainingTime: 0
        });
    }
}


// INICIAR TEMPORIZADOR

async function startTimer() {
    if (timerRunning) return;

    if (remainingTime <= 0) return;

    timerRunning = true;
    timerEndTime = Date.now() + remainingTime * 1000;

    await chrome.storage.local.set({
        timerRunning: true,
        timerEndTime: timerEndTime,
        remainingTime: remainingTime,
        timerFinished: false
    });

    await chrome.alarms.clear("timerFinished");

    chrome.alarms.create("timerFinished", {
        when: timerEndTime
    });

    clearInterval(timerInterval);
    timerInterval = setInterval(refreshTimer, 250);

    refreshTimer();
}


// PAUSAR TEMPORIZADOR

async function pauseTimer() {
    if (!timerRunning) return;

    refreshTimer();

    timerRunning = false;
    clearInterval(timerInterval);

    await chrome.alarms.clear("timerFinished");

    await chrome.storage.local.set({
        timerRunning: false,
        timerEndTime: null,
        remainingTime: remainingTime
    });
}


// RESETAR TEMPORIZADOR

async function resetTimer() {
    timerRunning = false;
    clearInterval(timerInterval);

    await chrome.alarms.clear("timerFinished");

    const minutes = Math.max(
        0,
        Number(minutesInput.value) || 0
    );

    const seconds = Math.min(
        59,
        Math.max(0, Number(secondsInput.value) || 0)
    );

    remainingTime = minutes * 60 + seconds;
    timerEndTime = null;

    updateTimerDisplay();

    await chrome.storage.local.set({
        timerRunning: false,
        timerEndTime: null,
        remainingTime: remainingTime,
        timerFinished: false
    });

    chrome.action.setBadgeText({ text: "" });
}


// BOTÕES DO TEMPORIZADOR

document.getElementById("startTimer")
    .addEventListener("click", startTimer);

document.getElementById("pauseTimer")
    .addEventListener("click", pauseTimer);

document.getElementById("resetTimer")
    .addEventListener("click", resetTimer);


// TEMPOS PREDEFINIDOS

document.querySelectorAll(".preset").forEach(button => {
    button.addEventListener("click", async () => {
        timerRunning = false;
        clearInterval(timerInterval);

        await chrome.alarms.clear("timerFinished");

        const minutes = Number(button.dataset.minutes);

        minutesInput.value = minutes;
        secondsInput.value = 0;

        remainingTime = minutes * 60;
        timerEndTime = null;

        updateTimerDisplay();

        await chrome.storage.local.set({
            timerRunning: false,
            timerEndTime: null,
            remainingTime: remainingTime,
            timerFinished: false
        });

        chrome.action.setBadgeText({ text: "" });
    });
});


// ATUALIZAR CRONÔMETRO

function updateStopwatchDisplay() {
    let totalTime = stopwatchTime;

    if (stopwatchRunning) {
        totalTime += Date.now() - stopwatchStartTime;
    }

    const totalSeconds = Math.floor(totalTime / 1000);

    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    stopwatchDisplay.textContent =
        String(hours).padStart(2, "0") + ":" +
        String(minutes).padStart(2, "0") + ":" +
        String(seconds).padStart(2, "0");
}


// INICIAR CRONÔMETRO

async function startStopwatch() {
    if (stopwatchRunning) return;

    stopwatchRunning = true;
    stopwatchStartTime = Date.now();

    await chrome.storage.local.set({
        stopwatchRunning: true,
        stopwatchStartTime: stopwatchStartTime,
        stopwatchTime: stopwatchTime
    });

    clearInterval(stopwatchInterval);

    stopwatchInterval = setInterval(
        updateStopwatchDisplay, 250
    );
}


// PAUSAR CRONÔMETRO

async function pauseStopwatch() {
    if (!stopwatchRunning) return;

    stopwatchTime += Date.now() - stopwatchStartTime;

    stopwatchRunning = false;
    clearInterval(stopwatchInterval);

    await chrome.storage.local.set({
        stopwatchRunning: false,
        stopwatchStartTime: null,
        stopwatchTime: stopwatchTime
    });

    updateStopwatchDisplay();
}


// RESETAR CRONÔMETRO

async function resetStopwatch() {
    stopwatchRunning = false;
    clearInterval(stopwatchInterval);

    stopwatchTime = 0;
    stopwatchStartTime = null;

    await chrome.storage.local.set({
        stopwatchRunning: false,
        stopwatchStartTime: null,
        stopwatchTime: 0
    });

    updateStopwatchDisplay();
}


// BOTÕES DO CRONÔMETRO

document.getElementById("startStopwatch")
    .addEventListener("click", startStopwatch);

document.getElementById("pauseStopwatch")
    .addEventListener("click", pauseStopwatch);

document.getElementById("resetStopwatch")
    .addEventListener("click", resetStopwatch);


// PARAR ALARME

document.getElementById("stopAlarm")
    .addEventListener("click", () => {
        chrome.runtime.sendMessage({
            action: "stopAlarm"
        });

        chrome.action.setBadgeText({
            text: ""
        });
    });


// CARREGAR DADOS SALVOS

async function loadData() {
    const data = await chrome.storage.local.get([
        "timerRunning",
        "timerEndTime",
        "remainingTime",
        "stopwatchRunning",
        "stopwatchStartTime",
        "stopwatchTime"
    ]);

    remainingTime = data.remainingTime ?? 1500;
    timerRunning = data.timerRunning ?? false;
    timerEndTime = data.timerEndTime ?? null;

    stopwatchRunning = data.stopwatchRunning ?? false;
    stopwatchStartTime = data.stopwatchStartTime ?? null;
    stopwatchTime = data.stopwatchTime ?? 0;

    if (timerRunning && timerEndTime) {
        refreshTimer();

        if (timerRunning) {
            timerInterval = setInterval(refreshTimer, 250);
        }
    }

    if (stopwatchRunning && stopwatchStartTime) {
        stopwatchInterval = setInterval(
            updateStopwatchDisplay, 250
        );
    }

    updateTimerDisplay();
    updateStopwatchDisplay();

    chrome.action.setBadgeText({ text: "" });
}


// INICIALIZAR

loadData();
