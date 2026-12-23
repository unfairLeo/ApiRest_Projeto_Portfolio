(() => {
  const loginGate = document.querySelector("#loginGate");
  const app = document.querySelector(".app");
  const errorMessage = document.querySelector("#loginError");
  const button = document.querySelector("#googleSignInButton");

  window.googleIdToken = sessionStorage.getItem("cobraGoogleIdToken");

  window.authFetch = (input, init = {}) => {
    if (!window.googleIdToken) {
      return Promise.reject(new Error("Entre com a conta Google autorizada."));
    }

    const headers = new Headers(init.headers);
    headers.set("Authorization", `Bearer ${window.googleIdToken}`);
    return fetch(input, { ...init, headers }).then(response => {
      if (response.status === 401) {
        sessionStorage.removeItem("cobraGoogleIdToken");
        window.location.reload();
      }
      return response;
    });
  };

  document.querySelector("#logoutButton").addEventListener("click", () => {
    sessionStorage.removeItem("cobraGoogleIdToken");
    window.googleIdToken = null;
    window.location.reload();
  });

  function showApp() {
    loginGate.hidden = true;
    app.hidden = false;
  }

  function showError(message) {
    errorMessage.textContent = message;
    errorMessage.hidden = false;
  }

  function loadGoogleIdentity() {
    return new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://accounts.google.com/gsi/client";
      script.async = true;
      script.onload = resolve;
      script.onerror = () => reject(new Error("Não foi possível carregar o login Google."));
      document.head.append(script);
    });
  }

  async function renderSignIn() {
    try {
      const configResponse = await fetch("/auth/config");
      const config = await configResponse.json();
      if (!configResponse.ok) {
        throw new Error(config.erro || "O login ainda não está configurado.");
      }

      await loadGoogleIdentity();
      window.google.accounts.id.initialize({
        client_id: config.clientId,
        callback: ({ credential }) => {
          if (!credential) {
            showError("O Google não retornou uma credencial válida.");
            return;
          }
          sessionStorage.setItem("cobraGoogleIdToken", credential);
          window.location.reload();
        }
      });
      window.google.accounts.id.renderButton(button, {
        type: "standard",
        theme: "outline",
        size: "large",
        text: "signin_with"
      });
    } catch (error) {
      showError(error instanceof Error ? error.message : "Não foi possível iniciar o login.");
    }
  }

  window.authReady = (async () => {
    if (window.googleIdToken) {
      try {
        const response = await window.authFetch("/auth/session");
        if (response.ok) {
          showApp();
          return;
        }
      } catch (error) {
        console.warn("Não foi possível restaurar a sessão Google:", error);
      }
      sessionStorage.removeItem("cobraGoogleIdToken");
      window.googleIdToken = null;
    }

    await renderSignIn();
  })();
})();
