const RH_STORAGE_KEY = "az3_employees";

const openEmployeeModalBtn = document.getElementById("open-employee-modal");
const closeEmployeeModalBtn = document.getElementById("close-employee-modal");
const employeeModal = document.getElementById("employee-modal");
const employeeForm = document.getElementById("employee-form");

const employeesList = document.getElementById("employees-list");
const employeesEmpty = document.getElementById("employees-empty");
const searchEmployeeInput = document.getElementById("search-employee");
const departmentFilter = document.getElementById("department-filter");

const totalCount = document.getElementById("employee-total-count");
const leaveCount = document.getElementById("employee-leave-count");
const hoursCount = document.getElementById("employee-hours-count");
const newMonthCount = document.getElementById("employee-new-month-count");
const employeeSubmitButton = employeeForm.querySelector("button[type='submit']");

let employees = loadEmployees();
employees = employees.map((employee, index) => ({
    ...employee,
    id: String(employee.id || `${Date.now()}-employee-${index}-${Math.random()}`)
}));
saveEmployees();
let editingEmployeeId = null;

function loadEmployees() {
    try {
        const data = localStorage.getItem(RH_STORAGE_KEY);
        return data ? JSON.parse(data) : [];
    } catch (error) {
        return [];
    }
}

function saveEmployees() {
    localStorage.setItem(RH_STORAGE_KEY, JSON.stringify(employees));
}

function openEmployeeModal() {
    employeeModal.classList.remove("hidden");
}

function closeEmployeeModal() {
    employeeModal.classList.add("hidden");
    editingEmployeeId = null;
    setEmployeeSubmitMode(false);
}

function setEmployeeSubmitMode(isEdit) {
    employeeSubmitButton.textContent = isEdit ? "Mettre à jour l'employé" : "Ajouter l'employé";
}

function openCreateEmployeeModal() {
    employeeForm.reset();
    editingEmployeeId = null;
    setEmployeeSubmitMode(false);
    openEmployeeModal();
}

function openEditEmployeeModal(employeeId) {
    const employee = employees.find((item) => item.id === employeeId);
    if (!employee) {
        return;
    }

    employeeForm.querySelector("#employee-name").value = employee.fullName;
    employeeForm.querySelector("#employee-job").value = employee.jobTitle;
    employeeForm.querySelector("#employee-department").value = employee.department;
    employeeForm.querySelector("#employee-contract").value = employee.contractType;
    employeeForm.querySelector("#employee-entry-date").value = employee.entryDate;

    editingEmployeeId = employeeId;
    setEmployeeSubmitMode(true);
    openEmployeeModal();
}

function isCurrentMonth(dateValue) {
    if (!dateValue) {
        return false;
    }

    const date = new Date(dateValue);
    if (Number.isNaN(date.getTime())) {
        return false;
    }

    const now = new Date();
    return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
}

function updateRhCounters() {
    const totalEmployees = employees.length;
    const onLeaveEmployees = employees.filter((employee) => employee.contractType === "Congé").length;
    const totalHours = totalEmployees * 160;
    const currentMonthNew = employees.filter((employee) => isCurrentMonth(employee.entryDate)).length;

    totalCount.textContent = String(totalEmployees);
    leaveCount.textContent = String(onLeaveEmployees);
    hoursCount.textContent = String(totalHours);
    newMonthCount.textContent = String(currentMonthNew);
}

function buildEmployeeCard(employee) {
    const item = document.createElement("div");
    item.className = "employee-item";

    item.innerHTML = `
        <div>
            <h4>${employee.fullName}</h4>
            <p>${employee.jobTitle}</p>
            <p>${employee.department} • ${employee.contractType}</p>
            <p>Entrée: ${employee.entryDate}</p>
        </div>
        <div class="item-actions">
            <button type="button" class="btn-edit" data-edit-employee-id="${employee.id}">Modifier</button>
            <button type="button" class="btn-delete" data-employee-id="${employee.id}">Supprimer</button>
        </div>
    `;

    return item;
}

function renderEmployees() {
    const search = searchEmployeeInput.value.trim().toLowerCase();
    const selectedDepartment = departmentFilter.value;

    const filteredEmployees = employees.filter((employee) => {
        const matchesSearch =
            employee.fullName.toLowerCase().includes(search) ||
            employee.jobTitle.toLowerCase().includes(search);

        const matchesDepartment =
            selectedDepartment === "Tous les départements" || employee.department === selectedDepartment;

        return matchesSearch && matchesDepartment;
    });

    employeesList.innerHTML = "";

    if (!filteredEmployees.length) {
        employeesEmpty.style.display = "block";
        employeesEmpty.textContent =
            employees.length === 0
                ? "Aucun employé enregistré."
                : "Aucun employé ne correspond aux filtres.";
        return;
    }

    employeesEmpty.style.display = "none";
    filteredEmployees.forEach((employee) => {
        employeesList.appendChild(buildEmployeeCard(employee));
    });
}

function addEmployee(event) {
    event.preventDefault();

    const formData = new FormData(employeeForm);
    const payload = {
        fullName: String(formData.get("fullName") || "").trim(),
        jobTitle: String(formData.get("jobTitle") || "").trim(),
        department: String(formData.get("department") || "").trim(),
        contractType: String(formData.get("contractType") || "").trim(),
        entryDate: String(formData.get("entryDate") || "").trim()
    };

    if (editingEmployeeId) {
        const index = employees.findIndex((employee) => employee.id === editingEmployeeId);
        if (index !== -1) {
            employees[index] = { ...employees[index], ...payload };
        }
    } else {
        employees.unshift({
            id: `${Date.now()}-employee-${Math.random()}`,
            ...payload
        });
    }

    saveEmployees();
    updateRhCounters();
    renderEmployees();

    closeEmployeeModal();
}

function deleteEmployee(employeeId) {
    const nextEmployees = employees.filter((employee) => employee.id !== employeeId);
    if (nextEmployees.length === employees.length) {
        return;
    }

    employees = nextEmployees;
    saveEmployees();
    updateRhCounters();
    renderEmployees();
}

openEmployeeModalBtn.addEventListener("click", openCreateEmployeeModal);
closeEmployeeModalBtn.addEventListener("click", closeEmployeeModal);
employeeModal.addEventListener("click", (event) => {
    if (event.target === employeeModal) {
        closeEmployeeModal();
    }
});

document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !employeeModal.classList.contains("hidden")) {
        closeEmployeeModal();
    }
});

employeeForm.addEventListener("submit", addEmployee);
searchEmployeeInput.addEventListener("input", renderEmployees);
departmentFilter.addEventListener("change", renderEmployees);
employeesList.addEventListener("click", (event) => {
    const editButton = event.target.closest("[data-edit-employee-id]");
    if (editButton) {
        openEditEmployeeModal(editButton.dataset.editEmployeeId);
        return;
    }

    const button = event.target.closest("[data-employee-id]");
    if (!button) {
        return;
    }

    const { employeeId } = button.dataset;
    if (window.confirm("Supprimer cet employé ?")) {
        deleteEmployee(employeeId);
    }
});

setEmployeeSubmitMode(false);
updateRhCounters();
renderEmployees();
