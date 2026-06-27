﻿const PROJECT_STORAGE_KEY = "az3_projects";

const openProjectModalBtn = document.getElementById("open-project-modal");
const closeProjectModalBtn = document.getElementById("close-project-modal");
const projectModal = document.getElementById("project-modal");
const projectForm = document.getElementById("project-form");

const projectsList = document.getElementById("projects-list");
const projectsEmpty = document.getElementById("projects-empty");
const searchProjectInput = document.getElementById("search-project");
const projectStatusFilter = document.getElementById("project-status-filter");

const projectsActiveCount = document.getElementById("projects-active-count");
const projectsDoneCount = document.getElementById("projects-done-count");
const projectsBudgetTotal = document.getElementById("projects-budget-total");
const projectsSpentTotal = document.getElementById("projects-spent-total");
const projectSubmitButton = projectForm.querySelector("button[type='submit']");

let projects = loadProjects();
projects = projects.map((project, index) => ({
    ...project,
    id: String(project.id || `${Date.now()}-project-${index}-${Math.random()}`),
    spent: Number(project.spent) || 0,
    budget: Number(project.budget) || 0
}));
saveProjects();
let editingProjectId = null;

function loadProjects() {
    try {
        const data = localStorage.getItem(PROJECT_STORAGE_KEY);
        return data ? JSON.parse(data) : [];
    } catch (error) {
        return [];
    }
}

function saveProjects() {
    localStorage.setItem(PROJECT_STORAGE_KEY, JSON.stringify(projects));
}

function openProjectModal() {
    projectModal.classList.remove("hidden");
}

function closeProjectModal() {
    projectModal.classList.add("hidden");
    editingProjectId = null;
    setProjectSubmitMode(false);
}

function setProjectSubmitMode(isEdit) {
    projectSubmitButton.textContent = isEdit ? "Mettre à jour le projet" : "Créer le projet";
}

function openCreateProjectModal() {
    projectForm.reset();
    document.getElementById("project-budget").value = "0";
    document.getElementById("project-status").value = "Actif";
    editingProjectId = null;
    setProjectSubmitMode(false);
    openProjectModal();
}

function openEditProjectModal(projectId) {
    const project = projects.find((item) => item.id === projectId);
    if (!project) {
        return;
    }

    projectForm.querySelector("#project-name").value = project.name;
    projectForm.querySelector("#project-client").value = project.client;
    projectForm.querySelector("#project-description").value = project.description;
    projectForm.querySelector("#project-start-date").value = project.startDate;
    projectForm.querySelector("#project-end-date").value = project.endDate;
    projectForm.querySelector("#project-budget").value = String(project.budget);
    projectForm.querySelector("#project-status").value = project.status;

    editingProjectId = projectId;
    setProjectSubmitMode(true);
    openProjectModal();
}

function formatCurrency(value) {
    const amount = Number(value) || 0;
    return `${amount.toFixed(2)} FCFA`;
}

function updateProjectCounters() {
    const activeCount = projects.filter((project) => project.status === "Actif").length;
    const doneCount = projects.filter((project) => project.status === "Terminé").length;
    const budgetTotal = projects.reduce((sum, project) => sum + project.budget, 0);
    const spentTotal = projects.reduce((sum, project) => sum + project.spent, 0);

    projectsActiveCount.textContent = String(activeCount);
    projectsDoneCount.textContent = String(doneCount);
    projectsBudgetTotal.textContent = formatCurrency(budgetTotal);
    projectsSpentTotal.textContent = formatCurrency(spentTotal);
}

function buildProjectCard(project) {
    const statusClass =
        project.status === "Actif"
            ? "status-actif"
            : project.status === "En attente"
            ? "status-prospect"
            : "status-inactif";

    const item = document.createElement("div");
    item.className = "project-item";
    item.innerHTML = `
        <div>
            <h4>${project.name}</h4>
            <p>Client: ${project.client}</p>
            <p>${project.description}</p>
            <p>Début: ${project.startDate} • Fin prévue: ${project.endDate}</p>
            <p>Budget: ${formatCurrency(project.budget)} • Dépensé: ${formatCurrency(project.spent)}</p>
        </div>
        <div class="item-actions">
            <span class="client-status ${statusClass}">${project.status}</span>
            <button type="button" class="btn-edit" data-edit-project-id="${project.id}">Modifier</button>
            <button type="button" class="btn-print" data-print-project-id="${project.id}">🖨️ Imprimer</button>
            <button type="button" class="btn-delete" data-project-id="${project.id}">Supprimer</button>
        </div>
    `;

    return item;
}

function renderProjects() {
    const search = searchProjectInput.value.trim().toLowerCase();
    const selectedStatus = projectStatusFilter.value;

    const filteredProjects = projects.filter((project) => {
        const matchesSearch =
            project.name.toLowerCase().includes(search) ||
            project.client.toLowerCase().includes(search);
        const matchesStatus =
            selectedStatus === "Tous les statuts" || project.status === selectedStatus;

        return matchesSearch && matchesStatus;
    });

    projectsList.innerHTML = "";

    if (!filteredProjects.length) {
        projectsEmpty.style.display = "block";
        projectsEmpty.textContent =
            projects.length === 0
                ? "Aucun projet enregistré."
                : "Aucun projet ne correspond aux filtres.";
        return;
    }

    projectsEmpty.style.display = "none";
    filteredProjects.forEach((project) => {
        projectsList.appendChild(buildProjectCard(project));
    });
}

