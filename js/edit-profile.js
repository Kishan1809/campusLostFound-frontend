document.addEventListener("DOMContentLoaded", () => {
    const user = safeGetUser();
    if (!user) {
        window.location.href = "login.html";
        return;
    }

    const fullNameEl = document.getElementById("fullName");
    const emailEl = document.getElementById("email");
    const phoneEl = document.getElementById("phone");
    const departmentEl = document.getElementById("department");
    const yearEl = document.getElementById("year");

    // Pre-fill
    if (fullNameEl) fullNameEl.value = user.fullName ?? "";
    if (emailEl) emailEl.value = user.email ?? "";
    if (phoneEl) phoneEl.value = user.phone ?? "";
    if (departmentEl) departmentEl.value = user.department ?? "";
    if (yearEl) yearEl.value = user.year ?? "";

    // Back/Cancel
    const backBtn = document.getElementById("backBtn");
    const cancelBtn = document.getElementById("cancelBtn");

    const goProfile = () => {
        window.location.href = "profile.html";
    };

    if (backBtn) backBtn.addEventListener("click", goProfile);
    if (cancelBtn) cancelBtn.addEventListener("click", goProfile);

    // Save
    const form = document.getElementById("editProfileForm");
    if (!form) return;

    form.addEventListener("submit", (e) => {
        e.preventDefault();

        const updatedUser = {
            ...(user || {}),
            fullName: fullNameEl ? fullNameEl.value.trim() : (user.fullName ?? ""),
            // Email is read-only in UI; keep existing
            email: user.email ?? "",
            phone: phoneEl ? phoneEl.value.trim() : (user.phone ?? ""),
            department: departmentEl ? departmentEl.value.trim() : (user.department ?? ""),
            year: yearEl ? yearEl.value.trim() : (user.year ?? ""),
        };

        localStorage.setItem("user", JSON.stringify(updatedUser));

        // Later: wire to PUT /api/users/profile
        // fetch(`${API}/users/profile`, { method: 'PUT', ... })

        window.location.href = "profile.html";
    });
});

function safeGetUser() {
    try {
        const raw = localStorage.getItem("user");
        if (!raw) return null;
        return JSON.parse(raw);
    } catch (e) {
        return null;
    }
}

