(function() {
    const SESSION_KEY = "az3_session";
    const authForm = document.getElementById('auth-form');
    const btnLoginView = document.getElementById('btn-login-view');
    const btnSignupView = document.getElementById('btn-signup-view');
    const nameField = document.getElementById('name-field');
    const authSubtitle = document.getElementById('auth-subtitle');
    const submitBtn = document.getElementById('submit-btn');
    const authError = document.getElementById('auth-error');
    let isLoginMode = true;

    btnLoginView.addEventListener('click', () => {
        isLoginMode = true;
        btnLoginView.classList.add('active');
        btnSignupView.classList.remove('active');
        nameField.style.display = 'none';
        authSubtitle.textContent = "Bienvenue ! Connectez-vous à votre espace.";
        submitBtn.textContent = "Se connecter";
        authError.style.display = 'none';
    });

    btnSignupView.addEventListener('click', () => {
        isLoginMode = false;
        btnSignupView.classList.add('active');
        btnLoginView.classList.remove('active');
        nameField.style.display = 'block';
        authSubtitle.textContent = "Créez votre compte A-Z CONTROL.";
        submitBtn.textContent = "S'inscrire";
        authError.style.display = 'none';
    });

    authForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        authError.style.display = 'none';

        const email = document.getElementById('user-email').value.trim();
        const password = document.getElementById('user-password').value;
        const name = document.getElementById('user-name').value.trim();
        
        submitBtn.disabled = true;
        submitBtn.textContent = 'Chargement...';

        try {
            if (isLoginMode) {
                // Logique de connexion avec le serveur
                const response = await fetch('login.php', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ email, password })
                });
                const result = await response.json();
    
                if (result.success) {
                    // La session est gérée côté serveur. On peut stocker les infos user pour l'UI.
                    localStorage.setItem(SESSION_KEY, JSON.stringify(result.user));
                    window.location.href = 'index.html';
                } else {
                    showError(result.message);
                }
            } else {
                // Logique d'inscription avec le serveur
                const response = await fetch('register.php', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ name, email, password })
                });
                const result = await response.json();
    
                if (result.success) {
                    alert(result.message);
                    btnLoginView.click(); // Revenir à la vue de connexion
                } else {
                    showError(result.message);
                }
            }
        } catch (error) {
            console.error('Erreur lors de l\'authentification:', error);
            showError('Impossible de contacter le serveur. Veuillez vérifier votre connexion.');
        } finally {
            submitBtn.disabled = false;
            submitBtn.textContent = isLoginMode ? 'Se connecter' : "S'inscrire";
        }
    });

    function showError(msg) {
        authError.textContent = msg;
        authError.style.display = 'block';
    }
})();