console.log("HOME JS LOADED");
//const BASE_URL = "https://campuslostfound-backend-hnq3.onrender.com/api";
//const UPLOADS_BASE_URL = "https://campuslostfound-backend-hnq3.onrender.com";
const BASE_URL = window.API;
const UPLOADS_BASE_URL = window.UPLOADS;
const PLACEHOLDER_IMAGE_URL = "images/no-image.png";

let cachedReports = [];
let activeTypeFilter = "";
let activeCategoryFilter = "";
let activeSearchQuery = "";

document.addEventListener("DOMContentLoaded", async () => {
    await loadRecentReportsOnce();
    initSingleActiveCards();
    attachFilterListeners();
});

function initSingleActiveCards() {
    // Categories group (single-select)
    const categoriesGrid = document.querySelector(".category-grid");
    if (categoriesGrid) {
        initSingleSelectGroup({
            container: categoriesGrid,
            itemSelector: ".category-item"
        });
    }

    // Lost / Found group (single-select)
    const statsGrid = document.querySelector(".stats-grid");
    if (statsGrid) {
        initSingleSelectGroup({
            container: statsGrid,
            itemSelector: ".stat-card"
        });
    }
}

function attachFilterListeners() {
    const searchInput = document.querySelector(".search-box input");
    if (searchInput) {
        searchInput.addEventListener("input", (event) => {
            activeSearchQuery = String(event.target.value || "").trim().toLowerCase();
            renderFilteredReports();
        });
    }

    const statsGrid = document.querySelector('.stats-grid');
    if (statsGrid) {
        statsGrid.addEventListener('click', () => {
            activeTypeFilter = getSelectedTypeFilter();
            renderFilteredReports();
        });
    }

    const categoriesGrid = document.querySelector('.category-grid');
    if (categoriesGrid) {
        categoriesGrid.addEventListener('click', () => {
            activeCategoryFilter = getSelectedCategoryFilter();
            renderFilteredReports();
        });
    }
}

function getSelectedTypeFilter() {
    const activeCard = document.querySelector(".stats-grid .stat-card.active");
    if (!activeCard) return "";

    const text = String(activeCard.textContent || "").toLowerCase();
    if (text.includes("lost")) return "Lost";
    if (text.includes("found")) return "Found";
    return "";
}

function getSelectedCategoryFilter() {
    const activeCard = document.querySelector(".category-grid .category-item.active");
    if (!activeCard) return "";

    const label = activeCard.querySelector("span");
    if (!label) return "";

    return String(label.textContent || "").trim();
}

function renderFilteredReports() {
    const reportsContainer = document.getElementById("recentReports");
    if (!reportsContainer) return;

    const filteredReports = cachedReports.filter((item) => {
        const type = String(item?.type || "").trim();
        const category = String(item?.category || "").trim();
        const searchValue = String(item?.title || "") + " " + String(item?.description || "") + " " + String(item?.location || "") + " " + String(item?.category || "");

        const matchesType = !activeTypeFilter || type.toLowerCase() === activeTypeFilter.toLowerCase();
        const matchesCategory = !activeCategoryFilter || category.toLowerCase() === activeCategoryFilter.toLowerCase();
        const matchesSearch = !activeSearchQuery || searchValue.toLowerCase().includes(activeSearchQuery);

        return matchesType && matchesCategory && matchesSearch;
    });

    renderReportsToContainer(filteredReports, reportsContainer);
}

function initSingleSelectGroup({ container, itemSelector }) {
    const items = Array.from(container.querySelectorAll(itemSelector));

    // If nothing to wire, bail early.
    if (!items.length) return;

    items.forEach((item) => {
        item.setAttribute("role", "button");
        item.setAttribute("tabindex", "0");
    });

    container.addEventListener("click", (e) => {
        const clicked = e.target.closest(itemSelector);
        if (!clicked || !container.contains(clicked)) return;

        toggleActiveItem({ container, itemSelector, activeItem: clicked });
    });

    // Keyboard accessibility (doesn't change layout)
    container.addEventListener("keydown", (e) => {
        if (e.key !== "Enter" && e.key !== " ") return;
        const focused = e.target.closest(itemSelector);
        if (!focused || !container.contains(focused)) return;

        e.preventDefault();
        toggleActiveItem({ container, itemSelector, activeItem: focused });
    });
}

