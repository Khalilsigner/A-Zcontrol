(function() {
    const USERS_KEY = "az3_db_users";
    const LOGS_KEY = "az3_db_logs";
    const SESSION_KEY = "az3_session";

    // Vérification de la session
    const session = JSON.parse(localStorage.getItem(SESSION_KEY) || "null");
    if (!session) {
        window.location.href = 'login.html';
        return;
    }

    // Vérification du rôle de l'utilisateur
    const users = JSON.parse(localStorage.getItem(USERS_KEY) || "[]");
    const currentUser = users.find(u => u.email === session.email);

    if (!currentUser || currentUser.role !== 'Administrateur') {
        alert("Accès refusé. Cette page est réservée aux administrateurs.");
        window.location.href = 'index.html';
        return;
    }

    const logsTableBody = document.getElementById('logs-table-body');

    function getLogs() {
        const data = localStorage.getItem(LOGS_KEY);
        return data ? JSON.parse(data) : [];
    }

    function renderLogs() {
        const logs = getLogs();
        logsTableBody.innerHTML = ''; // Vider le tableau

        if (logs.length === 0) {
            logsTableBody.innerHTML = '<tr><td colspan="3" class="empty">Aucun log de connexion enregistré.</td></tr>';
            return;
        }

        logs.forEach(log => {
            const connectionDate = new Date(log.timestamp).toLocaleString('fr-FR');
            const row = `
                <tr>
                    <td>${log.name}</td>
                    <td>${log.email}</td>
                    <td>${connectionDate}</td>
                </tr>
            `;
            logsTableBody.innerHTML += row;
        });
    }

    renderLogs();
})();