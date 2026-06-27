﻿const INVOICE_STORAGE_KEY = "az3_invoices";

const openInvoiceModalBtn = document.getElementById("open-invoice-modal");
const closeInvoiceModalBtn = document.getElementById("close-invoice-modal");
const invoiceModal = document.getElementById("invoice-modal");
const invoiceForm = document.getElementById("invoice-form");

const invoicesList = document.getElementById("invoices-list");
const invoicesEmpty = document.getElementById("invoices-empty");
const searchInvoiceInput = document.getElementById("search-invoice");
const statusFilter = document.getElementById("invoice-status-filter");

const paidTotal = document.getElementById("paid-total");
const pendingTotal = document.getElementById("pending-total");
const overdueTotal = document.getElementById("overdue-total");
const invoiceCount = document.getElementById("invoice-count");
const invoiceSubmitButton = invoiceForm.querySelector("button[type='submit']");

let invoices = loadInvoices();
invoices = invoices.map((invoice, index) => ({
    ...invoice,
    id: String(invoice.id || `${Date.now()}-invoice-${index}-${Math.random()}`)
}));
saveInvoices();
let editingInvoiceId = null;

function loadInvoices() {
    try {
        const data = localStorage.getItem(INVOICE_STORAGE_KEY);
        return data ? JSON.parse(data) : [];
    } catch (error) {
        return [];
    }
}

function saveInvoices() {
    localStorage.setItem(INVOICE_STORAGE_KEY, JSON.stringify(invoices));
}

function openInvoiceModal() {
    invoiceModal.classList.remove("hidden");
}

function closeInvoiceModal() {
    invoiceModal.classList.add("hidden");
    editingInvoiceId = null;
    setInvoiceSubmitMode(false);
}

function setInvoiceSubmitMode(isEdit) {
    invoiceSubmitButton.textContent = isEdit ? "Mettre à jour la facture" : "Générer la facture";
}

function openCreateInvoiceModal() {
    invoiceForm.reset();
    document.getElementById("invoice-amount").value = "0";
    document.getElementById("invoice-status").value = "En attente";
    editingInvoiceId = null;
    setInvoiceSubmitMode(false);
    openInvoiceModal();
}

function openEditInvoiceModal(invoiceId) {
    const invoice = invoices.find((item) => item.id === invoiceId);
    if (!invoice) {
        return;
    }

    invoiceForm.querySelector("#invoice-client").value = invoice.client;
    invoiceForm.querySelector("#invoice-date").value = invoice.invoiceDate;
    invoiceForm.querySelector("#invoice-due-date").value = invoice.dueDate;
    invoiceForm.querySelector("#invoice-number").value = invoice.invoiceNumber;
    invoiceForm.querySelector("#invoice-amount").value = String(invoice.amount);
    invoiceForm.querySelector("#invoice-status").value = invoice.status;

    editingInvoiceId = invoiceId;
    setInvoiceSubmitMode(true);
    openInvoiceModal();
}

function formatCurrency(amount) {
    const number = Number(amount) || 0;
    return `${number.toFixed(2)} FCFA`;
}

