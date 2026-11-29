(() => {
  const guestSaveKey = "sprinkleFeastSave";
  const welcome = document.getElementById("game-welcome");
  const guest = document.getElementById("welcome-guest");
  const googleButton = document.getElementById("welcome-google-button");
  const googleStatus = document.getElementById("welcome-google-status");

  let start;
  let started = false;
  window.GameStartup = {
    ready: new Promise(resolve => { start = resolve; }),
  };

  function play(saveKey) {
    if (started) return;
    started = true;
    welcome.close();
    start(saveKey);
  }

  guest.addEventListener("click", () => play(guestSaveKey));
  welcome.addEventListener("cancel", event => event.preventDefault());
  welcome.showModal();

  async function signIn({credential}) {
    if (started || !credential) return;
    googleStatus.textContent = "Signing in…";
    try {
      const response = await fetch("/api/google-sign-in", {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({credential}),
        signal: AbortSignal.timeout(8000),
      });
      if (!response.ok) throw new Error("Google verification failed");
      const {playerId} = await response.json();
      if (!/^[a-f0-9]{64}$/.test(playerId)) throw new Error("Invalid profile");
      if (started) return;

      const saveKey = `${guestSaveKey}:google:${playerId}`;
      if (localStorage.getItem(saveKey) === null) {
        const guestSave = localStorage.getItem(guestSaveKey);
        // Keep the guest save as-is, and create the account's local save only once.
        if (guestSave) localStorage.setItem(saveKey, guestSave);
      }
      play(saveKey);
    } catch {
      googleStatus.textContent = "Google sign-in failed. Try again or play as a guest.";
    }
  }

  async function showGoogleButton() {
    try {
      const response = await fetch("/api/google-sign-in", {signal: AbortSignal.timeout(5000)});
      if (!response.ok) throw new Error("Google configuration unavailable");
      const {clientId} = await response.json();
      if (!clientId) throw new Error("Google client ID unavailable");
      if (started) return;
      const script = document.createElement("script");
      script.src = "https://accounts.google.com/gsi/client";
      await new Promise((resolve, reject) => {
        script.onload = resolve;
        script.onerror = reject;
        document.head.appendChild(script);
      });
      if (started) return;
      google.accounts.id.initialize({client_id: clientId, callback: signIn, use_fedcm_for_button: true});
      googleButton.replaceChildren();
      google.accounts.id.renderButton(googleButton, {
        type: "standard", theme: "outline", size: "large", text: "signin_with",
        width: Math.round(googleButton.getBoundingClientRect().width),
      });
      googleStatus.textContent = "";
      document.getElementById("welcome-google-help").hidden = false;
    } catch {
      if (!started) googleStatus.textContent = "Google sign-in is unavailable right now.";
    }
  }

  showGoogleButton();
})();
