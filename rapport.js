(function () {
    const STORAGE_KEYS = {
        clients: "az3_clients",
        employees: "az3_employees",
        invoices: "az3_invoices",
        products: "az3_products",
        projects: "az3_projects",
        movements: "az3_stock_movements"
    };

    const METRIC_CONFIG = {
        revenue: { label: "Revenus", color: "#2563eb", type: "money" },
        expense: { label: "Depenses", color: "#ea580c", type: "money" },
        net: { label: "Resultat net", color: "#16a34a", type: "money" },
        active_clients: { label: "Clients actifs", color: "#0f766e", type: "count" },
        employees: { label: "Employes", color: "#7c3aed", type: "count" },
        invoices: { label: "Factures emises", color: "#334155", type: "count" },
        paid_invoices: { label: "Factures payees", color: "#16a34a", type: "count" },
        active_projects: { label: "Projets actifs", color: "#be123c", type: "count" },
        stock_movements: { label: "Mouvements de stock", color: "#1d4ed8", type: "count" }
    };

    function readJSON(key) {
        try {
            const raw = localStorage.getItem(key);
            return raw ? JSON.parse(raw) : [];
        } catch (error) {
            return [];
        }
    }

    function toNumber(value) {
        const number = Number(value);
        return Number.isFinite(number) ? number : 0;
    }

    function currency(value) {
        return `${toNumber(value).toFixed(2)} FCFA`;
    }

    function parseDateSafe(value) {
        const date = new Date(value);
        return Number.isNaN(date.getTime()) ? null : date;
    }

    function parseDateFromId(idValue) {
        if (!idValue) {
            return null;
        }
        const match = String(idValue).match(/^(\d{10,13})/);
        if (!match) {
            return null;
        }
        const date = new Date(Number(match[1]));
        return Number.isNaN(date.getTime()) ? null : date;
    }

    function monthLabel(date) {
        return date.toLocaleDateString("fr-FR", { month: "long", year: "numeric" });
    }

    function normalizeAscii(value) {
        return String(value)
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .replace(/[^\x20-\x7E]/g, " ");
    }

    function escapePdfText(value) {
        return normalizeAscii(value).replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
    }

    function buildSimplePdf(lines) {
        const safeLines = lines.map(escapePdfText);
        const contentParts = ["BT", "/F1 10 Tf", "50 800 Td"];

        safeLines.forEach((line) => {
            contentParts.push(`(${line}) Tj`);
            contentParts.push("0 -15 Td");
        });

        contentParts.push("ET");
        const stream = contentParts.join("\n");

        const objects = [];
        objects.push("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");
        objects.push("2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n");
        objects.push(
            "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>\nendobj\n"
        );
        objects.push(
            `4 0 obj\n<< /Length ${stream.length} >>\nstream\n${stream}\nendstream\nendobj\n`
        );
        objects.push("5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n");

        let pdf = "%PDF-1.4\n";
        const offsets = [0];
        objects.forEach((obj) => {
            offsets.push(pdf.length);
            pdf += obj;
        });

        const xrefOffset = pdf.length;
        pdf += `xref\n0 ${objects.length + 1}\n`;
        pdf += "0000000000 65535 f \n";
        for (let index = 1; index <= objects.length; index += 1) {
            const offset = String(offsets[index]).padStart(10, "0");
            pdf += `${offset} 00000 n \n`;
        }
        pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;

        return new Blob([pdf], { type: "application/pdf" });
    }

    function collectData() {
        const clients = readJSON(STORAGE_KEYS.clients);
        const employees = readJSON(STORAGE_KEYS.employees);
        const invoices = readJSON(STORAGE_KEYS.invoices);
        const products = readJSON(STORAGE_KEYS.products);
        const projects = readJSON(STORAGE_KEYS.projects);
        const movements = readJSON(STORAGE_KEYS.movements);
        return { clients, employees, invoices, products, projects, movements };
    }

    function getProductPriceMap(products) {
        return new Map(
            products
                .filter((product) => product && product.id)
                .map((product) => [String(product.id), toNumber(product.price)])
        );
    }

    function monthStateFromInput() {
        const monthInput = document.getElementById("report-month");
        const now = new Date();
        const fallback = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
        const value = monthInput && monthInput.value ? monthInput.value : fallback;
        const [yearStr, monthStr] = value.split("-");
        return {
            year: toNumber(yearStr),
            month: toNumber(monthStr) - 1
        };
    }

    function endOfDay(date) {
        const d = new Date(date);
        d.setHours(23, 59, 59, 999);
        return d;
    }

    function buildDayBuckets(year, month) {
        const daysInMonth = new Date(year, month + 1, 0).getDate;
        return Array.from({ length: daysInMonth }, (_, index) => {
            const start = new Date(year, month, index + 1);
            return {
                label: String(index + 1),
                start,
                end: endOfDay(start)
            };
        });
    }

    function buildWeekBuckets(year, month) {
        const daysInMonth = new Date(year, month + 1, 0).getDate;
        const weekCount = Math.ceil(daysInMonth / 7);
        return Array.from({ length: weekCount }, (_, index) => {
            const firstDay = index * 7 + 1;
            const lastDay = Math.min(daysInMonth, firstDay + 6);
            const start = new Date(year, month, firstDay);
            const end = endOfDay(new Date(year, month, lastDay));
            return {
                label: `S${index + 1}`,
                start,
                end
            };
        });
    }

    function buildMonthBuckets(year, month) {
        const buckets = [];
        for (let offset = 11; offset >= 0; offset -= 1) {
            const start = new Date(year, month - offset, 1);
            const end = endOfDay(new Date(start.getFullYear(), start.getMonth() + 1, 0));
            buckets.push({
                label: start.toLocaleDateString("fr-FR", { month: "short" }),
                start,
                end
            });
        }
        return buckets;
    }

    function isInRange(date, start, end) {
        return date && date.getTime() >= start.getTime() && date.getTime() <= end.getTime();
    }

    function invoiceDate(invoice) {
        return parseDateSafe(invoice.invoiceDate);
    }

    function movementDate(movement) {
        return parseDateSafe(movement.createdAt);
    }

    function projectDate(project) {
        return parseDateSafe(project.endDate || project.startDate);
    }

    function clientDate(client) {
        return (
            parseDateSafe(client.createdAt) ||
            parseDateSafe(client.entryDate) ||
            parseDateFromId(client.id)
        );
    }

    function employeeDate(employee) {
        return (
            parseDateSafe(employee.entryDate) ||
            parseDateSafe(employee.createdAt) ||
            parseDateFromId(employee.id)
        );
    }

    function revenueInRange(data, start, end) {
        return data.invoices
            .filter((invoice) => invoice.status === "Payée")
            .filter((invoice) => isInRange(invoiceDate(invoice), start, end))
            .reduce((sum, invoice) => sum + toNumber(invoice.amount), 0);
    }

    function expenseInRange(data, start, end) {
        const productById = getProductPriceMap(data.products);

        const stockExpense = data.movements
            .filter((movement) => movement.type === "entree")
            .filter((movement) => isInRange(movementDate(movement), start, end))
            .reduce((sum, movement) => {
                const unitPrice = productById.get(String(movement.productId)) || 0;
                return sum + toNumber(movement.quantity) * unitPrice;
            }, 0);

        const projectExpense = data.projects
            .filter((project) => isInRange(projectDate(project), start, end))
            .reduce((sum, project) => sum + toNumber(project.spent), 0);

        return stockExpense + projectExpense;
    }

    function computeMetricValue(metric, data, start, end) {
        if (metric === "revenue") {
            return revenueInRange(data, start, end);
        }
        if (metric === "expense") {
            return expenseInRange(data, start, end);
        }
        if (metric === "net") {
            return revenueInRange(data, start, end) - expenseInRange(data, start, end);
        }
        if (metric === "active_clients") {
            return data.clients.filter((client) => {
                if (client.status !== "Actif") {
                    return false;
                }
                const date = clientDate(client);
                return !date || date.getTime() <= end.getTime();
            }).length;
        }
        if (metric === "employees") {
            return data.employees.filter((employee) => {
                const date = employeeDate(employee);
                return !date || date.getTime() <= end.getTime();
            }).length;
        }
        if (metric === "invoices") {
            return data.invoices.filter((invoice) => isInRange(invoiceDate(invoice), start, end)).length;
        }
        if (metric === "paid_invoices") {
            return data.invoices.filter(
                (invoice) => invoice.status === "Payée" && isInRange(invoiceDate(invoice), start, end)
            ).length;
        }
        if (metric === "active_projects") {
            return data.projects.filter((project) => {
                if (project.status !== "Actif") {
                    return false;
                }
                const startDate = parseDateSafe(project.startDate) || parseDateSafe(project.endDate);
                const endDate = parseDateSafe(project.endDate);
                if (startDate && startDate.getTime() > end.getTime()) {
                    return false;
                }
                if (endDate && endDate.getTime() < start.getTime()) {
                    return false;
                }
                return true;
            }).length;
        }
        if (metric === "stock_movements") {
            return data.movements.filter((movement) => isInRange(movementDate(movement), start, end)).length;
        }
        return 0;
    }

    function chartSeries(data, granularity, year, month, metric) {
        let buckets = buildDayBuckets(year, month);
        if (granularity === "week") {
            buckets = buildWeekBuckets(year, month);
        }
        if (granularity === "month") {
            buckets = buildMonthBuckets(year, month);
        }

        return buckets.map((bucket) => ({
            label: bucket.label,
            value: computeMetricValue(metric, data, bucket.start, bucket.end)
        }));
    }

    function setTrendLegend(metric) {
        const config = METRIC_CONFIG[metric] || METRIC_CONFIG.revenue;
        const labelEl = document.getElementById("trend-legend-label");
        const dotEl = document.getElementById("trend-legend-dot");
        if (labelEl) {
            labelEl.textContent = config.label;
        }
        if (dotEl) {
            dotEl.style.backgroundColor = config.color;
        }
    }

    function renderTrendChart(series, granularity, metric) {
        const container = document.getElementById("report-trend-chart");
        if (!container) {
            return;
        }

        const config = METRIC_CONFIG[metric] || METRIC_CONFIG.revenue;
        setTrendLegend(metric);

        if (!series.length) {
            container.innerHTML = `<div class="empty">Aucune donnee disponible</div>`;
            return;
        }

        const values = series.map((item) => toNumber(item.value));
        const minValue = Math.min(...values);
        const maxValue = Math.max(...values);
        const range = maxValue - minValue;

        if (maxValue === 0 && minValue === 0) {
            container.innerHTML = `<div class="empty">Aucune donnee disponible</div>`;
            return;
        }

        const width = 900;
        const height = 280;
        const padTop = 24;
        const padBottom = 44;
        const padLeft = 26;
        const padRight = 20;
        const chartWidth = width - padLeft - padRight;
        const chartHeight = height - padTop - padBottom;
        const stepX = series.length > 1 ? chartWidth / (series.length - 1) : 0;

        function toY(value) {
            if (range === 0) {
                return padTop + chartHeight / 2;
            }
            return padTop + ((maxValue - value) / range) * chartHeight;
        }

        const points = series
            .map((item, index) => `${padLeft + stepX * index},${toY(item.value)}`)
            .join(" ");

        const dots = series
            .map((item, index) => {
                const x = padLeft + stepX * index;
                return `<circle cx="${x}" cy="${toY(item.value)}" r="3.5" fill="${config.color}"></circle>`;
            })
            .join("");

        const xLabels = series
            .map((item, index) => {
                const show =
                    granularity !== "day" ||
                    index === 0 ||
                    index === series.length - 1 ||
                    index % 3 === 0;
                if (!show) {
                    return "";
                }
                const x = padLeft + stepX * index;
                return `<text class="trend-axis-label" x="${x}" y="${height - 14}" text-anchor="middle">${item.label}</text>`;
            })
            .join("");

        const gridLines = [0, 0.25, 0.5, 0.75, 1]
            .map((ratio) => {
                const y = padTop + chartHeight * ratio;
                return `<line x1="${padLeft}" y1="${y}" x2="${width - padRight}" y2="${y}"></line>`;
            })
            .join("");

        container.innerHTML = `
            <svg viewBox="0 0 ${width} ${height}" role="img" aria-label="Evolution ${config.label}">
                <g class="trend-chart-grid">${gridLines}</g>
                <polyline points="${points}" fill="none" stroke="${config.color}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"></polyline>
                ${dots}
                ${xLabels}
            </svg>
        `;
    }

    function buildDayFinanceRows(data, year, month) {
        return buildDayBuckets(year, month).map((bucket) => {
            const revenue = revenueInRange(data, bucket.start, bucket.end);
            const expense = expenseInRange(data, bucket.start, bucket.end);
            return { label: bucket.label, revenue, expense };
        });
    }

    function renderMonthReport(data, year, month) {
        const summary = document.getElementById("report-month-summary");
        const details = document.getElementById("report-month-details");

        if (!summary || !details) {
            return [];
        }

        const rows = buildDayFinanceRows(data, year, month);
        const totalRevenue = rows.reduce((sum, row) => sum + row.revenue, 0);
        const totalExpense = rows.reduce((sum, row) => sum + row.expense, 0);
        const net = totalRevenue - totalExpense;

        summary.innerHTML = `
            <div class="summary-row"><strong>Mois</strong><span>${monthLabel(new Date(year, month, 1))}</span></div>
            <div class="summary-row"><strong>Revenus</strong><span>${currency(totalRevenue)}</span></div>
            <div class="summary-row"><strong>Depenses</strong><span>${currency(totalExpense)}</span></div>
            <div class="summary-row"><strong>Resultat net</strong><span>${currency(net)}</span></div>
        `;

        const hasData = rows.some((row) => row.revenue > 0 || row.expense > 0);
        if (!hasData) {
            details.innerHTML =
                '<tr><td colspan="4" class="empty">Aucune donnee disponible</td></tr>';
            return rows;
        }

        details.innerHTML = rows
            .map((row) => {
                const rowNet = row.revenue - row.expense;
                return `<tr>
                    <td>${row.label}</td>
                    <td>${currency(row.revenue)}</td>
                    <td>${currency(row.expense)}</td>
                    <td>${currency(rowNet)}</td>
                </tr>`;
            })
            .join("");

        return rows;
    }

    function downloadMonthPdf(year, month, dayRows) {
        const monthDate = new Date(year, month, 1);
        const monthTitle = monthLabel(monthDate);
        const totalRevenue = dayRows.reduce((sum, row) => sum + row.revenue, 0);
        const totalExpense = dayRows.reduce((sum, row) => sum + row.expense, 0);
        const net = totalRevenue - totalExpense;

        const lines = [
            "A-Z CONTROL - Rapport detaille",
            `Mois: ${monthTitle}`,
            `Date generation: ${new Date().toLocaleDateString("fr-FR")}`,
            "",
            `Total revenus: ${currency(totalRevenue)}`,
            `Total depenses: ${currency(totalExpense)}`,
            `Resultat net: ${currency(net)}`,
            "",
            "Details par jour:",
            "Jour | Revenus | Depenses | Net"
        ];

        dayRows.forEach((row) => {
            const rowNet = row.revenue - row.expense;
            lines.push(
                `${row.label} | ${currency(row.revenue)} | ${currency(row.expense)} | ${currency(rowNet)}`
            );
        });

        const blob = buildSimplePdf(lines);
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `rapport-${year}-${String(month + 1).padStart(2, "0")}.pdf`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 5000);
    }

    function render() {
        const data = collectData();
        const metricSelect = document.getElementById("trend-metric");
        const granularitySelect = document.getElementById("trend-granularity");
        const metric = metricSelect ? metricSelect.value : "revenue";
        const granularity = granularitySelect ? granularitySelect.value : "day";
        const { year, month } = monthStateFromInput();

        const series = chartSeries(data, granularity, year, month, metric);
        renderTrendChart(series, granularity, metric);
        return renderMonthReport(data, year, month);
    }

    function setup() {
        const monthInput = document.getElementById("report-month");
        const metricSelect = document.getElementById("trend-metric");
        const granularitySelect = document.getElementById("trend-granularity");
        const downloadButton = document.getElementById("download-month-report");

        if (monthInput) {
            const now = new Date();
            monthInput.value = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
            monthInput.addEventListener("change", render);
        }

        if (metricSelect) {
            metricSelect.addEventListener("change", render);
        }

        if (granularitySelect) {
            granularitySelect.addEventListener("change", render);
        }

        if (downloadButton) {
            downloadButton.addEventListener("click", () => {
                const { year, month } = monthStateFromInput();
                const rows = buildDayFinanceRows(collectData(), year, month);
                downloadMonthPdf(year, month, rows);
            });
        }

        render();
        window.addEventListener("storage", render);
    }

    setup();
})();