function computeStatus(invoice) {
    if (invoice.status === "Payée") {
        return "Payée";
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const dueDate = new Date(invoice.dueDate);
    dueDate.setHours(0, 0, 0, 0);

    if (!Number.isNaN(dueDate.getTime()) && dueDate < today) {
        return "En retard";
    }

    return "En attente";
}

function updateInvoiceCounters() {
    let paid = 0;
    let pending = 0;
    let overdue = 0;

    invoices.forEach((invoice) => {
        const amount = Number(invoice.amount) || 0;
        const status = computeStatus(invoice);

        if (status === "Payée") {
            paid += amount;
        } else if (status === "En attente") {
            pending += amount;
        } else {
            overdue += amount;
        }
    });

    paidTotal.textContent = formatCurrency(paid);
    pendingTotal.textContent = formatCurrency(pending);
    overdueTotal.textContent = formatCurrency(overdue);
    invoiceCount.textContent = String(invoices.length);
}

function buildInvoiceCard(invoice) {
    const status = computeStatus(invoice);
    const statusClass =
        status === "Payée"
            ? "status-actif"
            : status === "En attente"
            ? "status-prospect"
            : "status-inactif";

    const item = document.createElement("div");
    item.className = "invoice-item";
    item.innerHTML = `
        <div>
            <h4>${invoice.invoiceNumber}</h4>
            <p>Client: ${invoice.client}</p>
            <p>Facture: ${invoice.invoiceDate} • Échéance: ${invoice.dueDate}</p>
            <p>Montant: ${formatCurrency(invoice.amount)}</p>
        </div>
        <div class="item-actions">
            <span class="client-status ${statusClass}">${status}</span>
            <button type="button" class="btn-edit" data-edit-invoice-id="${invoice.id}">Modifier</button>
            <button type="button" class="btn-print" data-print-invoice-id="${invoice.id}">🖨️ Imprimer</button>
            <button type="button" class="btn-delete" data-invoice-id="${invoice.id}">Supprimer</button>
        </div>
    `;

    return item;
}

function renderInvoices() {
    const search = searchInvoiceInput.value.trim().toLowerCase();
    const selectedStatus = statusFilter.value;

    const filtered = invoices.filter((invoice) => {
        const status = computeStatus(invoice);
        const matchesSearch =
            invoice.client.toLowerCase().includes(search) ||
            invoice.invoiceNumber.toLowerCase().includes(search);
        const matchesStatus = selectedStatus === "Tous les statuts" || status === selectedStatus;

        return matchesSearch && matchesStatus;
    });

    invoicesList.innerHTML = "";

    if (!filtered.length) {
        invoicesEmpty.style.display = "block";
        invoicesEmpty.textContent =
            invoices.length === 0
                ? "Aucune facture enregistrée. Commencez par créer votre première facture."
                : "Aucune facture ne correspond aux filtres.";
        return;
    }

    invoicesEmpty.style.display = "none";
    filtered.forEach((invoice) => {
        invoicesList.appendChild(buildInvoiceCard(invoice));
    });
}

function addInvoice(event) {
    event.preventDefault();

    const data = new FormData(invoiceForm);
    const payload = {
        client: String(data.get("client") || "").trim(),
        invoiceDate: String(data.get("invoiceDate") || "").trim(),
        dueDate: String(data.get("dueDate") || "").trim(),
        invoiceNumber: String(data.get("invoiceNumber") || "").trim(),
        amount: Number(data.get("amount") || 0),
        status: String(data.get("status") || "En attente").trim()
    };

    if (editingInvoiceId) {
        const index = invoices.findIndex((invoice) => invoice.id === editingInvoiceId);
        if (index !== -1) {
            invoices[index] = { ...invoices[index], ...payload };
        }
    } else {
        invoices.unshift({
            id: `${Date.now()}-invoice-${Math.random()}`,
            ...payload
        });
    }

    saveInvoices();
    updateInvoiceCounters();
    renderInvoices();

    closeInvoiceModal();
}

function printInvoice(invoiceId) {
    const invoice = invoices.find((item) => item.id === invoiceId);
    if (!invoice) return;

    const printWindow = window.open("", "_blank");
    if (!printWindow) {
        alert("Le bloqueur de fenêtres publicitaires empêche l'impression. Veuillez autoriser les pop-ups pour ce site.");
        return;
    }

    printWindow.document.write(`
        <!DOCTYPE html>
        <html lang="fr">
        <head>
            <meta charset="UTF-8">
            <title>Facture - ${invoice.invoiceNumber}</title>
            <style>
                body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; padding: 40px; color: #333; line-height: 1.5; }
                .invoice-header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #2563eb; padding-bottom: 20px; margin-bottom: 30px; }
                .logo h1 { color: #2563eb; margin: 0; font-size: 24px; }
                .logo p { margin: 5px 0 0 0; color: #64748b; font-size: 14px; }
                .invoice-title { text-align: right; }
                .invoice-title h2 { margin: 0; color: #1e293b; }
                .details { display: grid; grid-template-columns: 1fr 1fr; gap: 40px; margin-bottom: 40px; }
                .details-box h3 { font-size: 16px; color: #64748b; margin-bottom: 10px; border-bottom: 1px solid #e2e8f0; padding-bottom: 5px; text-transform: uppercase; }
                .details-box p { margin: 5px 0; }
                .amount-total { margin-top: 50px; background: #f8fafc; padding: 30px; border-radius: 12px; text-align: right; border: 1px solid #e2e8f0; }
                .amount-total p { margin: 0; font-size: 14px; color: #64748b; font-weight: 600; text-transform: uppercase; }
                .amount-total h3 { margin: 10px 0 0 0; font-size: 32px; color: #1e293b; }
                .footer { margin-top: 100px; text-align: center; font-size: 12px; color: #94a3b8; border-top: 1px solid #e2e8f0; padding-top: 20px; }
                @media print {
                    @page { margin: 20mm; }
                    body { padding: 0; }
                    .amount-total { background: #f8fafc !important; -webkit-print-color-adjust: exact; }
                }
            </style>
        </head>
        <body>
            <div class="invoice-header">
                <div class="logo">
                    <h1>A-Z CONTROL</h1>
                    <p>Plateforme de Gestion Intégrée</p>
                </div>
                <div class="invoice-title">
                    <h2>FACTURE</h2>
                    <p>N° <strong>${invoice.invoiceNumber}</strong></p>
                </div>
            </div>
            <div class="details">
                <div class="details-box">
                    <h3>Client</h3>
                    <p><strong>${invoice.client}</strong></p>
                </div>
                <div class="details-box" style="text-align: right;">
                    <h3>Détails</h3>
                    <p>Date d'émission : <strong>${invoice.invoiceDate}</strong></p>
                    <p>Date d'échéance : <strong>${invoice.dueDate}</strong></p>
                    <p>Statut : <strong>${computeStatus(invoice)}</strong></p>
                </div>
            </div>
            <div class="amount-total">
                <p>Total à payer</p>
                <h3>${formatCurrency(invoice.amount)}</h3>
            </div>
            <div class="footer">
                <p>Merci pour votre règlement.</p>
                <p>© ${new Date().getFullYear()} A-Z CONTROL - Document généré automatiquement.</p>
            </div>
            <script>
                window.onload = function() {
                    window.print();
                    window.onafterprint = function() { window.close(); };
                };
            </script>
        </body>
        </html>
    `);
    printWindow.document.close();
}

function deleteInvoice(invoiceId) {
    const nextInvoices = invoices.filter((invoice) => invoice.id !== invoiceId);
    if (nextInvoices.length === invoices.length) {
        return;
    }

    invoices = nextInvoices;
    saveInvoices();
    updateInvoiceCounters();
    renderInvoices();
}

openInvoiceModalBtn.addEventListener("click", openCreateInvoiceModal);
closeInvoiceModalBtn.addEventListener("click", closeInvoiceModal);
invoiceModal.addEventListener("click", (event) => {
    if (event.target === invoiceModal) {
        closeInvoiceModal();
    }
});

document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !invoiceModal.classList.contains("hidden")) {
        closeInvoiceModal();
    }
});

invoiceForm.addEventListener("submit", addInvoice);
searchInvoiceInput.addEventListener("input", renderInvoices);
statusFilter.addEventListener("change", renderInvoices);
invoicesList.addEventListener("click", (event) => {
    const editButton = event.target.closest("[data-edit-invoice-id]");
    if (editButton) {
        openEditInvoiceModal(editButton.dataset.editInvoiceId);
        return;
    }

    const printButton = event.target.closest("[data-print-invoice-id]");
    if (printButton) {
        printInvoice(printButton.dataset.printInvoiceId);
        return;
    }

    const button = event.target.closest("[data-invoice-id]");
    if (!button) {
        return;
    }

    const { invoiceId } = button.dataset;
    if (window.confirm("Supprimer cette facture ?")) {
        deleteInvoice(invoiceId);
    }
});

setInvoiceSubmitMode(false);
updateInvoiceCounters();
renderInvoices();
