export function validateUser(username, password) {
    if (!/^[a-zA-Z0-9_]{3,32}$/.test(username)) {
        throw new Error("نام کاربری باید ۳ تا ۳۲ نویسه و شامل حروف انگلیسی، اعداد یا زیرخط باشد.");
    }
    const length = Array.from(password).length;
    if (length < 8 || length > 64) {
        throw new Error("گذرواژه باید بین ۸ تا ۶۴ نویسه باشد.");
    }
}

export function validateURL(url) {
    if (!/^https?:\/\/[^/?#\\\s]/.test(url) || /[\s\\]/.test(url) ||
        !URL.canParse(url) || Array.from(url).length > 2048) {
        throw new Error("آدرس معتبر با http:// یا https:// و حداکثر ۲۰۴۸ نویسه وارد کن.");
    }
}

export function validateSettings(interval, threshold) {
    if (!Number.isInteger(interval) || interval < 30 || interval > 300) {
        throw new Error("بازهٔ پایش باید عدد صحیح بین ۳۰ و ۳۰۰ باشد.");
    }
    if (!Number.isInteger(threshold) || threshold < 0 || threshold > 100) {
        throw new Error("آستانهٔ خطا باید عدد صحیح بین ۰ و ۱۰۰ باشد.");
    }
}
