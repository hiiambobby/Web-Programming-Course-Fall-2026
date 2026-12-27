import { API_BASE } from "./config.js";

async function request(path, method = "GET", body = null) {

    const headers = {
        "Accept": "application/json"
    };

    const token = sessionStorage.getItem("token");

    const isProtected = path !== "/login" && path !== "/users";

    if (isProtected && token) {
        headers.Authorization = `Bearer ${token}`;
    }

    const options = {
        method,
        headers
    };

    if (body !== null) {
        headers["Content-Type"] = "application/json";
        options.body = JSON.stringify(body);
    }

    let response;

    try {
        response = await fetch(API_BASE + path, options);
    } catch (error) {
        throw new Error("ارتباط با سرور برقرار نشد.");
    }

    const data = await response.json().catch(() => null);

    if (!response.ok) {

        if (response.status === 401 && isProtected) {
            logout();
            throw new Error("نشست شما منقضی شده است.");
        }

        if (response.status === 401) {
            throw new Error("نام کاربری یا رمز عبور اشتباه است.");
        }

        if (response.status === 409 && path === "/users") {
            throw new Error("نام کاربری قبلاً ثبت شده است.");
        }

        if (data?.code === "url_limit_reached") {
            throw new Error("حداکثر ۲۰ آدرس مجاز است.");
        }

        if (response.status === 404) {
            throw new Error("آدرس موردنظر پیدا نشد.");
        }

        if (response.status === 400 || response.status === 422) {
            throw new Error("اطلاعات واردشده معتبر نیست.");
        }

        throw new Error(data?.message || "خطای سرور");
    }

    if (data === null) {
        throw new Error("پاسخ سرور قابل خواندن نیست.");
    }

    return data;
}


// Register

export function register(username, password) {

    return request("/users", "POST", {
        username,
        password
    });

}


// Login

export async function login(username, password) {

    const data = await request("/login", "POST", {
        username,
        password
    });

    if (!data.access_token || data.token_type !== "Bearer") {
        throw new Error("توکن معتبر دریافت نشد.");
    }

    sessionStorage.setItem("token", data.access_token);

    return data;
}


// Logout

export function logout() {

    sessionStorage.removeItem("token");

    window.dispatchEvent(new Event("logout"));

}


// Check Authentication

export function isLoggedIn() {

    return Boolean(sessionStorage.getItem("token"));

}


// Get All URLs

export function getURLs() {

    return request("/urls");

}


// Add New URL

export function addURL(url, interval, threshold) {

    return request("/urls", "POST", {
        url: url,
        interval_seconds: interval,
        failure_threshold: threshold
    });

}


// Update URL Settings

export function updateURL(id, interval, threshold) {

    return request(`/urls/${id}`, "PATCH", {
        interval_seconds: interval,
        failure_threshold: threshold
    });

}

// Daily Statistics

export function getStatistics(id, date) {

    const query = new URLSearchParams({ date });

    return request(`/urls/${id}/statistics?${query}`);

}


// Get Alerts

export function getAlerts(id) {

    return request(`/urls/${id}/alerts`);

}