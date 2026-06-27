(function () {
    const STORAGE_KEYS = {
        clients: "az3_clients",
        employees: "az3_employees",
        invoices: "az3_invoices",
        products: "az3_products",
        projects: "az3_projects",
        movements: "az3_stock_movements"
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

    function isCurrentMonth(dateValue) {
        const date = new Date(dateValue);
        if (Number.isNaN(date.getTime())) {
            return false;
        }

        const now = new Date();
        return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
    }

    function parseDateSafe(value) {
        const date = new Date(value);
        return Number.isNaN(date.getTime()) ? null : date;
    }

    function invoiceStatus(invoice) {
        if (invoice.status === "Payée") {
            return "Payée";
        }

        const dueDate = new Date(invoice.dueDate);
        if (Number.isNaN(dueDate.getTime())) {
            return "En attente";
        }

        const today = new Date();
        today.setHours(0, 0, 0, 0);
        dueDate.setHours(0, 0, 0, 0);

        return dueDate < today ? "En retard" : "En attente";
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

    function computeDashboardMetrics(data) {
        const activeClients = data.clients.filter((client) => client.status === "Actif").length;

        const pendingInvoices = data.invoices.filter(
            (invoice) => invoiceStatus(invoice) === "En attente"
        ).length;

        const monthlyRevenue = data.invoices
            .filter((invoice) => invoice.status === "Payée" && isCurrentMonth(invoice.invoiceDate))
            .reduce((sum, invoice) => sum + toNumber(invoice.amount), 0);

        const stockHealthy = data.products.filter(
            (product) => toNumber(product.quantity) > toNumber(product.minStock)
        ).length;
        const stockLevel = data.products.length
            ? Math.round((stockHealthy / data.products.length) * 100)
            : 0;

        return { activeClients, pendingInvoices, monthlyRevenue, stockLevel };
    }

    function computeCashMetrics(data) {
        const paidInvoices = data.invoices.filter((invoice) => invoice.status === "Payée");

        const totalIn = paidInvoices.reduce((sum, invoice) => sum + toNumber(invoice.amount), 0);
        const monthlyIn = paidInvoices
            .filter((invoice) => isCurrentMonth(invoice.invoiceDate))
            .reduce((sum, invoice) => sum + toNumber(invoice.amount), 0);

        const productById = getProductPriceMap(data.products);

        const stockEntries = data.movements.filter((movement) => movement.type === "entree");
        const stockOutTotal = stockEntries.reduce((sum, movement) => {
            const price = productById.get(String(movement.productId)) || 0;
            return sum + toNumber(movement.quantity) * price;
        }, 0);

        const stockOutMonth = stockEntries
            .filter((movement) => isCurrentMonth(movement.createdAt))
            .reduce((sum, movement) => {
                const price = productById.get(String(movement.productId)) || 0;
                return sum + toNumber(movement.quantity) * price;
            }, 0);

        const projectSpentTotal = data.projects.reduce(
            (sum, project) => sum + toNumber(project.spent),
            0
        );

        const projectSpentMonth = data.projects
            .filter((project) => isCurrentMonth(project.endDate || project.startDate))
            .reduce((sum, project) => sum + toNumber(project.spent), 0);

        const totalOut = stockOutTotal + projectSpentTotal;
        const monthlyOut = stockOutMonth + projectSpentMonth;

        const totalBalance = totalIn - totalOut;
        const monthlyNet = monthlyIn - monthlyOut;

        return { totalBalance, monthlyIn, monthlyOut, monthlyNet, stockOutTotal, projectSpentTotal };
    }

    function setText(id, value) {
        const element = document.getElementById(id);
        if (element) {
            element.textContent = value;
        }
    }

    function renderSummaryRows(containerId, rows, emptyText) {
        const container = document.getElementById(containerId);
        if (!container) {
            return;
        }

        if (!rows.length) {
            container.innerHTML = `<div class="empty">${emptyText}</div>`;
            return;
        }

        container.innerHTML = rows
            .map(
                (row) =>
                    `<div class="summary-row"><strong>${row.label}</strong><span>${row.value}</span></div>`
            )
            .join("");
    }

    function buildRecentTransactions(data) {
        const productById = new Map(
            data.products
                .filter((product) => product && product.id)
                .map((product) => [String(product.id), product.name || "Produit"])
        );

        const invoiceTx = data.invoices.map((invoice) => ({
            date: parseDateSafe(invoice.invoiceDate),
            label: `Facture ${invoice.invoiceNumber || "-"} (${invoice.client || "Client"})`,
            value: `${invoice.status === "Payée" ? "Entrée" : "Prévu"} • ${currency(invoice.amount)}`
        }));

        const movementTx = data.movements.map((movement) => ({
            date: parseDateSafe(movement.createdAt),
            label: `Stock ${movement.type === "entree" ? "entrée" : "sortie"} - ${
                productById.get(String(movement.productId)) || "Produit"
            }`,
            value: `Qté: ${toNumber(movement.quantity)}`
        }));

        return invoiceTx
            .concat(movementTx)
            .filter((tx) => tx.date)
            .sort((a, b) => b.date.getTime() - a.date.getTime())
            .slice(0, 5)
            .map((tx) => ({
                label: tx.label,
                value: `${tx.date.toLocaleDateString("fr-FR")} • ${tx.value}`
            }));
    }

    function renderCashSections(data, cash) {
        const flowRows = [
            { label: "Entrées totales", value: currency(cash.monthlyIn) },
            { label: "Sorties totales", value: currency(cash.monthlyOut) },
            { label: "Solde net du mois", value: currency(cash.monthlyNet) }
        ];

        const expenseRows = [
            { label: "Achats de stock", amount: cash.stockOutTotal },
            { label: "Dépenses projets", amount: cash.projectSpentTotal }
        ]
            .filter((row) => toNumber(row.amount) > 0)
            .map((row) => ({ label: row.label, value: currency(row.amount) }));

        const accountRows =
            toNumber(cash.totalBalance) !== 0 || toNumber(cash.monthlyIn) !== 0 || toNumber(cash.monthlyOut) !== 0
                ? [
                      {
                          label: "Compte principal (virtuel)",
                          value: currency(cash.totalBalance)
                      }
                  ]
                : [];

        const transactionRows = buildRecentTransactions(data);

        renderSummaryRows("cash-flow-summary", flowRows, "Aucune donnée disponible");
        renderSummaryRows(
            "cash-expense-categories",
            expenseRows,
            "Aucune donnée disponible"
        );
        renderSummaryRows(
            "cash-bank-accounts",
            accountRows,
            "Aucun compte bancaire configuré"
        );
        renderSummaryRows(
            "cash-recent-transactions",
            transactionRows,
            "Aucune transaction enregistrée"
        );
    }

    function buildDashboardActivities(data) {
        const productById = new Map(
            data.products
                .filter((product) => product && product.id)
                .map((product) => [String(product.id), product.name || "Produit"])
        );

        const invoiceActivities = data.invoices.map((invoice) => ({
            date: parseDateSafe(invoice.invoiceDate),
            label: `Facture ${invoice.invoiceNumber || "-"}`,
            value: `${invoice.client || "Client"} • ${invoice.status || "En attente"}`
        }));

        const movementActivities = data.movements.map((movement) => ({
            date: parseDateSafe(movement.createdAt),
            label: `Mouvement stock ${movement.type === "entree" ? "entrée" : "sortie"}`,
            value: `${productById.get(String(movement.productId)) || "Produit"} • Qté ${toNumber(
                movement.quantity
            )}`
        }));

        const projectActivities = data.projects.map((project) => ({
            date: parseDateSafe(project.startDate || project.endDate),
            label: `Projet ${project.name || "-"}`,
            value: `${project.client || "Client"} • ${project.status || "Actif"}`
        }));

        return invoiceActivities
            .concat(movementActivities, projectActivities)
            .filter((activity) => activity.date)
            .sort((a, b) => b.date.getTime() - a.date.getTime())
            .slice(0, 5)
            .map((activity) => ({
                label: activity.label,
                value: `${activity.date.toLocaleDateString("fr-FR")} • ${activity.value}`
            }));
    }

    function getLastMonths(count) {
        const now = new Date();
        const months = [];
        for (let offset = count - 1; offset >= 0; offset -= 1) {
            const date = new Date(now.getFullYear(), now.getMonth() - offset, 1);
            months.push({
                year: date.getFullYear(),
                month: date.getMonth(),
                label: date.toLocaleDateString("fr-FR", { month: "short" })
            });
        }
        return months;
    }

    function monthKey(date) {
        return `${date.getFullYear()}-${date.getMonth()}`;
    }

    function buildTrendSeries(data) {
        const months = getLastMonths(6);
        const productById = getProductPriceMap(data.products);

        const revenueByMonth = new Map(months.map((m) => [`${m.year}-${m.month}`, 0]));
        const expenseByMonth = new Map(months.map((m) => [`${m.year}-${m.month}`, 0]));

        data.invoices.forEach((invoice) => {
            if (invoice.status !== "Payée") {
                return;
            }
            const date = parseDateSafe(invoice.invoiceDate);
            if (!date) {
                return;
            }
            const key = monthKey(date);
            if (!revenueByMonth.has(key)) {
                return;
            }
            revenueByMonth.set(key, revenueByMonth.get(key) + toNumber(invoice.amount));
        });

        data.movements.forEach((movement) => {
            if (movement.type !== "entree") {
                return;
            }
            const date = parseDateSafe(movement.createdAt);
            if (!date) {
                return;
            }
            const key = monthKey(date);
            if (!expenseByMonth.has(key)) {
                return;
            }
            const unitPrice = productById.get(String(movement.productId)) || 0;
            const value = toNumber(movement.quantity) * unitPrice;
            expenseByMonth.set(key, expenseByMonth.get(key) + value);
        });

        data.projects.forEach((project) => {
            const date = parseDateSafe(project.endDate || project.startDate);
            if (!date) {
                return;
            }
            const key = monthKey(date);
            if (!expenseByMonth.has(key)) {
                return;
            }
            expenseByMonth.set(key, expenseByMonth.get(key) + toNumber(project.spent));
        });

        return months.map((month) => {
            const key = `${month.year}-${month.month}`;
            return {
                label: month.label,
                revenue: revenueByMonth.get(key) || 0,
                expense: expenseByMonth.get(key) || 0
            };
        });
    }

    function renderDashboardTrend(data) {
        const container = document.getElementById("dashboard-trend-chart");
        if (!container) {
            return;
        }

        const series = buildTrendSeries(data);
        const maxValue = series.reduce(
            (max, point) => Math.max(max, point.revenue, point.expense),
            0
        );

        if (maxValue <= 0) {
            container.innerHTML = `<div class="empty">Aucune donnée disponible</div>`;
            return;
        }

        const width = 720;
        const height = 260;
        const padTop = 24;
        const padBottom = 42;
        const padSide = 26;
        const chartWidth = width - padSide * 2;
        const chartHeight = height - padTop - padBottom;
        const stepX = series.length > 1 ? chartWidth / (series.length - 1) : 0;

        function toY(value) {
            return padTop + chartHeight - (value / maxValue) * chartHeight;
        }

        const revenuePoints = series
            .map((point, index) => `${padSide + index * stepX},${toY(point.revenue)}`)
            .join(" ");
        const expensePoints = series
            .map((point, index) => `${padSide + index * stepX},${toY(point.expense)}`)
            .join(" ");

        const xLabels = series
            .map((point, index) => {
                const x = padSide + index * stepX;
                return `<text class="trend-axis-label" x="${x}" y="${height - 14}" text-anchor="middle">${point.label}</text>`;
            })
            .join("");

        const dotsRevenue = series
            .map((point, index) => {
                const x = padSide + index * stepX;
                return `<circle class="trend-dot-revenue" cx="${x}" cy="${toY(point.revenue)}" r="4"></circle>`;
            })
            .join("");

        const dotsExpense = series
            .map((point, index) => {
                const x = padSide + index * stepX;
                return `<circle class="trend-dot-expense" cx="${x}" cy="${toY(point.expense)}" r="4"></circle>`;
            })
            .join("");

        const gridLines = [0, 0.25, 0.5, 0.75, 1]
            .map((ratio) => {
                const y = padTop + chartHeight * ratio;
                return `<line x1="${padSide}" y1="${y}" x2="${width - padSide}" y2="${y}"></line>`;
            })
            .join("");

        container.innerHTML = `
            <svg viewBox="0 0 ${width} ${height}" role="img" aria-label="Evolution des revenus et depenses sur six mois">
                <g class="trend-chart-grid">${gridLines}</g>
                <polyline class="trend-line-revenue" points="${revenuePoints}"></polyline>
                <polyline class="trend-line-expense" points="${expensePoints}"></polyline>
                ${dotsRevenue}
                ${dotsExpense}
                ${xLabels}
            </svg>
        `;
    }

    function renderDashboardSections(data, cash) {
        const revenueExpenseRows = [
            { label: "Revenus (mois)", value: currency(cash.monthlyIn) },
            { label: "Dépenses (mois)", value: currency(cash.monthlyOut) },
            { label: "Résultat net", value: currency(cash.monthlyNet) }
        ];

        const projectDistributionRows = [
            {
                label: "Actifs",
                value: String(data.projects.filter((project) => project.status === "Actif").length)
            },
            {
                label: "En attente",
                value: String(
                    data.projects.filter((project) => project.status === "En attente").length
                )
            },
            {
                label: "Terminés",
                value: String(data.projects.filter((project) => project.status === "Terminé").length)
            }
        ];

        const hasProjects = data.projects.length > 0;
        const recentActivityRows = buildDashboardActivities(data);

        renderSummaryRows(
            "dashboard-revenue-expense",
            revenueExpenseRows,
            "Aucune donnée disponible"
        );
        renderSummaryRows(
            "dashboard-project-distribution",
            hasProjects ? projectDistributionRows : [],
            "Aucune donnée disponible"
        );
        renderSummaryRows(
            "dashboard-recent-activity",
            recentActivityRows,
            "Aucune activité récente"
        );

        renderDashboardTrend(data);
    }

    function renderOverview() {
        const data = collectData();

        const dashboard = computeDashboardMetrics(data);
        setText("dashboard-active-clients", String(dashboard.activeClients));
        setText("dashboard-pending-invoices", String(dashboard.pendingInvoices));
        setText("dashboard-monthly-revenue", currency(dashboard.monthlyRevenue));
        setText("dashboard-stock-level", `${dashboard.stockLevel} %`);

        const cash = computeCashMetrics(data);
        setText("cash-total-balance", currency(cash.totalBalance));
        setText("cash-monthly-in", currency(cash.monthlyIn));
        setText("cash-monthly-out", currency(cash.monthlyOut));
        setText("cash-monthly-net", currency(cash.monthlyNet));

        renderCashSections(data, cash);
        renderDashboardSections(data, cash);
    }

    renderOverview();
    window.addEventListener("storage", renderOverview);
})();

