const dialog = document.getElementById("login-dialog");
const loginView = dialog.querySelector("[data-login-view]"), registerView = dialog.querySelector("[data-register-view]");
const loginForm = document.getElementById("login-form"), registerForm = document.getElementById("register-form"), loginError = dialog.querySelector("[data-login-error]");
let dialogReturnFocus = null;

const isVisibleFocusTarget = (element) => {
  if (
    !element
    || element.disabled
    || element.closest("[hidden], .hidden")
    || (element.closest("details:not([open])") && !element.matches("summary"))
  ) {
    return false;
  }

  const styles = getComputedStyle(element);
  return styles.display !== "none"
    && styles.visibility !== "hidden"
    && element.getClientRects().length > 0;
};

// Перемикає форми входу та реєстрації.
function setMode(mode) {
  const registering = mode === "register";
  loginView.classList.toggle("hidden", registering);
  registerView.classList.toggle("hidden", !registering);
  dialog.setAttribute("aria-labelledby", registering ? "register-title" : "login-title");
  loginError.classList.add("hidden"); loginError.classList.remove("flex");
  if (dialog.open) (registering ? registerForm : loginForm).querySelector("input").focus();
}

// Оновлює інтерфейс після зміни стану авторизації.
function updateAuth(session) {
  document.querySelectorAll("[data-open-login]").forEach((button) => {
    const userView = button.parentElement.querySelector("[data-user-view]");
    button.classList.toggle("hidden", Boolean(session));
    button.classList.toggle("flex", !session);
    if (userView) {
      userView.classList.toggle("hidden", !session);
      userView.classList.toggle("flex", Boolean(session));
      if (session) userView.querySelector("[data-user-name]").textContent = `${session.firstName} ${session.lastName.charAt(0)}.`;
    }
  });
  window.dispatchEvent(new Event("cz-auth-change"));
}

document.querySelectorAll("[data-open-login]").forEach((button) => button.addEventListener("click", () => {
  const menu = button.closest("details");
  dialogReturnFocus = menu?.open ? menu.querySelector("summary") : button;
  menu?.removeAttribute("open");
  setMode("login");
  dialog.showModal();
  loginForm.querySelector("input").focus();
}));
dialog.querySelector("[data-close-login]").addEventListener("click", () => dialog.close());
dialog.addEventListener("click", (event) => { if (event.target === dialog) dialog.close(); });
dialog.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && dialog.open) {
    event.preventDefault();
    dialog.close();
  }
});
dialog.addEventListener("close", () => {
  const fallbackTargets = [
    document.querySelector("header details > summary"),
    document.querySelector("header [data-user-view] [data-user-name]"),
    document.querySelector("header [data-open-login]"),
  ];
  const target = [dialogReturnFocus, ...fallbackTargets].find(isVisibleFocusTarget);
  dialogReturnFocus = null;
  target?.focus();
});
dialog.querySelector("[data-show-register]").addEventListener("click", () => setMode("register"));
dialog.querySelector("[data-show-login]").addEventListener("click", () => setMode("login"));

// Перевіряє обліковий запис і створює сесію входу.
loginForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const account = JSON.parse(localStorage.getItem("cz_account") || "null");
  if (!account || account.phone !== loginForm.elements.phone.value) {
    loginError.classList.remove("hidden");
    loginError.classList.add("flex");
    return;
  }
  localStorage.setItem("cz_session", JSON.stringify(account));
  updateAuth(account);
  dialog.close();
});

// Зберігає новий обліковий запис і створює його сесію.
registerForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const account = {
    firstName: registerForm.elements.firstName.value.trim(),
    lastName: registerForm.elements.lastName.value.trim(),
    phone: registerForm.elements.phone.value
  };
  localStorage.setItem("cz_account", JSON.stringify(account));
  localStorage.setItem("cz_session", JSON.stringify(account));
  updateAuth(account);
  dialog.close();
});

// Завершує поточну сесію користувача.
document.querySelectorAll("[data-logout]").forEach((button) => button.addEventListener("click", () => {
  localStorage.removeItem("cz_session");
  updateAuth(null);
}));
updateAuth(JSON.parse(localStorage.getItem("cz_session") || "null"));
