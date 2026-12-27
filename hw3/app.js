import {
    register,
    login,
    logout,
    isLoggedIn,
    getURLs,
    addURL,
    updateURL
} from "./api.js";

import {
    validateUser,
    validateURL,
    validateSettings
} from "./validation.js";

import {
    renderURLs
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