function toggleActiveItem({ container, itemSelector, activeItem }) {
    const activeClass = "active";

    // If already active, keep selected.
    if (activeItem.classList.contains(activeClass)) return;

    const items = Array.from(container.querySelectorAll(itemSelector));
    items.forEach((el) => {
        el.classList.remove(activeClass);
    });

    activeItem.classList.add(activeClass);
}

function truncateToTwoLines(text) {
    // Keep HTML structure/style intact by using CSS-like truncation through JS wrapper.
    // We rely on existing CSS truncation if present elsewhere; otherwise this is still safe.
    const value = (text ?? "").toString().trim();
    return value;
}

function renderEmptyState(reportsContainer) {
    // Uses existing design language from home.css
    reportsContainer.innerHTML = `
        <div class="empty-state">
            <span class="material-icons-outlined">inventory_2</span>
            <h3>No reports available</h3>
            <p>Check back later for new lost and found reports.</p>
        </div>
    `;
}

function safeText(value) {
    if (value === null || value === undefined) return "";
    return String(value);
}

function renderReportsToContainer(reports, reportsContainer) {
    reportsContainer.innerHTML = "";

    if (!reports.length) {
        renderEmptyState(reportsContainer);
        return;
    }

    reports.forEach((item) => {
        renderReportCard(item, reportsContainer);
    });
}

function renderReportCard(item, reportsContainer) {
    // Normalize stored image path so we never produce /uploads/uploads/... or double slashes.
    // item.image can be: filename.jpg OR uploads/filename.jpg OR /uploads/filename.jpg
    const normalizeItemImage = (img) => {
        if (!img) return "";
        const s = String(img).trim();
        if (!s) return "";

        // Remove leading slashes
        const withoutLeadingSlashes = s.replace(/^\/+/, "");

        // If it already starts with uploads/, keep only the tail filename.
        const uploadsPrefix = "uploads/";
        if (withoutLeadingSlashes.toLowerCase().startsWith(uploadsPrefix)) {
            return `${UPLOADS_BASE_URL}/${withoutLeadingSlashes.slice(uploadsPrefix.length)}`;
        }

        // Otherwise treat it as a filename or Windows absolute path — take the basename
        // Split on both forward and back slashes and take last segment
        const parts = withoutLeadingSlashes.split(/[/\\\\]+/);
        const filename = parts[parts.length - 1] || withoutLeadingSlashes;
        return `${UPLOADS_BASE_URL}/${filename}`;
    };

    const imageUrl = item?.image ? normalizeItemImage(item.image) : PLACEHOLDER_IMAGE_URL;

    // Normalize item data for downstream button logic
    // Required fields (frontend): itemId, ownerId, ownerName
    const itemId = item?._id || "";
    const reportedBy = item?.reportedBy;
    const ownerId = String(reportedBy?._id || reportedBy || "");
    const ownerName = reportedBy?.fullName || "";

    const fullName = ownerName;

    const type = item?.type || "Unknown";
    const typeClass = type.toLowerCase() === "lost" ? "type-lost" : "type-found";

    const dateText = item?.date ? new Date(item.date).toLocaleDateString() : "";
    const description = truncateToTwoLines(item?.description);

    const card = document.createElement("div");
    card.className = "report-item";
    card.setAttribute("role", "button");
    card.setAttribute("tabindex", "0");
    card.onclick = () => (window.location.href = `report.html?id=${encodeURIComponent(item?._id || "")}`);

    // Reuse existing markup/classes already styled in home.css
    // (We only inject action buttons into existing card markup.)
    const token = localStorage.getItem("token");
    let loggedInUserId = null;
    if (token) {
        try {
            const payloadB64 = token.split(".")[1];
            const payloadJson = atob(payloadB64.replace(/-/g, "+").replace(/_/g, "/"));
            const payload = JSON.parse(decodeURIComponent(escape(payloadJson)));
            loggedInUserId = String(payload?.id || payload?._id || "");
        } catch (e) {
            loggedInUserId = null;
        }
    }

    const isOwner = loggedInUserId && String(ownerId) === String(loggedInUserId);


    const actionButtonMarkup = `
        <button type="button" class="report-action report-chat" aria-label="Chat about report" title="Chat">💬 Chat</button>
        ${isOwner ? `<button type="button" class="report-action report-delete" aria-label="Delete report" title="Delete">🗑 Delete</button>` : ""}
    `;


    card.innerHTML = `
        <img src="${imageUrl}" class="report-image" alt="${safeText(item?.title || "Report image")}" onerror="this.src='${PLACEHOLDER_IMAGE_URL}'" />

        <div class="report-body">
            <div class="report-header">
                <h3 class="report-title">${safeText(item?.title || "Untitled")}</h3>

                <span class="status ${item?.status ? `status-${String(item.status).toLowerCase()}` : "status-open"}"> ${safeText(item?.status || "Open")} </span>
            </div>

            <div class="report-info">
                <div class="info-row">
                    <span class="material-icons-outlined">label</span>
                    <span>${safeText(item?.category || "")}</span>
                </div>

                <div class="info-row">
                    <span class="material-icons-outlined">location_on</span>
                    <span>${safeText(item?.location || "No location")}</span>
                </div>

                <div class="info-row">
                    <span class="material-icons-outlined">event</span>
                    <span>${dateText}</span>
                </div>
            </div>

            <p class="report-description" style="display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;">${safeText(description)}</p>

            <div class="report-footer">
                <div class="owner">
                    <div class="owner-avatar">${(fullName || "").trim().slice(0, 2).toUpperCase()}</div>
                    <span class="owner-name">${fullName ? safeText(fullName) : "Reported by"}</span>
                </div>

                <span class="type ${typeClass}">${safeText(type)}</span>

                <div class="report-actions">${actionButtonMarkup}</div>
            </div>
        </div>
    `;

    const deleteBtn = card.querySelector('.report-delete');
    if (deleteBtn) {
        deleteBtn.addEventListener('click', async (e) => {
            e.stopPropagation();
            e.preventDefault();

            const confirmed = window.confirm('Are you sure you want to delete this report?');
            if (!confirmed) return;

            const token = localStorage.getItem('token');
            if (!token) {
                alert('Please login first.');
                return;
            }

            const deleteItemId = itemId || (item?._id || '');
            try {
                const resp = await fetch(`${BASE_URL}/items/${encodeURIComponent(deleteItemId)}`, {
                    method: 'DELETE',
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                });
                const data = await resp.json();
                if (!resp.ok || data?.success === false) {
                    alert(data?.message || 'Failed to delete report.');
                    return;
                }

                // Remove card immediately (no reload)
                card.remove();
                cachedReports = cachedReports.filter((report) => String(report?._id) !== String(deleteItemId));
                renderFilteredReports();
            } catch (err) {
                console.error('DELETE /api/items failed:', err);
                alert('Unable to connect to the server.');
            }
        });
    }

    const chatBtn = card.querySelector('.report-chat');
    if (chatBtn) {
        chatBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            e.preventDefault();

            const itemId = item?._id || '';
            // Pass report id to chat.html
            window.location.href = `chat.html?reportId=${encodeURIComponent(itemId)}`;
        });
    };


    reportsContainer.appendChild(card);
}

