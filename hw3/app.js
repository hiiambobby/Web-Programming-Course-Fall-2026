import { register, login, logout, isLoggedIn, getURLs, addURL, updateURL, getStatistics, getAlerts } from "./api.js";
import { validateUser, validateURL, validateSettings } from "./validation.js";
import { renderURLs, renderStatistics, renderAlerts } from "./views.js";

const byId = id => document.getElementById(id);
const accountForm = byId("account");
const passwordInput = byId("password");
const submitAuth = byId("submitAuth");
const switchButton = byId("switch");
const logoutButton = byId("logout");
const authNote = byId("authNote");
const refreshButton = byId("refresh");
const addButton = byId("add");
const notice = byId("notice");
const editor = byId("editor");
const settingsForm = byId("settings");
const editNote = byId("editNote");
const cancelButton = byId("cancel");
const saveButton = settingsForm.querySelector('button[type="submit"]');
const target = byId("target");
const dateInput = byId("date");
const statsBox = byId("stats");
const alertsBox = byId("alerts");

let isRegisterMode = false;
let urls = [];
let editingId = null;
let sessionVersion = 0;
let statsVersion = 0;
let alertsVersion = 0;

function showMessage(element, message, type = "note") {
    element.textContent = message;
    element.className = type;
}

// Account
function showPassword(visible) {
    passwordInput.type = visible ? "text" : "password";
    byId("togglePassword").setAttribute("aria-pressed", String(visible));
}

byId("togglePassword").addEventListener("click", () => {
    showPassword(passwordInput.type === "password");
});

function setAuthMode(registerMode) {
    isRegisterMode = registerMode;
    byId("authTitle").textContent = registerMode ? "به پینگی خوش آمدی!" : "خوش برگشتی!";
    byId("authSubtitle").textContent = registerMode
        ? "یک نام کاربری و گذرواژهٔ حداقل ۸ حرفی انتخاب کن."
        : "برای دیدن وضعیت سایت‌هایت وارد شو.";
    submitAuth.textContent = registerMode ? "ثبت‌نام" : "ورود";
    switchButton.textContent = registerMode ? "حساب داری؟ وارد شو" : "حساب نداری؟ ثبت‌نام کن";
    passwordInput.autocomplete = registerMode ? "new-password" : "current-password";
    passwordInput.value = "";
    showPassword(false);
    showMessage(authNote, "");
}

function showLogin() {
    sessionVersion++;
    urls = [];
    editingId = null;
    editor.close();
    settingsForm.reset();
    for (const id of ["list", "target", "count", "stats", "alerts", "notice"]) {
        byId(id).replaceChildren();
    }
    byId("summary").hidden = true;
    byId("details").hidden = true;
    byId("dashboard").hidden = true;
    logoutButton.hidden = true;
    byId("auth").hidden = false;
    accountForm.reset();
    setAuthMode(false);
}

function showDashboard() {
    byId("auth").hidden = true;
    byId("dashboard").hidden = false;
    logoutButton.hidden = false;
    dateInput.value = new Date().toISOString().slice(0, 10);
    loadURLs();
}

switchButton.addEventListener("click", () => setAuthMode(!isRegisterMode));
accountForm.addEventListener("submit", async event => {
    event.preventDefault();
    const username = accountForm.elements.username.value;
    const password = passwordInput.value;
    try {
        validateUser(username, password);
        submitAuth.disabled = switchButton.disabled = true;
        showMessage(authNote, "در حال ارسال درخواست…");
        if (isRegisterMode) {
            const user = await register(username, password);
            setAuthMode(false);
            accountForm.elements.username.value = user.username;
            showMessage(authNote, "حساب " + user.username + " با شناسهٔ " + user.id + " ساخته شد. وارد شو.");
            passwordInput.focus();
        } else {
            await login(username, password);
            accountForm.reset();
            showDashboard();
        }
    } catch (error) {
        showMessage(authNote, error.message, "error");
    } finally {
        submitAuth.disabled = switchButton.disabled = false;
    }
});

logoutButton.addEventListener("click", () => logout());
window.addEventListener("logout", event => {
    showLogin();
    showMessage(authNote, event.detail || "از حسابت خارج شدی.");
});

// List and edit monitored sites
async function loadURLs() {
    const session = sessionVersion;
    refreshButton.disabled = addButton.disabled = true;
    byId("list").inert = true;
    showMessage(notice, "در حال دریافت سایت‌ها…");
    try {
        const result = await getURLs();
        if (session !== sessionVersion) return;
        urls = result;
        renderURLs(urls, openEditor);
        loadReports();
        showMessage(notice, urls.length >= 20 ? "سقف ۲۰ سایت پر شده است." : "");
    } catch (error) {
        if (session === sessionVersion) showMessage(notice, error.message, "error");
    } finally {
        if (session === sessionVersion) {
            refreshButton.disabled = false;
            addButton.disabled = urls.length >= 20;
            byId("list").inert = false;
        }
    }
}

