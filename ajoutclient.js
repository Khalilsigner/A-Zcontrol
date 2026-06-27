const STORAGE_KEY = "az3_clients";

const openModalBtn = document.getElementById("open-client-modal");
const closeModalBtn = document.getElementById("close-client-modal");
const modal = document.getElementById("client-modal");
const form = document.getElementById("client-form");

const clientsList = document.getElementById("clients-list");
const clientsEmpty = document.getElementById("clients-empty");
const activeCount = document.getElementById("active-count");
const prospectCount = document.getElementById("prospect-count");
const inactiveCount = document.getElementById("inactive-count");
const searchInput = document.getElementById("search-client");
const statusFilter = document.getElementById("status-filter");
const clientSubmitButton = form.querySelector("button[type='submit']");

let clients = loadClients();
clients = clients.map((client, index) => ({
    ...client,
    id: String(client.id || `${Date.now()}-client-${index}-${Math.random()}`)
}));
saveClients();
let editingClientId = null;

function loadClients() {
    try {
        const data = localStorage.getItem(STORAGE_KEY);
        return data ? JSON.parse(data) : [];
    } catch (error) {
        return [];
    }
}

function saveClients() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(clients));
}

function openModal() {
    modal.classList.remove("hidden");
}

function closeModal() {
    modal.classList.add("hidden");
    editingClientId = null;
    setClientSubmitMode(false);
}

function setClientSubmitMode(isEdit) {
    clientSubmitButton.textContent = isEdit ? "Mettre à jour le client" : "Ajouter le client";
}

function openCreateClientModal() {
    form.reset();
    form.querySelector("#client-status").value = "Prospect";
    editingClientId = null;
    setClientSubmitMode(false);
    openModal();
}

function openEditClientModal(clientId) {
    const client = clients.find((item) => item.id === clientId);
    if (!client) {
        return;
    }

    form.querySelector("#company-name").value = client.company;
    form.querySelector("#contact-name").value = client.contact;
    form.querySelector("#client-email").value = client.email;
    form.querySelector("#client-phone").value = client.phone;
    form.querySelector("#client-location").value = client.location;
    form.querySelector("#client-status").value = client.status;

    editingClientId = clientId;
    setClientSubmitMode(true);
    openModal();
}

function updateCounters() {
    const active = clients.filter((client) => client.status === "Actif").length;
    const prospects = clients.filter((client) => client.status === "Prospect").length;
    const inactive = clients.filter((client) => client.status === "Inactif").length;

    activeCount.textContent = String(active);
    prospectCount.textContent = String(prospects);
    inactiveCount.textContent = String(inactive);
}

function buildClientCard(client) {
    const card = document.createElement("div");
    card.className = "client-item";

    const statusClass =
        client.status === "Actif"
            ? "status-actif"
            : client.status === "Prospect"
            ? "status-prospect"
            : "status-inactif";

    card.innerHTML = `
        <div>
            <h4>${client.company}</h4>
            <p>${client.contact}</p>
            <p>${client.email} • ${client.phone}</p>
            <p>${client.location}</p>
        </div>
        <div class="item-actions">
            <span class="client-status ${statusClass}">${client.status}</span>
            <button type="button" class="btn-edit" data-edit-client-id="${client.id}">Modifier</button>
            <button type="button" class="btn-delete" data-client-id="${client.id}">Supprimer</button>
        </div>
    `;

    return card;
}

function renderClients() {
    const search = searchInput.value.trim().toLowerCase();
    const selectedStatus = statusFilter.value;

    const filteredClients = clients.filter((client) => {
        const matchesSearch =
            client.company.toLowerCase().includes(search) ||
            client.contact.toLowerCase().includes(search) ||
            client.email.toLowerCase().includes(search);

        const matchesStatus =
            selectedStatus === "Tous les statuts" || client.status === selectedStatus;

        return matchesSearch && matchesStatus;
    });

    clientsList.innerHTML = "";

    if (!filteredClients.length) {
        clientsEmpty.style.display = "block";
        clientsEmpty.textContent =
            clients.length === 0
                ? "Aucun client enregistré. Commencez par ajouter votre premier client."
                : "Aucun client ne correspond aux filtres.";
        return;
    }

    clientsEmpty.style.display = "none";
    filteredClients.forEach((client) => {
        clientsList.appendChild(buildClientCard(client));
    });
}

function addClient(event) {
    event.preventDefault();

    const formData = new FormData(form);
    const payload = {
        company: String(formData.get("company") || "").trim(),
        contact: String(formData.get("contact") || "").trim(),
        email: String(formData.get("email") || "").trim(),
        phone: String(formData.get("phone") || "").trim(),
        location: String(formData.get("location") || "").trim(),
        status: String(formData.get("status") || "Prospect").trim()
    };

    if (editingClientId) {
        const index = clients.findIndex((client) => client.id === editingClientId);
        if (index !== -1) {
            clients[index] = { ...clients[index], ...payload };
        }
    } else {
        clients.unshift({
            id: `${Date.now()}-client-${Math.random()}`,
            ...payload
        });
    }

    saveClients();
    updateCounters();
    renderClients();

    closeModal();
}

function deleteClient(clientId) {
    const nextClients = clients.filter((client) => client.id !== clientId);
    if (nextClients.length === clients.length) {
        return;
    }

    clients = nextClients;
    saveClients();
    updateCounters();
    renderClients();
}

openModalBtn.addEventListener("click", openCreateClientModal);
closeModalBtn.addEventListener("click", closeModal);
modal.addEventListener("click", (event) => {
    if (event.target === modal) {
        closeModal();
    }
});
form.addEventListener("submit", addClient);
searchInput.addEventListener("input", renderClients);
statusFilter.addEventListener("change", renderClients);
clientsList.addEventListener("click", (event) => {
    const editButton = event.target.closest("[data-edit-client-id]");
    if (editButton) {
        openEditClientModal(editButton.dataset.editClientId);
        return;
    }

    const button = event.target.closest("[data-client-id]");
    if (!button) {
        return;
    }

    const { clientId } = button.dataset;
    if (window.confirm("Supprimer ce client ?")) {
        deleteClient(clientId);
    }
});

document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !modal.classList.contains("hidden")) {
        closeModal();
    }
});

setClientSubmitMode(false);
updateCounters();
renderClients();
