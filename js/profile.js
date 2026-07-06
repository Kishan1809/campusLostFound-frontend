document.addEventListener("DOMContentLoaded", async () => {
    const user = safeGetUser();
    const token = localStorage.getItem("token");

    if (!token || !user) {
        window.location.href = "login.html";
        return;
    }

    // Edit Profile navigation
    const editProfileBtn = document.getElementById("editProfileBtn");
    if (editProfileBtn) {
        editProfileBtn.addEventListener("click", () => {
            window.location.href = "edit-profile.html";
        });
    }

    // Header fields
    const fullName = user.fullName ?? "";
    const email = user.email ?? "";
    const phone = user.phone ?? "";
    const department = user.department ?? "";
    const year = user.year ?? "";

    setText("profileFullName", fullName || "--");
    setText("profileDepartment", department || "--");

    // Card fields
    setText("infoFullName", fullName || "--");
    setText("infoEmail", email || "--");
    setText("infoPhone", phone || "--");
    setText("infoDepartment", department || "--");
    setText("infoYear", year || "--");

    // Avatar
    const imgEl = document.getElementById("profileImage");
    const initialsEl = document.getElementById("profileInitials");

    const profileImage = user.profileImage ?? "";
    if (profileImage) {
        if (imgEl) {
            imgEl.src = profileImage;
            imgEl.style.display = "block";
        }
        if (initialsEl) initialsEl.style.display = "none";
    } else {
        const initials = computeInitials(fullName);
        if (initialsEl) {
            initialsEl.textContent = initials;
            initialsEl.style.display = "flex";
        }
        if (imgEl) imgEl.style.display = "none";
    }

    // Lost / Found counts (fresh fetch every time page opens)
    await refreshReportCounts({ token, user });

    // Help & Support
    const helpBtn = document.querySelector(".action-help");
    if (helpBtn) {
        helpBtn.addEventListener("click", () => {
            window.location.href = "help.html";
        });
    }


    // Logout
    const logoutBtn = document.getElementById("logoutBtn");
    if (logoutBtn) {
        logoutBtn.addEventListener("click", () => {
            localStorage.removeItem("token");
            localStorage.removeItem("user");
            window.location.href = "login.html";
        });
    }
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

function setText(id, value) {
    const el = document.getElementById(id);
    if (!el) return;
    el.textContent = value;
}

function computeInitials(name) {
    const clean = (name || "").trim();
    if (!clean) return "?";

    const parts = clean.split(/\s+/).filter(Boolean);
    if (parts.length === 1) {
        return parts[0].slice(0, 2).toUpperCase();
    }

    const first = parts[0][0] || "";
    const last = parts[parts.length - 1][0] || "";
    return (first + last).toUpperCase();
}

async function refreshReportCounts({ token, user }) {
    const API_URL = "https://campuslostfound-backend-hnq3.onrender.com";

    const userId = user?._id || user?.id;
    if (!userId) return;

    try {
        // Fetch all reports then filter client-side by type + owner.
        // No caching: runs every time profile page loads.
        const resp = await fetch(`${API_URL}/items`, {
            method: "GET",
            headers: {
                Authorization: `Bearer ${token}`,
            },
        });

        if (!resp.ok) return;
        const data = await resp.json();

        const items = Array.isArray(data?.items) ? data.items : [];
        const lost = items.filter((it) => {
            const reportedById = it?.reportedBy?._id || it?.reportedBy?.id || it?.reportedBy;
            return String(reportedById) === String(userId) && it?.type === "Lost";
        }).length;

        const found = items.filter((it) => {
            const reportedById = it?.reportedBy?._id || it?.reportedBy?.id || it?.reportedBy;
            return String(reportedById) === String(userId) && it?.type === "Found";
        }).length;

        setText("lostCount", lost);
        setText("foundCount", found);
    } catch (e) {
        // Keep UI unchanged if fetch fails.
    }
}





