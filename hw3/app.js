import {
    register,
    login,
    logout,
    isLoggedIn,
    getURLs,
    addURL,
    updateURL,
    getStatistics,
    getAlerts
} from "./api.js";

import {
    validateUser,
    validateURL,
    validateSettings
} from "./validation.js";

import {
    renderURLs,
    renderStatistics,
    renderAlerts
} from "./views.js";
// Authentication elements

const authSection = document.getElementById("auth");

const dashboard = document.getElementById("dashboard");

const accountForm = document.getElementById("account");

const authTitle = document.getElementById("authTitle");

const authNote = document.getElementById("authNote");

const submitAuth = document.getElementById("submitAuth");

const switchButton = document.getElementById("switch");

const logoutButton = document.getElementById("logout");
// Dashboard elements

const refreshButton = document.getElementById("refresh");

const addButton = document.getElementById("add");

const notice = document.getElementById("notice");

const editor = document.getElementById("editor");

const settingsForm = document.getElementById("settings");

const editTitle = document.getElementById("editTitle");

const editNote = document.getElementById("editNote");

const cancelButton = document.getElementById("cancel");

let urls = [];

let editingId = null;

let sessionVersion = 0;

// Statistics and alerts elements

const target = document.getElementById("target");
const dateInput = document.getElementById("date");
const queryForm = document.getElementById("query");
const statsBox = document.getElementById("stats");
const alertsBox = document.getElementById("alerts");
const reloadAlerts = document.getElementById("reloadAlerts");

let statsVersion = 0;
let alertsVersion = 0;

dateInput.value = new Date().toISOString().slice(0, 10);
// Display messages

function showMessage(element, message, isError = false) {

    element.textContent = message;

    element.className = isError ? "error" : "note";

}

// Authentication mode

let isRegisterMode = false;

function setAuthMode(registerMode) {

    isRegisterMode = registerMode;

    authTitle.textContent = registerMode
        ? "ساخت حساب کاربری"
        : "ورود به حساب";

    authTitle.nextElementSibling.textContent = registerMode
        ? "نام کاربری و گذرواژه خود را انتخاب کنید."
        : "برای دسترسی به داشبورد پایش وارد شوید.";

    submitAuth.textContent = registerMode
        ? "ثبت‌نام"
        : "ورود";

    switchButton.textContent = registerMode
        ? "حساب دارید؟ وارد شوید"
        : "حساب ندارید؟ ثبت‌نام کنید";

    accountForm.elements.password.autocomplete = registerMode
        ? "new-password"
        : "current-password";

    accountForm.elements.password.value = "";

    showMessage(authNote, "");

}

switchButton.addEventListener("click", function () {

    setAuthMode(!isRegisterMode);

});


// Show dashboard

function showDashboard() {

    authSection.hidden = true;

    dashboard.hidden = false;

    logoutButton.hidden = false;

    loadURLs();


}


// Show login page

function showLogin() {

    sessionVersion++;

    urls = [];

    editingId = null;

    editor.close();

    settingsForm.reset();

    document.getElementById("list").replaceChildren();

    document.getElementById("target").replaceChildren();

    document.getElementById("details").hidden = true;

    document.getElementById("count").textContent = "";

    document.getElementById("stats").replaceChildren();

    document.getElementById("alerts").replaceChildren();

    showMessage(notice, "");

    authSection.hidden = false;

    dashboard.hidden = true;

    logoutButton.hidden = true;

    accountForm.reset();

    setAuthMode(false);

}

// Handle login and registration

accountForm.addEventListener("submit", async function (event) {

    event.preventDefault();

    const username = accountForm.elements.username.value;
    const password = accountForm.elements.password.value;

    try {

        validateUser(username, password);

        submitAuth.disabled = true;
        switchButton.disabled = true;

        showMessage(authNote, "در حال ارسال درخواست...");

        if (isRegisterMode) {

            const user = await register(username, password);

            setAuthMode(false);

            accountForm.elements.username.value = user.username;

            showMessage(
                authNote,
                `حساب ${user.username} با شناسه ${user.id} ساخته شد. وارد شوید.`
            );

        } else {

            await login(username, password);

            accountForm.reset();

            showDashboard();

        }

    } catch (error) {

        showMessage(authNote, error.message, true);

    } finally {

        submitAuth.disabled = false;
        switchButton.disabled = false;

    }

});

// Logout button

logoutButton.addEventListener("click", function () {

    logout();

});


// Handle logout event

window.addEventListener("logout", function () {

    showLogin();

    showMessage(
        authNote,
        "نشست شما پایان یافت. دوباره وارد شوید."
    );

});
// Load URLs

