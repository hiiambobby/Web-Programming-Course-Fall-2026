// Validate username and password

export function validateUser(username, password) {

    const usernamePattern = /^[a-zA-Z0-9_]{3,32}$/;

    if (!usernamePattern.test(username)) {
        throw new Error(
            "نام کاربری باید بین ۳ تا ۳۲ کاراکتر و شامل حروف انگلیسی، اعداد یا زیرخط باشد."
        );
    }

    const passwordLength = Array.from(password).length;

    if (passwordLength < 8 || passwordLength > 64) {
        throw new Error(
            "رمز عبور باید بین ۸ تا ۶۴ کاراکتر باشد."
        );
    }

}

// Validate URL

export function validateURL(url) {

    if (
        !/^https?:\/\/[^/?#\\\s]/.test(url) ||
        /[\s\\]/.test(url) ||
        !URL.canParse(url) ||
        Array.from(url).length > 2048
    ) {
        throw new Error(
            "آدرس معتبر با http:// یا https:// وارد کنید."
        );
    }

}


// Validate monitoring settings

export function validateSettings(interval, threshold) {

    if (
        !Number.isInteger(interval) ||
        interval < 30 ||
        interval > 300
    ) {
        throw new Error(
            "بازه پایش باید عدد صحیح بین ۳۰ تا ۳۰۰ باشد."
        );
    }

    if (
        !Number.isInteger(threshold) ||
        threshold < 0 ||
        threshold > 100
    ) {
        throw new Error(
            "آستانه خطا باید عدد صحیح بین ۰ تا ۱۰۰ باشد."
        );
    }

}