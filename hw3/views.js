// Create HTML elements

function createElement(tag, text, className = "") {

    const element = document.createElement(tag);

    element.textContent = text;
    element.className = className;

    return element;
}


// Format date and time

function formatDate(value) {

    if (!value) {
        return "هنوز بررسی نشده";
    }

    return new Date(value).toLocaleString("fa-IR");

}


// Create URL information

function createInfo(title, value) {

    const group = document.createElement("div");

    group.append(
        createElement("dt", title),
        createElement("dd", value)
    );

    return group;
}

// Create URL card

function createURLCard(item, onEdit) {

    const card = createElement(
        "article", "", "panel monitor"
    );

    const header = createElement("div", "", "row");

    const statusLabels = {
        up: "در دسترس",
        down: "قطع",
        pending: "در انتظار"
    };

    const status = createElement(
        "span",
        statusLabels[item.status],
        `badge ${item.status}`
    );

    const address = createElement(
        "bdi",
        item.url,
        "url"
    );

    address.dir = "ltr";

    const editButton = createElement(
        "button",
        "ویرایش تنظیمات"
    );

    editButton.addEventListener("click", () => {
        onEdit(item);
    });

    header.append(status, address, editButton);

    const info = document.createElement("dl");

    info.append(
        createInfo(
            "بازه پایش",
            item.interval_seconds + " ثانیه"
        ),

        createInfo(
            "آستانه خطا",
            item.failure_threshold
        ),

        createInfo(
            "خطاهای متوالی",
            item.consecutive_failures
        ),

        createInfo(
            "کد HTTP",
            item.last_status_code ?? "—"
        ),

        createInfo(
            "آخرین بررسی",
            formatDate(item.last_checked_at)
        )
    );

    card.append(header, info);

    return card;
}

// Render URL list

export function renderURLs(urls, onEdit) {

    const list = document.getElementById("list");
    const count = document.getElementById("count");
    const add = document.getElementById("add");
    const target = document.getElementById("target");
    const details = document.getElementById("details");

    const previousId = target.value;

    list.replaceChildren();
    target.replaceChildren();

    count.textContent = `${urls.length} از ۲۰ آدرس`;

    add.disabled = urls.length >= 20;

    details.hidden = urls.length === 0;

    if (urls.length === 0) {

        list.append(
            createElement(
                "p",
                "هنوز آدرسی ثبت نشده است.",
                "panel"
            )
        );

        return;
    }

    urls.forEach(item => {

        const card = createURLCard(item, onEdit);

        list.append(card);

        const option = new Option(
            `#${item.id} ${item.url}`,
            item.id
        );

        target.add(option);

    });

    if (urls.some(item => item.id === Number(previousId))) {
        target.value = previousId;
    }

}

// Render daily statistics

export function renderStatistics(data) {

    const stats = document.getElementById("stats");

    stats.replaceChildren();

    const total = data.total_checks;
    const success = data.successful_checks;
    const failed = data.failed_checks;

    stats.append(
        createElement("p", `تاریخ گزارش: ${data.date}`),
        createElement("strong", `کل بررسی‌ها: ${total}`)
    );

    if (total === 0) {

        stats.append(
            createElement("p", "در این تاریخ بررسی‌ای انجام نشده است.")
        );

        return;
    }

    const percentage = (success / total) * 100;

    const bar = createElement("div", "", "bar");

    const successBar = createElement("div", "", "success");

    successBar.style.width = `${percentage}%`;

    bar.append(successBar);

    const legend = createElement("div", "", "row");

    legend.append(
        createElement("span", `موفق: ${success}`, "good"),
        createElement("span", `ناموفق: ${failed}`, "bad")
    );

    stats.append(bar, legend);

}

// Render alerts

export function renderAlerts(alerts) {

    const container = document.getElementById("alerts");

    container.replaceChildren();

    if (alerts.length === 0) {

        container.append(
            createElement("p", "هشداری ثبت نشده است.")
        );

        return;
    }

    alerts.forEach(item => {

        const alert = createElement("div", "", "alert");

        alert.append(
            createElement(
                "bdi",
                formatDate(item.created_at)
            ),

            createElement(
                "div",
                `تعداد خطا: ${item.failure_count}`
            ),

            createElement(
                "div",
                `آستانه خطا: ${item.failure_threshold}`
            )
        );

        container.append(alert);

    });

}