async function loadURLs() {

    const version = sessionVersion;

    try {

        refreshButton.disabled = true;
        addButton.disabled = true;

        document.getElementById("list").inert = true;

        showMessage(notice, "در حال دریافت آدرس‌ها...");

        const result = await getURLs();

        if (version !== sessionVersion) return;

        urls = result;

        renderURLs(urls, openEditor);
        loadReports();

        if (urls.length >= 20) {

            showMessage(
                notice,
                "حداکثر ۲۰ آدرس مجاز است."
            );

        } else {

            showMessage(notice, "");

        }

    } catch (error) {

        if (version === sessionVersion) {
            showMessage(notice, error.message, true);
        }

    } finally {

        if (version === sessionVersion) {

            refreshButton.disabled = false;
            addButton.disabled = urls.length >= 20;

            document.getElementById("list").inert = false;

        }

    }

}


// Refresh button

refreshButton.addEventListener("click", loadURLs);

// Load daily statistics

async function loadStatistics() {

    const id = target.value;
    const date = dateInput.value;

    const version = ++statsVersion;
    const session = sessionVersion;

    if (!id || !date) {
        showMessage(statsBox, "آدرس و تاریخ را انتخاب کنید.", true);
        return;
    }

    try {

        showMessage(statsBox, "در حال دریافت آمار...");

        const data = await getStatistics(id, date);

        if (version !== statsVersion ||
            session !== sessionVersion) return;

        renderStatistics(data);

    } catch (error) {

        if (version === statsVersion &&
            session === sessionVersion) {

            showMessage(statsBox, error.message, true);

        }

    }

}


// Load alerts

async function loadAlerts() {

    const id = target.value;

    const version = ++alertsVersion;
    const session = sessionVersion;

    if (!id) return;

    try {

        showMessage(alertsBox, "در حال دریافت هشدارها...");

        const alerts = await getAlerts(id);

        if (version !== alertsVersion ||
            session !== sessionVersion) return;

        renderAlerts(alerts);

    } catch (error) {

        if (version === alertsVersion &&
            session === sessionVersion) {

            showMessage(alertsBox, error.message, true);

        }

    }

}

// Load both reports

function loadReports() {

    if (!target.value) return;

    loadStatistics();
    loadAlerts();

}


// Change selected URL

target.addEventListener("change", loadReports);


// Change date

dateInput.addEventListener("input", function () {

    statsVersion++;

    showMessage(statsBox, "برای این تاریخ، دریافت آمار را بزنید.");

});


// Submit statistics form

queryForm.addEventListener("submit", function (event) {

    event.preventDefault();

    loadStatistics();

});


// Refresh alerts

reloadAlerts.addEventListener("click", loadAlerts);

// Initialize application - حفظ وضعیت ورود بعد از رفرش

if (isLoggedIn()) {

    showDashboard();

} else {

    showLogin();

}

// Open URL editor

function openEditor(item = null) {

    settingsForm.reset();

    showMessage(editNote, "");

    editingId = item ? item.id : null;

    const fields = settingsForm.elements;

    if (item) {

        editTitle.textContent = "ویرایش تنظیمات";

        fields.address.value = item.url;

        fields.address.readOnly = true;

        fields.interval.value = item.interval_seconds;

        fields.threshold.value = item.failure_threshold;

    } else {

        editTitle.textContent = "افزودن آدرس";

        fields.address.readOnly = false;

    }

    editor.showModal();

}


// Add button

addButton.addEventListener("click", () => {

    openEditor();

});


// Cancel button

cancelButton.addEventListener("click", () => {

    editor.close();

});


// Save URL settings

settingsForm.addEventListener("submit", async function (event) {

    event.preventDefault();

    const fields = settingsForm.elements;

    const url = fields.address.value.trim();

    const interval = fields.interval.valueAsNumber;

    const threshold = fields.threshold.valueAsNumber;

    const saveButton = settingsForm.querySelector(
        'button[type="submit"]'
    );

    const version = sessionVersion;

    try {

        validateSettings(interval, threshold);

        if (editingId === null) {
            validateURL(url);
        }

        saveButton.disabled = true;
        cancelButton.disabled = true;

        showMessage(editNote, "در حال ذخیره...");

        let savedURL;

        if (editingId === null) {

            savedURL = await addURL(
                url,
                interval,
                threshold
            );

        } else {

            savedURL = await updateURL(
                editingId,
                interval,
                threshold
            );

        }

        if (version !== sessionVersion) return;

        const index = urls.findIndex(
            item => item.id === savedURL.id
        );

        if (index === -1) {

            urls.push(savedURL);

        } else {

            urls[index] = savedURL;

        }

        renderURLs(urls, openEditor);
        loadReports();

        editor.close();

        showMessage(
            notice,
            `اطلاعات آدرس ${savedURL.url} با موفقیت دریافت شد.`
        );

    } catch (error) {

        if (version === sessionVersion) {
            showMessage(editNote, error.message, true);
        }

    } finally {

        saveButton.disabled = false;
        cancelButton.disabled = false;

    }

});


// Prevent closing while saving

editor.addEventListener("cancel", function (event) {

    if (cancelButton.disabled) {
        event.preventDefault();
    }

});


