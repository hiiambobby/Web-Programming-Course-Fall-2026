import { API_BASE } from "./config.js";

let session = 0;

function describeError(status, path, data) {
    if (status === 401) return "نام کاربری یا گذرواژه درست نیست.";
    if (status === 409 && path === "/users") return "نام کاربری قبلاً ثبت شده است.";
    if (data?.code === "url_limit_reached") return "سقف ۲۰ سایت پر شده است.";
    if (status === 404) return "سایت پیدا نشد. فهرست را به‌روز کن.";
    if (status === 400 || status === 422) return "اطلاعات واردشده معتبر نیست.";
    if (status === 415) return "سرور فقط داده‌های JSON را می‌پذیرد.";
    if (status >= 500) return "خطای سرور. کمی بعد دوباره تلاش کن.";
    return data?.message || "درخواست انجام نشد.";
}

async function request(path, method = "GET", body = null) {
    const headers = { Accept: "application/json" };
    const token = sessionStorage.getItem("token");
    const isProtected = path !== "/login" && path !== "/users";
    const requestSession = session;
    if (isProtected && token) headers.Authorization = "Bearer " + token;

    const options = { method, headers, signal: AbortSignal.timeout(15000) };
    if (body !== null) {
        headers["Content-Type"] = "application/json";
        options.body = JSON.stringify(body);
    }

    let response;
    try {
        response = await fetch(API_BASE + path, options);
    } catch (error) {
        throw new Error(error.name === "TimeoutError"
            ? "زمان انتظار تمام شد. دوباره تلاش کن."
            : "ارتباط با سرور برقرار نشد. اتصال را بررسی کن.");
    }

    // An expired request from a previous login must not end the current session.
    if (response.status === 401 && isProtected) {
        const message = "نشستت به پایان رسید. دوباره وارد شو.";
        if (requestSession === session) logout(message);
        throw new Error(message);
    }

    const data = await response.json().catch(() => null);
    if (!response.ok) throw new Error(describeError(response.status, path, data));
    if (data === null) throw new Error("پاسخ سرور قابل خواندن نیست.");
    return data;
}

export function register(username, password) {
    return request("/users", "POST", { username, password });
}

export async function login(username, password) {
    const data = await request("/login", "POST", { username, password });
    if (!data.access_token || data.token_type !== "Bearer") {
        throw new Error("توکن معتبر دریافت نشد.");
    }
    session++;
    sessionStorage.setItem("token", data.access_token);
    return data;
}

export function logout(message = "") {
    session++;
    sessionStorage.removeItem("token");
    window.dispatchEvent(new CustomEvent("logout", { detail: message }));
}

export function isLoggedIn() {
    return Boolean(sessionStorage.getItem("token"));
}

export function getURLs() {
    return request("/urls");
}

export function addURL(url, interval, threshold) {
    return request("/urls", "POST", {
        url,
        interval_seconds: interval,
        failure_threshold: threshold
    });
}

export function updateURL(id, interval, threshold) {
    return request(`/urls/${id}`, "PATCH", {
        interval_seconds: interval,
        failure_threshold: threshold
    });
}

export function getStatistics(id, date) {
    const query = new URLSearchParams({ date });
    return request(`/urls/${id}/statistics?${query}`);
}

export function getAlerts(id) {
    return request(`/urls/${id}/alerts`);
}
