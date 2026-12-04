let currentRole = "user";   // "user" | "admin"
let isRegisterMode = false; // false = Login | true = Sign Up

// Redirect immediately if already signed in
(function checkExistingSession() {
    try {
        const existingUser = JSON.parse(localStorage.getItem("furni_current_user"));
        if (existingUser && existingUser.email) {
            window.location.href = existingUser.role === "admin" ? "admin.html" : "index.html";
        }
    } catch {
        localStorage.removeItem("furni_current_user");
    }
})();

function setRole(role) {
    currentRole = role;

    document.querySelectorAll(".role-btn").forEach(btn => {
        btn.classList.toggle("active", btn.dataset.role === role);
    });

    if (role === "admin" && isRegisterMode) {
        isRegisterMode = false;
    }

    resetPasswordVisibility();
    updateAuthUI();
    clearAlert();
}

function toggleAuthMode() {
    if (currentRole === "admin") return;
    isRegisterMode = !isRegisterMode;
    resetPasswordVisibility();
    updateAuthUI();
    clearAlert();
}

function fillDemo(role) {
    setRole(role);
    isRegisterMode = false;
    updateAuthUI();
    clearAlert();

    if (role === "admin") {
        document.getElementById("authEmail").value = "admin@furnimetrics.com";
        document.getElementById("authPassword").value = "admin123";
    } else {
        document.getElementById("authEmail").value = "customer@furnimetrics.com";
        document.getElementById("authPassword").value = "customer123";
    }
}

function updateAuthUI() {
    const subtitle = document.getElementById("authSubtitle");
    const title = document.getElementById("authTitle");
    const desc = document.getElementById("authDesc");
    const nameGroup = document.getElementById("nameGroup");
    const nameInput = document.getElementById("authName");
    const submitBtn = document.getElementById("authSubmitBtn");
    const switchFooter = document.getElementById("authSwitchFooter");
    const emailInput = document.getElementById("authEmail");
    const passInput = document.getElementById("authPassword");

    if (currentRole === "admin") {
        subtitle.textContent = "ADMINISTRATION PORTAL";
        title.innerHTML = "Admin <em>access.</em>";
        desc.textContent = "Sign in to manage inventory, orders, and store metrics.";
        nameGroup.style.display = "none";
        nameInput.required = false;
        submitBtn.textContent = "Sign In as Admin →";
        switchFooter.style.display = "none";
        emailInput.placeholder = "admin@furnimetrics.com";
        passInput.autocomplete = "current-password";
        return;
    }

    switchFooter.style.display = "block";
    emailInput.placeholder = "you@example.com";

    if (isRegisterMode) {
        subtitle.textContent = "NEW ACCOUNT";
        title.innerHTML = "Join <em>FurniMetrics.</em>";
        desc.textContent = "Create an account to save your wishlist and checkout faster.";
        nameGroup.style.display = "block";
        nameInput.required = true;
        passInput.autocomplete = "new-password";
        submitBtn.textContent = "Create Customer Account →";
        switchFooter.innerHTML = `Already have an account? <button type="button" onclick="toggleAuthMode()">Sign In</button>`;
    } else {
        subtitle.textContent = "CUSTOMER PORTAL";
        title.innerHTML = "Welcome <em>back.</em>";
        desc.textContent = "Sign in to track your orders and saved furniture.";
        nameGroup.style.display = "none";
        nameInput.required = false;
        passInput.autocomplete = "current-password";
        submitBtn.textContent = "Sign In as Customer →";
        switchFooter.innerHTML = `Don't have an account? <button type="button" onclick="toggleAuthMode()">Create Account</button>`;
    }
}

function togglePassword() {
    const passInput = document.getElementById("authPassword");
    const toggleBtn = document.getElementById("togglePassBtn");
    if (passInput.type === "password") {
        passInput.type = "text";
        toggleBtn.textContent = "HIDE";
    } else {
        passInput.type = "password";
        toggleBtn.textContent = "SHOW";
    }
}

function resetPasswordVisibility() {
    const passInput = document.getElementById("authPassword");
    const toggleBtn = document.getElementById("togglePassBtn");
    if (passInput) passInput.type = "password";
    if (toggleBtn) toggleBtn.textContent = "SHOW";
}

function showAlert(message, type = "error") {
    const alertBox = document.getElementById("authAlert");
    alertBox.textContent = message;
    alertBox.className = `auth-alert ${type}`;
}

function clearAlert() {
    const alertBox = document.getElementById("authAlert");
    alertBox.textContent = "";
    alertBox.className = "auth-alert";
}

async function handleAuthSubmit(event) {
    event.preventDefault();
    clearAlert();

    const submitBtn = document.getElementById("authSubmitBtn");
    const name = document.getElementById("authName").value.trim();
    const email = document.getElementById("authEmail").value.trim().toLowerCase();
    const password = document.getElementById("authPassword").value;

    if (isRegisterMode && !name) {
        showAlert("Please enter your full name.");
        return;
    }

    if (password.length < 6) {
        showAlert("Password must be at least 6 characters.");
        return;
    }

    submitBtn.disabled = true;

    const endpoint = isRegisterMode ? "/api/register" : "/api/login";
    const payload = isRegisterMode
        ? { name, email, password, role: "user" }
        : { email, password, role: currentRole };

    try {
        const response = await fetch(endpoint, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
        });

        const data = await response.json();

        if (!response.ok) {
            submitBtn.disabled = false;
            showAlert(data.message || "Invalid email or password.");
            return;
        }

        saveSessionAndRedirect(data.user);
    } catch {
        submitBtn.disabled = false;
        handleLocalDemoAuth({ name, email, password, role: currentRole });
    }
}

function handleLocalDemoAuth({ name, email, password, role }) {
    const users = JSON.parse(localStorage.getItem("furni_users")) || [];

    if (role === "admin") {
        if (email === "admin@furnimetrics.com" && password === "admin123") {
            saveSessionAndRedirect({
                id: "USR-ADMIN",
                name: "Store Admin",
                email,
                role: "admin"
            });
        } else {
            showAlert("Invalid admin credentials. Use admin@furnimetrics.com / admin123");
        }
        return;
    }

    if (isRegisterMode) {
        if (users.some(u => u.email === email)) {
            showAlert("An account with this email already exists.");
            return;
        }
        const newUser = {
            id: "USR-" + Date.now().toString().slice(-6),
            name,
            email,
            password,
            role: "user"
        };
        users.push(newUser);
        localStorage.setItem("furni_users", JSON.stringify(users));
        saveSessionAndRedirect({ id: newUser.id, name, email, role: "user" });
        return;
    }

    // Built-in demo customer account
    if (email === "customer@furnimetrics.com" && password === "customer123") {
        saveSessionAndRedirect({
            id: "USR-DEMO",
            name: "Juan Dela Cruz",
            email,
            role: "user"
        });
        return;
    }

    const existing = users.find(u => u.email === email);
    if (!existing) {
        showAlert("No account found with this email. Click 'Create Account' below to sign up.");
        return;
    }

    if (existing.password !== password) {
        showAlert("Incorrect password for this account.");
        return;
    }

    saveSessionAndRedirect({
        id: existing.id || "USR-LOCAL",
        name: existing.name,
        email: existing.email,
        role: "user"
    });
}

function saveSessionAndRedirect(user) {
    localStorage.setItem("furni_current_user", JSON.stringify(user));
    showAlert(`Welcome, ${user.name}! Redirecting...`, "success");

    setTimeout(() => {
        window.location.href = user.role === "admin" ? "admin.html" : "index.html";
    }, 600);
}