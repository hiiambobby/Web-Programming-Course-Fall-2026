import {
    register,
    login,
    logout,
    isLoggedIn
} from "./api.js";

import {
    validateUser
} from "./validation.js";

// Authentication elements

const authSection = document.getElementById("auth");

const dashboard = document.getElementById("dashboard");

const accountForm = document.getElementById("account");

const authTitle = document.getElementById("authTitle");

const authNote = document.getElementById("authNote");

const submitAuth = document.getElementById("submitAuth");

const switchButton = document.getElementById("switch");

const logoutButton = document.getElementById("logout");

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

}


// Show login page

function showLogin() {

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


// Initialize application - حفظ وضعیت ورود بعد از رفرش

if (isLoggedIn()) {

    showDashboard();

} else {

    showLogin();

}