function addProject(event) {
    event.preventDefault();

    const formData = new FormData(projectForm);
    const budget = Number(formData.get("budget") || 0);

    const payload = {
        name: String(formData.get("name") || "").trim(),
        client: String(formData.get("client") || "").trim(),
        description: String(formData.get("description") || "").trim(),
        startDate: String(formData.get("startDate") || "").trim(),
        endDate: String(formData.get("endDate") || "").trim(),
        budget,
        status: String(formData.get("status") || "Actif").trim(),
        spent: 0
    };

    if (editingProjectId) {
        const index = projects.findIndex((project) => project.id === editingProjectId);
        if (index !== -1) {
            projects[index] = { ...projects[index], ...payload, spent: projects[index].spent };
        }
    } else {
        projects.unshift({
            id: `${Date.now()}-project-${Math.random()}`,
            ...payload
        });
    }

    saveProjects();
    updateProjectCounters();
    renderProjects();

    closeProjectModal();
}

function printProject(projectId) {
    const project = projects.find((item) => item.id === projectId);
    if (!project) return;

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
            <title>Projet - ${project.name}</title>
            <style>
                body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; padding: 40px; color: #333; line-height: 1.5; }
                .project-header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #2563eb; padding-bottom: 20px; margin-bottom: 30px; }
                .logo h1 { color: #2563eb; margin: 0; font-size: 24px; }
                .logo p { margin: 5px 0 0 0; color: #64748b; font-size: 14px; }
                .project-title { text-align: right; }
                .project-title h2 { margin: 0; color: #1e293b; }
                .details { display: grid; grid-template-columns: 1fr 1fr; gap: 40px; margin-bottom: 40px; }
                .details-box h3 { font-size: 16px; color: #64748b; margin-bottom: 10px; border-bottom: 1px solid #e2e8f0; padding-bottom: 5px; text-transform: uppercase; }
                .details-box p { margin: 5px 0; }
                .financials { margin-top: 50px; background: #f8fafc; padding: 30px; border-radius: 12px; border: 1px solid #e2e8f0; }
                .financials-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
                .financial-item p { margin: 0; font-size: 14px; color: #64748b; font-weight: 600; text-transform: uppercase; }
                .financial-item h3 { margin: 10px 0 0 0; font-size: 24px; color: #1e293b; }
                .footer { margin-top: 100px; text-align: center; font-size: 12px; color: #94a3b8; border-top: 1px solid #e2e8f0; padding-top: 20px; }
                @media print {
                    @page { margin: 20mm; }
                    body { padding: 0; }
                    .financials { background: #f8fafc !important; -webkit-print-color-adjust: exact; }
                }
            </style>
        </head>
        <body>
            <div class="project-header">
                <div class="logo">
                    <h1>A-Z CONTROL</h1>
                    <p>Plateforme de Gestion Intégrée</p>
                </div>
                <div class="project-title">
                    <h2>DÉTAILS DU PROJET</h2>
                    <p>Projet : <strong>${project.name}</strong></p>
                </div>
            </div>
            <div class="details">
                <div class="details-box">
                    <h3>Client & Description</h3>
                    <p>Client : <strong>${project.client}</strong></p>
                    <p>Description : ${project.description}</p>
                </div>
                <div class="details-box" style="text-align: right;">
                    <h3>Planning & Statut</h3>
                    <p>Date de début : <strong>${project.startDate}</strong></p>
                    <p>Fin prévue : <strong>${project.endDate}</strong></p>
                    <p>Statut : <strong>${project.status}</strong></p>
                </div>
            </div>
            <div class="financials">
                <div class="financials-grid">
                    <div class="financial-item">
                        <p>Budget total</p>
                        <h3>${formatCurrency(project.budget)}</h3>
                    </div>
                    <div class="financial-item" style="text-align: right;">
                        <p>Total dépensé</p>
                        <h3>${formatCurrency(project.spent)}</h3>
                    </div>
                </div>
            </div>
            <div class="footer">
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

function deleteProject(projectId) {
    const nextProjects = projects.filter((project) => project.id !== projectId);
    if (nextProjects.length === projects.length) {
        return;
    }

    projects = nextProjects;
    saveProjects();
    updateProjectCounters();
    renderProjects();
}

openProjectModalBtn.addEventListener("click", openCreateProjectModal);
closeProjectModalBtn.addEventListener("click", closeProjectModal);
projectModal.addEventListener("click", (event) => {
    if (event.target === projectModal) {
        closeProjectModal();
    }
});

document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !projectModal.classList.contains("hidden")) {
        closeProjectModal();
    }
});

projectForm.addEventListener("submit", addProject);
searchProjectInput.addEventListener("input", renderProjects);
projectStatusFilter.addEventListener("change", renderProjects);
projectsList.addEventListener("click", (event) => {
    const editButton = event.target.closest("[data-edit-project-id]");
    if (editButton) {
        openEditProjectModal(editButton.dataset.editProjectId);
        return;
    }

    const printButton = event.target.closest("[data-print-project-id]");
    if (printButton) {
        printProject(printButton.dataset.printProjectId);
        return;
    }

    const button = event.target.closest("[data-project-id]");
    if (!button) {
        return;
    }

    const { projectId } = button.dataset;
    if (window.confirm("Supprimer ce projet ?")) {
        deleteProject(projectId);
    }
});

setProjectSubmitMode(false);
updateProjectCounters();
renderProjects();
