(function() {
    const USERS_KEY = "az3_db_users";
    const SESSION_KEY = "az3_session";

    // Vérification de la session
    const session = JSON.parse(localStorage.getItem(SESSION_KEY) || "null");
    if (!session) {
        window.location.href = 'login.html';
        return;
    }

    let users = JSON.parse(localStorage.getItem(USERS_KEY) || "[]");
    const currentUser = users.find(u => u.email === session.email);

    // Vérification du rôle de l'utilisateur
    if (!currentUser || currentUser.role !== 'Administrateur') {
        alert("Accès refusé. Cette page est réservée aux administrateurs.");
        window.location.href = 'index.html';
        return;
    }

    const usersTableBody = document.getElementById('users-table-body');

    function parseDateFromId(id) {
        if (typeof id !== 'string') return null;
        const timestamp = id.split('-')[0];
        const date = new Date(parseInt(timestamp, 10));
        if (isNaN(date.getTime())) {
            return null;
        }
        return date.toLocaleDateString('fr-FR', { year: 'numeric', month: 'long', day: 'numeric' });
    }

    function updateUserRole(userId, newRole) {
        const userIndex = users.findIndex(u => u.id === userId);
        if (userIndex !== -1) {
            users[userIndex].role = newRole;
            localStorage.setItem(USERS_KEY, JSON.stringify(users));

            // Afficher un message de confirmation
            const saveStatusEl = document.querySelector(`.save-status[data-user-id="${userId}"]`);
            if (saveStatusEl) {
                saveStatusEl.textContent = '✅';
                setTimeout(() => { saveStatusEl.textContent = ''; }, 2000);
            }
        }
    }

    function renderUsers() {
        usersTableBody.innerHTML = ''; // Vider le tableau

        if (users.length === 0) {
            usersTableBody.innerHTML = '<tr><td colspan="5" class="empty">Aucun utilisateur enregistré.</td></tr>';
            return;
        }

        users.forEach(user => {
            const registrationDate = parseDateFromId(user.id) || 'Inconnue';
            const isCurrentUser = user.email === session.email;

            const row = `
                <tr>
                    <td>${user.name}</td>
                    <td>${user.email}</td>
                    <td>
                        <select class="role-selector" data-user-id="${user.id}" ${isCurrentUser ? 'disabled' : ''}>
                            <option value="Administrateur" ${user.role === 'Administrateur' ? 'selected' : ''}>Administrateur</option>
                            <option value="Utilisateur" ${user.role === 'Utilisateur' ? 'selected' : ''}>Utilisateur</option>
                        </select>
                    </td>
                    <td>${registrationDate}</td>
                    <td><span class="save-status" data-user-id="${user.id}"></span></td>
                </tr>
            `;
            usersTableBody.innerHTML += row;
        });

        // Ajouter les écouteurs d'événements après avoir créé les éléments
        document.querySelectorAll('.role-selector').forEach(selector => {
            selector.addEventListener('change', (e) => {
                const userId = e.target.dataset.userId;
                const newRole = e.target.value;
                updateUserRole(userId, newRole);
            });
        });
    }

    renderUsers();

})();