async function loadRecentReportsOnce() {
    const reportsContainer = document.getElementById("recentReports");
    if (!reportsContainer) return;

    try {
        reportsContainer.innerHTML = "";

        const response = await fetch(`${BASE_URL}/items`);
        const data = await response.json();
        console.log("HOME API RESPONSE:", data);
        console.log("RECENT REPORTS CONTAINER:", document.querySelector("#recentReports"));

        if (!response.ok) {
            throw new Error(`GET /items failed: ${response.status}`);
        }

        if (!data || data.success === false || !Array.isArray(data.items)) {
            throw new Error("Invalid API response");
        }

        cachedReports = [...data.items]
            .slice()
            .sort((a, b) => {
                const da = a?.date ? new Date(a.date).getTime() : 0;
                const db = b?.date ? new Date(b.date).getTime() : 0;
                return db - da;
            });

        console.log("ITEMS TO RENDER (cachedReports):", cachedReports);

        if (!cachedReports.length) {
            renderEmptyState(reportsContainer);
            return;
        }

        renderFilteredReports();
    } catch (error) {
        console.error("Failed to load recent reports:", error);

        // Required error handling text
        reportsContainer.innerHTML = `
            <div class="empty-state">
                <span class="material-icons-outlined">error_outline</span>
                <h3>Unable to load reports</h3>
                <p>Please try again later.</p>
            </div>
        `;
    }
}