function openEditor(item = null) {
    settingsForm.reset();
    showMessage(editNote, "");
    editingId = item?.id ?? null;
    const fields = settingsForm.elements;
    byId("editTitle").textContent = item ? "تنظیمات پایش سایت شمارهٔ " + item.id : "افزودن سایت";
    fields.address.readOnly = Boolean(item);
    if (item) {
        fields.address.value = item.url;
        fields.interval.value = item.interval_seconds;
        fields.threshold.value = item.failure_threshold;
    }
    editor.showModal();
}

refreshButton.addEventListener("click", loadURLs);
addButton.addEventListener("click", () => openEditor());
cancelButton.addEventListener("click", () => editor.close());
editor.addEventListener("cancel", event => {
    if (saveButton.disabled) event.preventDefault();
});

settingsForm.addEventListener("submit", async event => {
    event.preventDefault();
    const fields = settingsForm.elements;
    const url = fields.address.value.trim();
    const interval = fields.interval.valueAsNumber;
    const threshold = fields.threshold.valueAsNumber;
    const session = sessionVersion;
    const creating = editingId === null;

    try {
        validateSettings(interval, threshold);
        if (creating) validateURL(url);
        saveButton.disabled = cancelButton.disabled = true;
        showMessage(editNote, "در حال ذخیره…");
        const saved = creating
            ? await addURL(url, interval, threshold)
            : await updateURL(editingId, interval, threshold);
        if (session !== sessionVersion) return;

        // A fixed mock response may refer to another site or reuse an existing id.
        const index = urls.findIndex(item => item.id === saved.id);
        const summary = "پاسخ سرور برای سایت شمارهٔ " + saved.id + " (" + saved.url +
            ")، بازه " + saved.interval_seconds + " ثانیه و آستانه " + saved.failure_threshold;
        if ((creating && index !== -1) || (!creating && (saved.id !== editingId || saved.url !== url))) {
            showMessage(editNote, summary + ". پاسخ با درخواست هم‌خوانی ندارد. فهرست تغییر نکرد.", "warning");
            return;
        }

        if (creating) urls.push(saved);
        else urls[index] = saved;
        editor.close();
        renderURLs(urls, openEditor, saved.id);
        loadReports();
        const differs = saved.url !== url || saved.interval_seconds !== interval || saved.failure_threshold !== threshold;
        const quota = urls.length >= 20 ? " سقف ۲۰ سایت پر شده است." : "";
        showMessage(notice, (differs ? summary + ". سرور مقادیر متفاوتی برگرداند." : "تنظیمات سایت ذخیره شد.") + quota,
            differs ? "warning" : "note");
    } catch (error) {
        if (session === sessionVersion) showMessage(editNote, error.message, "error");
    } finally {
        saveButton.disabled = cancelButton.disabled = false;
    }
});

// Each panel only displays the latest request for the current session.
async function loadStatistics() {
    const id = Number(target.value);
    const date = dateInput.value;
    const version = ++statsVersion;
    const session = sessionVersion;
    if (!id || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        showMessage(statsBox, "یک تاریخ میلادی معتبر انتخاب کن.", "error");
        return;
    }
    showMessage(statsBox, "در حال دریافت آمار…");
    try {
        const data = await getStatistics(id, date);
        if (version !== statsVersion || session !== sessionVersion) return;
        if (data.url_id !== id) {
            showMessage(statsBox, "سرور آمار سایت شمارهٔ " + data.url_id + " را برگرداند. آمار این سایت در دسترس نیست.", "warning");
            return;
        }
        renderStatistics(data);
        if (data.date !== date) {
            const warning = document.createElement("p");
            showMessage(warning, "تاریخ پاسخ با انتخابت متفاوت است. آمار زیر مربوط به تاریخ اعلام‌شدهٔ سرور است.", "warning");
            statsBox.prepend(warning);
        }
    } catch (error) {
        if (version === statsVersion && session === sessionVersion) showMessage(statsBox, error.message, "error");
    }
}

async function loadAlerts() {
    const id = Number(target.value);
    const version = ++alertsVersion;
    const session = sessionVersion;
    showMessage(alertsBox, "در حال دریافت هشدارها…");
    try {
        const alerts = await getAlerts(id);
        if (version !== alertsVersion || session !== sessionVersion) return;
        if (alerts.some(alert => alert.url_id !== id)) {
            showMessage(alertsBox, "هشدارهای دریافتی مربوط به سایت دیگری هستند.", "warning");
            return;
        }
        renderAlerts(alerts);
    } catch (error) {
        if (version === alertsVersion && session === sessionVersion) showMessage(alertsBox, error.message, "error");
    }
}

function loadReports() {
    if (!target.value) {
        statsVersion++;
        alertsVersion++;
        return;
    }
    loadStatistics();
    loadAlerts();
}

target.addEventListener("change", loadReports);
dateInput.addEventListener("input", () => {
    statsVersion++;
    showMessage(statsBox, "برای این تاریخ، «دریافت آمار» را بزن.");
});
byId("query").addEventListener("submit", event => {
    event.preventDefault();
    loadStatistics();
});
byId("reloadAlerts").addEventListener("click", loadAlerts);

if (isLoggedIn()) showDashboard();
else showLogin();
