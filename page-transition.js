(function () {
    const isLoginPage = window.location.pathname.endsWith("login.html");
    const session = localStorage.getItem("az3_session");

    if (!session && !isLoginPage) {
        window.location.href = "login.html";
        return;
    }

    // Appliquer le thème utilisateur et gérer l'interface
    if (session) {
        const userData = JSON.parse(session);

        // Gestion centralisée des informations utilisateur et déconnexion
        const updateUserInfoUI = () => {
            const displayName = document.getElementById("display-user-name");
            const displayRole = document.getElementById("display-user-role");
            const headerAvatar = document.getElementById("header-avatar");
            const logoutBtn = document.getElementById("logout-btn");
            const dbLink = document.querySelector('a[href="database.html"]');
            const logsLink = document.querySelector('a[href="logs.html"]');

            // Cacher le lien "Base de données" si l'utilisateur n'est pas admin
            if (dbLink && userData.role !== 'Administrateur') {
                dbLink.parentElement.style.display = 'none';
            }
            // Cacher le lien "Logs" si l'utilisateur n'est pas admin
            if (logsLink && userData.role !== 'Administrateur') {
                logsLink.parentElement.style.display = 'none';
            }

            if (displayName && userData.name) displayName.textContent = userData.name;
            if (displayRole) displayRole.textContent = userData.role || "Utilisateur";
            if (headerAvatar && userData.avatar) headerAvatar.style.backgroundImage = `url(${userData.avatar})`;
            if (logoutBtn) logoutBtn.onclick = () => {
                localStorage.removeItem("az3_session");
                window.location.href = "login.html";
            };
        };
        if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", updateUserInfoUI);
        else updateUserInfoUI();
    }

    function isInternalNavigableLink(anchor) {
        const href = anchor.getAttribute("href");
        if (!href) {
            return false;
        }
        if (href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:") || href.startsWith("javascript:")) {
            return false;
        }
        if (anchor.target && anchor.target !== "_self") {
            return false;
        }

        try {
            const url = new URL(href, window.location.href);
            return url.origin === window.location.origin;
        } catch (error) {
            return false;
        }
    }

    function onLinkClick(event) {
        if (event.defaultPrevented || event.button !== 0) {
            return;
        }
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
            return;
        }

        const anchor = event.currentTarget;
        if (!isInternalNavigableLink(anchor)) {
            return;
        }

        const url = new URL(anchor.getAttribute("href"), window.location.href);
        if (url.href === window.location.href) {
            return;
        }

        event.preventDefault();
        document.body.classList.add("page-leaving");

        window.setTimeout(() => {
            window.location.href = url.href;
        }, 220);
    }

    function setupPageTransition() {
        const anchors = document.querySelectorAll("a[href]");
        anchors.forEach((anchor) => {
            anchor.addEventListener("click", onLinkClick);
        });
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", setupPageTransition);
    } else {
        setupPageTransition();
    }
})();
