document.addEventListener('DOMContentLoaded', function() {
    const SESSION_KEY = "az3_session";

    function readSession() {
        const rawSession = localStorage.getItem(SESSION_KEY);
        if (!rawSession) {
            return null;
        }

        try {
            const parsedSession = JSON.parse(rawSession);
            return parsedSession && typeof parsedSession === 'object' ? parsedSession : null;
        } catch (error) {
            localStorage.removeItem(SESSION_KEY);
            return null;
        }
    }

    const session = readSession();
    if (!session) {
        window.location.href = 'login.html';
        return;
    }

    const profileForm = document.getElementById('profile-form');
    const nameInput = document.getElementById('profile-name');
    const emailInput = document.getElementById('profile-email');
    const passwordInput = document.getElementById('profile-password');
    const avatarInput = document.getElementById('avatar-input');
    const avatarDisplay = document.getElementById('profile-avatar-display');
    const msgEl = document.getElementById('profile-msg');
    const submitBtn = profileForm?.querySelector('button[type="submit"]');

    if (!profileForm || !nameInput || !emailInput || !passwordInput || !avatarInput || !avatarDisplay || !msgEl || !submitBtn) {
        console.error("Impossible d'initialiser le profil : un element du formulaire est introuvable.");
        return;
    }

    // Charger les données actuelles
    nameInput.value = session.name || '';
    emailInput.value = session.email || '';
    if (session.avatar) {
        avatarDisplay.style.backgroundImage = `url(${session.avatar})`;
    }

    avatarInput.addEventListener('change', function(e) {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = function(event) {
                avatarDisplay.style.backgroundImage = `url(${event.target.result})`;
            };
            reader.readAsDataURL(file);
        }
    });

    profileForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        submitBtn.disabled = true;
        submitBtn.textContent = "Enregistrement...";

        const formData = new FormData();
        formData.append('name', nameInput.value.trim());
        if (passwordInput.value) {
            formData.append('password', passwordInput.value);
        }
        if (avatarInput.files[0]) {
            formData.append('avatar', avatarInput.files[0]);
        }

        try {
            const response = await fetch('modifier_profil.php', { // Assurons-nous que c'est le bon script
                method: 'POST',
                body: formData
            });
            const result = await response.json();

            if (result.success) {
                const updatedUser = result.user && typeof result.user === 'object'
                    ? result.user
                    : {
                        ...session,
                        name: nameInput.value.trim(),
                    };

                // 1. Mettre à jour la session dans le localStorage
                localStorage.setItem(SESSION_KEY, JSON.stringify(updatedUser));

                // 2. Mettre à jour l'avatar dans l'en-tête (si la page en a un)
                const headerAvatar = document.getElementById("header-avatar");
                if (headerAvatar && updatedUser.avatar) {
                    headerAvatar.style.backgroundImage = `url(${updatedUser.avatar})`;
                }
                const displayName = document.getElementById("display-user-name");
                if (displayName && updatedUser.name) {
                    displayName.textContent = updatedUser.name;
                }

                // 3. Afficher le message de succès
                showMessage(result.message || "Profil mis a jour avec succes !", "green");
                // Nous n'avons plus besoin de recharger la page !
                // setTimeout(() => window.location.reload(), 1500);
            } else {
                showMessage(result.message || "La mise a jour du profil a echoue.", "red");
            }
        } catch (error) {
            console.error("Erreur lors de la mise à jour:", error);
            showMessage("Une erreur réseau est survenue.", "red");
        } finally {
            submitBtn.disabled = false;
            submitBtn.textContent = "Enregistrer les modifications";
        }
    });

    function showMessage(text, color) {
        msgEl.textContent = text;
        msgEl.style.color = color === "green" ? "#16a34a" : "#dc2626";
        msgEl.style.display = "block";
    }
});
