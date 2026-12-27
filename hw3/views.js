function createElement(tag, text, className = "") {
    const element = document.createElement(tag);
    element.textContent = text;
    element.className = className;
    return element;
}

const numbers = new Intl.NumberFormat("fa-IR", { maximumFractionDigits: 2 });
const percent = new Intl.NumberFormat("fa-IR", { style: "percent", maximumFractionDigits: 2 });
const statusLabels = { up: "در دسترس", down: "قطع", pending: "در انتظار" };

// Use the same calendar and time zone as the daily query.
function formatDate(value) {
    if (!value) return "هنوز بررسی نشده";
    return new Date(value).toISOString().slice(0, 19).replace("T", " ") + " UTC";
}

function createInfo(title, value) {
    const group = document.createElement("div");
    group.append(createElement("dt", title), createElement("dd", value));
    return group;
}

function createURLCard(item, onEdit) {
    const card = createElement("article", "", "panel monitor");
    const header = createElement("div", "", "row");
    const status = createElement("span", statusLabels[item.status], "badge " + item.status);
    const address = createElement("bdi", "#" + item.id + "  " + item.url, "url");
    address.dir = "ltr";

    const edit = createElement("button", "");
    edit.innerHTML = '<svg aria-hidden="true"><use href="#pencil"/></svg>ویرایش تنظیمات';
    edit.setAttribute("aria-label", "ویرایش تنظیمات سایت شمارهٔ " + item.id);
    edit.addEventListener("click", () => onEdit(item));
    header.append(status, address, edit);

    const info = document.createElement("dl");
    info.append(
        createInfo("بازهٔ پایش", numbers.format(item.interval_seconds) + " ثانیه"),
        createInfo("آستانهٔ خطا", numbers.format(item.failure_threshold)),
        createInfo("خطاهای متوالی", numbers.format(item.consecutive_failures)),
        createInfo("کد HTTP", item.last_status_code ?? "—"),
        createInfo("آخرین بررسی", formatDate(item.last_checked_at))
    );
    card.append(header, info);
    return card;
}

function renderSummary(urls) {
    document.getElementById("summary").hidden = false;
    document.getElementById("totalCount").textContent = numbers.format(urls.length);
    for (const status of Object.keys(statusLabels)) {
        const count = urls.filter(item => item.status === status).length;
        document.getElementById(status + "Count").textContent = numbers.format(count);
    }
    document.getElementById("count").textContent = numbers.format(urls.length) + " از ۲۰ جایگاه پایش استفاده شده";
}

export function renderURLs(urls, onEdit, selectedId) {
    const list = document.getElementById("list");
    const target = document.getElementById("target");
    const selected = selectedId ?? Number(target.value);

    renderSummary(urls);
    document.getElementById("add").disabled = urls.length >= 20;
    document.getElementById("details").hidden = urls.length === 0;
    list.replaceChildren();
    target.replaceChildren();

    if (!urls.length) {
        list.append(createElement("p", "اولین سایتت را با دکمهٔ «افزودن سایت» به پینگی بسپار.", "panel"));
        return;
    }
    for (const item of urls) {
        list.append(createURLCard(item, onEdit));
        target.add(new Option("#" + item.id + "  " + item.url, item.id));
    }
    if (urls.some(item => item.id === selected)) target.value = selected;
}

export function renderStatistics(data) {
    const stats = document.getElementById("stats");
    stats.className = "";
    const { total_checks: total, successful_checks: success, failed_checks: failed } = data;
    const caption = createElement("p", "گزارش ");
    const date = createElement("bdi", data.date + " UTC");
    date.dir = "ltr";
    caption.append(date, " • " + numbers.format(total) + " بررسی");
    stats.replaceChildren(caption);

    if (total === 0) {
        stats.append(createElement("p", "در این تاریخ بررسی‌ای انجام نشده است. موفق ۰، ناموفق ۰"));
        return;
    }

    const rate = success / total;
    const title = createElement("div", "", "row");
    title.append("نرخ موفقیت", createElement("strong", percent.format(rate)));
    const bar = createElement("div", "", "bar");
    const successBar = createElement("div", "", "success");
    successBar.style.width = (rate * 100) + "%";
    bar.append(successBar);

    const legend = createElement("div", "", "row");
    legend.append(
        createElement("span", "موفق: " + numbers.format(success), "good"),
        createElement("span", "ناموفق: " + numbers.format(failed), "bad")
    );
    stats.append(title, bar, legend);
}

export function renderAlerts(alerts) {
    const container = document.getElementById("alerts");
    container.className = "";
    container.replaceChildren();
    if (!alerts.length) {
        container.append(createElement("p", "فعلاً هشداری برای این سایت ثبت نشده است."));
        return;
    }
    for (const item of alerts) {
        const alert = createElement("div", "", "alert");
        alert.append(
            createElement("bdi", formatDate(item.created_at)),
            createElement("div", "تعداد خطا: " + numbers.format(item.failure_count)),
            createElement("div", "آستانه هنگام هشدار: " + numbers.format(item.failure_threshold))
        );
        container.append(alert);
    }
}
