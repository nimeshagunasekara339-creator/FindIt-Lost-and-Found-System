
/* =================================
   FINDIT - LOST & FOUND SYSTEM
================================= */

const STORAGE = {
    users: "findit_users",
    items: "findit_items",
    claims: "findit_claims",
    session: "findit_session"
};

const $ = selector => document.querySelector(selector);

const read = (key, fallback = []) => {
    try {
        return JSON.parse(localStorage.getItem(key)) ?? fallback;
    } catch {
        return fallback;
    }
};

const write = (key, value) => {
    localStorage.setItem(key, JSON.stringify(value));
};

let users = read(STORAGE.users);
let items = read(STORAGE.items);
let claims = read(STORAGE.claims);
let session = read(STORAGE.session, null);

let authMode = "login";
let pendingImage = "";

/* ADMIN ACCOUNT */

const adminAccount = {
    id: "demo-admin",
    name: "FindIt Admin",
    email: "admin@findit.demo",
    password: "admin123",
    role: "admin",
    institution: "Demo Institution"
};

/* CURRENT USER */

function currentUser() {

    if (!session) return null;

    if (session.role === "admin") {
        return adminAccount;
    }

    return users.find(user => user.id === session.id);
}

/* SAVE DATA */

function saveAll() {

    write(STORAGE.users, users);
    write(STORAGE.items, items);
    write(STORAGE.claims, claims);
    write(STORAGE.session, session);
}

/* SECURITY: ESCAPE DISPLAYED TEXT */

function escapeHTML(value = "") {

    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    }[char]));
}

/* UNIQUE ID */

function generateID() {

    return Date.now().toString(36) +
        Math.random().toString(36).slice(2, 7);
}

/* NOTIFICATION */

function toast(message) {

    const element = $("#toast");

    element.textContent = message;
    element.classList.add("show");

    clearTimeout(toast.timer);

    toast.timer = setTimeout(() => {
        element.classList.remove("show");
    }, 2800);
}

/* NAVIGATION */

function showView(name) {

    const user = currentUser();

    if (name === "dashboard" && !user) {
        openAuth("login");
        toast("Please login first.");
        return;
    }

    if (name === "report" && !user) {
        openAuth("login");
        toast("Login before submitting a report.");
        return;
    }

    if (name === "admin" && user?.role !== "admin") {
        openAuth("login");
        toast("Admin access is required.");
        return;
    }

    document.querySelectorAll(".view").forEach(view => {
        view.classList.add("hidden");
    });

    const target = $("#" + name + "View");

    if (target) {
        target.classList.remove("hidden");
    }

    document.querySelectorAll("[data-view].nav-link").forEach(link => {
        link.classList.toggle(
            "active",
            link.dataset.view === name
        );
    });

    $("#navMenu").classList.remove("open");

    if (name === "browse") renderItems();
    if (name === "dashboard") renderDashboard();
    if (name === "admin") renderAdmin();

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });
}

/* NAVBAR UPDATE */

function updateNavigation() {

    const user = currentUser();

    $("#loginBtn").classList.toggle("hidden", !!user);
    $("#registerBtn").classList.toggle("hidden", !!user);
    $("#logoutBtn").classList.toggle("hidden", !user);

    document.querySelectorAll(".auth-only").forEach(element => {
        element.classList.toggle("hidden", !user);
    });

    document.querySelectorAll(".admin-only").forEach(element => {
        element.classList.toggle(
            "hidden",
            user?.role !== "admin"
        );
    });

    updateHomeStats();
}

/* HOME STATISTICS */

function updateHomeStats() {

    $("#homeTotal").textContent = items.length;

    $("#homeFound").textContent = items.filter(item =>
        item.type === "Found" &&
        item.status === "Approved"
    ).length;

    $("#homeReturned").textContent = items.filter(item =>
        item.status === "Returned"
    ).length;
}

/* AUTHENTICATION */

function openAuth(mode) {

    authMode = mode;

    $("#authError").textContent = "";
    $("#authForm").reset();

    const register = mode === "register";

    $("#authTitle").textContent = register
        ? "Create Your Account"
        : "Login to FindIt";

    $("#authSubtitle").textContent = register
        ? "Join your institution community."
        : "Access your account.";

    $("#nameField").classList.toggle("hidden", !register);

    $("#institutionField").classList.toggle(
        "hidden",
        !register
    );

    $("#authForm").elements.name.required = register;
    $("#authForm").elements.institution.required = register;

    $("#authSubmit").textContent = register
        ? "Create Account"
        : "Login";

    $("#switchAuthText").innerHTML = register
        ? 'Already registered? <button id="switchAuth" type="button">Login</button>'
        : 'New to FindIt? <button id="switchAuth" type="button">Create Account</button>';

    $("#authModal").classList.remove("hidden");

    $("#switchAuth").addEventListener("click", () => {
        openAuth(register ? "login" : "register");
    });
}

function closeAuth() {

    $("#authModal").classList.add("hidden");
}

/* LOGIN AND REGISTER */

function handleAuth(event) {

    event.preventDefault();

    const form = new FormData(event.currentTarget);

    const email = String(form.get("email"))
        .trim()
        .toLowerCase();

    const password = String(form.get("password"));

    if (authMode === "register") {

        const name = String(form.get("name")).trim();
        const institution = String(form.get("institution")).trim();

        if (users.some(user => user.email === email)) {

            $("#authError").textContent =
                "This email is already registered.";

            return;
        }

        const user = {
            id: generateID(),
            name,
            email,
            password,
            role: "user",
            institution
        };

        users.push(user);

        session = {
            id: user.id,
            role: "user"
        };

        saveAll();

        closeAuth();
        updateNavigation();

        toast("Account created successfully!");

        showView("dashboard");

    } else {

        if (
            email === adminAccount.email &&
            password === adminAccount.password
        ) {

            session = {
                id: adminAccount.id,
                role: "admin"
            };

        } else {

            const user = users.find(user =>
                user.email === email &&
                user.password === password
            );

            if (!user) {

                $("#authError").textContent =
                    "Incorrect email or password.";

                return;
            }

            session = {
                id: user.id,
                role: "user"
            };
        }

        saveAll();

        closeAuth();
        updateNavigation();

        toast("Welcome back!");

        showView(
            session.role === "admin"
                ? "admin"
                : "dashboard"
        );
    }
}

/* ITEM ICONS */

function getItemIcon(category) {

    const icons = {
        Electronics: "📱",
        Documents: "📄",
        Bags: "🎒",
        Clothing: "👕",
        Accessories: "⌚",
        Keys: "🔑",
        Other: "📦"
    };

    return icons[category] || "📦";
}

/* ITEM CARD */

function reportCard(item) {

    const image = item.image
        ? `<img src="${item.image}" alt="${escapeHTML(item.title)}">`
        : getItemIcon(item.category);

    return `
        <article class="item-card">

            <div class="item-image">
                ${image}
            </div>

            <div class="item-content">

                <div class="item-top">

                    <span class="pill ${item.type.toLowerCase()}">
                        ${escapeHTML(item.type)}
                    </span>

                    <span class="pill ${item.status.toLowerCase()}">
                        ${escapeHTML(item.status)}
                    </span>

                </div>

                <h3>${escapeHTML(item.title)}</h3>

                <p>${escapeHTML(item.description)}</p>

                <div class="item-meta">

                    <span>
                        📍 ${escapeHTML(item.location)}
                        · ${escapeHTML(item.institutionName)}
                    </span>

                    <span>
                        ${escapeHTML(item.category)}
                        · ${escapeHTML(item.institution)}
                    </span>

                    <span>
                        📅 ${escapeHTML(item.date)}
                    </span>

                </div>

                <div class="item-footer">

                    <small>
                        By ${escapeHTML(item.reporterName)}
                    </small>

                    ${
                        item.type === "Found" &&
                        item.status === "Approved" &&
                        currentUser()?.id !== item.userId
                        ? `<button class="text-btn"
                            data-claim="${item.id}">
                            Claim Item →
                           </button>`
                        : ""
                    }

                </div>

            </div>

        </article>
    `;
}

/* SEARCH AND FILTER */

function renderItems() {

    const query = $("#searchInput").value
        .trim()
        .toLowerCase();

    const type = $("#typeFilter").value;
    const category = $("#categoryFilter").value;
    const institution = $("#institutionFilter").value;

    const visible = items.filter(item => {

        return (
            item.status === "Approved" &&

            (type === "all" || item.type === type) &&

            (category === "all" ||
                item.category === category) &&

            (institution === "all" ||
                item.institution === institution) &&

            (
                item.title +
                " " +
                item.description +
                " " +
                item.location +
                " " +
                item.institutionName
            ).toLowerCase().includes(query)
        );

    }).sort((a, b) =>
        b.createdAt.localeCompare(a.createdAt)
    );

    $("#itemsGrid").innerHTML =
        visible.map(reportCard).join("");

    $("#resultsCount").textContent =
        `${visible.length} Reports`;

    $("#emptyItems").classList.toggle(
        "hidden",
        visible.length !== 0
    );

    $("#itemsGrid").classList.toggle(
        "hidden",
        visible.length === 0
    );
}

/* TABLE HELPERS */

function statusPill(status) {

    return `
        <span class="pill ${status.toLowerCase()}">
            ${escapeHTML(status)}
        </span>
    `;
}

function tableHTML(headers, rows) {

    if (!rows.length) {

        return `
            <table class="data-table">
                <tbody>
                    <tr>
                        <td class="empty-table">
                            Nothing to show yet.
                        </td>
                    </tr>
                </tbody>
            </table>
        `;
    }

    return `
        <table class="data-table">

            <thead>
                <tr>
                    ${headers.map(header =>
                        `<th>${header}</th>`
                    ).join("")}
                </tr>
            </thead>

            <tbody>
                ${rows.map(row => `
                    <tr>
                        ${row.map(cell =>
                            `<td>${cell}</td>`
                        ).join("")}
                    </tr>
                `).join("")}
            </tbody>

        </table>
    `;
}

/* USER DASHBOARD */

function renderDashboard() {

    const user = currentUser();

    if (!user) return;

    const mine = items.filter(item =>
        item.userId === user.id
    );

    const myClaims = claims.filter(claim =>
        claim.userId === user.id
    );

    $("#welcomeName").textContent = user.name;

    $("#myReportsCount").textContent = mine.length;

    $("#myPendingCount").textContent =
        mine.filter(item => item.status === "Pending").length;

    $("#myClaimsCount").textContent = myClaims.length;

    $("#myReportsList").innerHTML = tableHTML(
        ["Item", "Type", "Institution", "Date", "Status"],

        mine.map(item => [
            `<b>${escapeHTML(item.title)}</b>`,
            escapeHTML(item.type),
            escapeHTML(item.institutionName),
            escapeHTML(item.date),
            statusPill(item.status)
        ])
    );

    $("#myClaimsList").innerHTML = tableHTML(
        ["Item", "Claim Date", "Status"],

        myClaims.map(claim => {

            const item = items.find(x =>
                x.id === claim.itemId
            );

            return [
                escapeHTML(item?.title || "Removed item"),
                escapeHTML(claim.date),
                statusPill(claim.status)
            ];
        })
    );
}

/* SUBMIT REPORT */

function submitReport(event) {

    event.preventDefault();

    const user = currentUser();

    if (!user) {
        openAuth("login");
        return;
    }

    const form = new FormData(event.currentTarget);

    const item = {

        id: generateID(),

        type: form.get("type"),
        category: form.get("category"),

        title: String(form.get("title")).trim(),

        description:
            String(form.get("description")).trim(),

        institution: form.get("institution"),

        institutionName:
            String(form.get("institutionName")).trim(),

        location:
            String(form.get("location")).trim(),

        date: form.get("date"),

        image: pendingImage,

        userId: user.id,

        reporterName: user.name,

        status: "Pending",

        createdAt: new Date().toISOString()
    };

    items.push(item);

    saveAll();

    event.currentTarget.reset();

    pendingImage = "";

    $("#imagePreview").classList.add("hidden");

    toast("Report submitted for admin review.");

    showView("dashboard");
}

/* CLAIM ITEM */

function submitClaim(itemId) {

    const user = currentUser();

    if (!user) {
        openAuth("login");
        return;
    }

    const item = items.find(x => x.id === itemId);

    if (!item || item.type !== "Found" ||
        item.status !== "Approved") {
        return;
    }

    if (item.userId === user.id) {
        toast("You cannot claim your own report.");
        return;
    }

    if (claims.some(claim =>
        claim.itemId === itemId &&
        claim.userId === user.id
    )) {
        toast("You already submitted a claim.");
        return;
    }

    const note = prompt(
        "Describe a detail that can help verify ownership. Do not enter passwords or sensitive information:"
    );

    if (note === null) return;

    if (note.trim().length < 5) {
        toast("Please provide more details.");
        return;
    }

    claims.push({

        id: generateID(),

        itemId,

        userId: user.id,

        name: user.name,

        email: user.email,

        note: note.trim(),

        status: "Pending",

        date: new Date().toISOString().slice(0, 10)

    });

    saveAll();

    toast("Claim request submitted.");

    renderItems();
}

/* ADMIN DASHBOARD */

function renderAdmin() {

    $("#adminTotal").textContent = items.length;

    $("#adminPending").textContent =
        items.filter(x => x.status === "Pending").length;

    $("#adminApproved").textContent =
        items.filter(x => x.status === "Approved").length;

    $("#adminClaims").textContent = claims.length;

    const filter = $("#adminStatusFilter").value;

    const list = items.filter(item =>
        filter === "all" || item.status === filter
    );

    const rows = list.map(item => [

        `<b>${escapeHTML(item.title)}</b>`,

        escapeHTML(item.reporterName),

        escapeHTML(item.institutionName),

        statusPill(item.status),

        `
        <div class="table-actions">

            ${
                item.status === "Pending"
                ? `
                    <button class="small-btn success"
                        data-approve="${item.id}">
                        Approve
                    </button>

                    <button class="small-btn danger"
                        data-reject="${item.id}">
                        Reject
                    </button>
                `
                : ""
            }

            <button class="small-btn danger"
                data-delete="${item.id}">
                Delete
            </button>

        </div>
        `

    ]);

    $("#adminReportsList").innerHTML = tableHTML(
        ["Item", "Reporter", "Institution", "Status", "Actions"],
        rows
    );

    const claimRows = claims.map(claim => {

        const item = items.find(x =>
            x.id === claim.itemId
        );

        return [

            escapeHTML(item?.title || "Removed item"),

            escapeHTML(claim.name),

            escapeHTML(claim.email),

            statusPill(claim.status),

            `
            <div class="table-actions">

                ${
                    claim.status === "Pending"
                    ? `
                        <button class="small-btn success"
                            data-claimapprove="${claim.id}">
                            Approve
                        </button>

                        <button class="small-btn danger"
                            data-claimreject="${claim.id}">
                            Reject
                        </button>
                    `
                    : ""
                }

            </div>
            `

        ];

    });

    $("#adminClaimsList").innerHTML = tableHTML(
        ["Item", "Claimant", "Email", "Status", "Actions"],
        claimRows
    );
}

/* ADMIN ACTIONS */

function handleAdminAction(target) {

    const approve = target.dataset.approve;
    const reject = target.dataset.reject;
    const del = target.dataset.delete;

    if (approve || reject) {

        const item = items.find(x =>
            x.id === (approve || reject)
        );

        if (item) {

            item.status = approve
                ? "Approved"
                : "Rejected";

            saveAll();

            renderAdmin();
            updateHomeStats();

            toast("Report status updated.");
        }
    }

    if (del) {

        if (confirm("Delete this report?")) {

            items = items.filter(x => x.id !== del);

            claims = claims.filter(x =>
                x.itemId !== del
            );

            saveAll();

            renderAdmin();
            updateHomeStats();

            toast("Report deleted.");
        }
    }

    const claimApprove = target.dataset.claimapprove;
    const claimReject = target.dataset.claimreject;

    if (claimApprove || claimReject) {

        const claim = claims.find(x =>
            x.id === (claimApprove || claimReject)
        );

        if (claim) {

            claim.status = claimApprove
                ? "Approved"
                : "Rejected";

            if (claimApprove) {

                const item = items.find(x =>
                    x.id === claim.itemId
                );

                if (item) {
                    item.status = "Returned";
                }
            }

            saveAll();

            renderAdmin();

            toast("Claim status updated.");
        }
    }
}

/* IMAGE UPLOAD */

function handleImage(file) {

    if (!file) return;

    if (!file.type.startsWith("image/")) {
        toast("Please select an image file.");
        return;
    }

    if (file.size > 700 * 1024) {
        toast("Image must be smaller than 700 KB.");
        $("#itemImage").value = "";
        return;
    }

    const reader = new FileReader();

    reader.onload = () => {

        pendingImage = reader.result;

        $("#imagePreview").innerHTML = `
            <img src="${pendingImage}"
                 alt="Selected item preview"
                 style="width:180px;border-radius:10px">
        `;

        $("#imagePreview").classList.remove("hidden");
    };

    reader.readAsDataURL(file);
}

/* DEMO ITEMS */

function seedDemo() {

    if (items.length) return;

    const now = new Date().toISOString();

    items = [

        {
            id: generateID(),
            type: "Found",
            category: "Electronics",
            title: "Wireless Earbuds Case",
            description: "White charging case found near the main library.",
            institution: "University",
            institutionName: "Demo University",
            location: "Main Library",
            date: new Date().toISOString().slice(0, 10),
            image: "",
            userId: "sample",
            reporterName: "Demo Student",
            status: "Approved",
            createdAt: now
        },

        {
            id: generateID(),
            type: "Lost",
            category: "Documents",
            title: "Blue Document Folder",
            description: "A blue folder containing class notes.",
            institution: "School",
            institutionName: "Central Demo School",
            location: "Science Building",
            date: new Date().toISOString().slice(0, 10),
            image: "",
            userId: "sample2",
            reporterName: "Demo User",
            status: "Approved",
            createdAt: new Date(Date.now() - 3600000).toISOString()
        },

        {
            id: generateID(),
            type: "Found",
            category: "Keys",
            title: "Set of Three Keys",
            description: "Three keys found near the reception.",
            institution: "Office",
            institutionName: "Demo Office",
            location: "Reception",
            date: new Date().toISOString().slice(0, 10),
            image: "",
            userId: "sample3",
            reporterName: "Office Staff",
            status: "Approved",
            createdAt: new Date(Date.now() - 7200000).toISOString()
        }

    ];

    write(STORAGE.items, items);
}

/* CLICK EVENTS */

document.addEventListener("click", event => {

    const viewLink = event.target.closest("[data-view]");

    if (viewLink) {

        event.preventDefault();

        showView(viewLink.dataset.view);

        return;
    }

    const claimButton = event.target.closest("[data-claim]");

    if (claimButton) {

        submitClaim(claimButton.dataset.claim);

        return;
    }

    const target = event.target;

    if (
        target.dataset.approve ||
        target.dataset.reject ||
        target.dataset.delete ||
        target.dataset.claimapprove ||
        target.dataset.claimreject
    ) {
        handleAdminAction(target);
    }
});

/* BUTTON EVENTS */

$("#loginBtn").addEventListener("click", () => {
    openAuth("login");
});

$("#registerBtn").addEventListener("click", () => {
    openAuth("register");
});

$("#logoutBtn").addEventListener("click", () => {

    session = null;

    saveAll();

    updateNavigation();

    toast("Logged out successfully.");

    showView("home");
});

$("#heroReportBtn").addEventListener("click", () => {
    showView("report");
});

$("#browseReportBtn").addEventListener("click", () => {
    showView("report");
});

$("#dashboardReportBtn").addEventListener("click", () => {
    showView("report");
});

$("#ctaRegister").addEventListener("click", () => {
    openAuth("register");
});

$("#emptyReportBtn").addEventListener("click", () => {
    showView("report");
});

/* MODAL EVENTS */

$("#closeModal").addEventListener("click", closeAuth);

$("#authModal").addEventListener("click", event => {

    if (event.target === $("#authModal")) {
        closeAuth();
    }
});

$("#authForm").addEventListener("submit", handleAuth);

/* REPORT EVENTS */

$("#reportForm").addEventListener("submit", submitReport);

$("#itemImage").addEventListener("change", event => {
    handleImage(event.target.files[0]);
});

/* SEARCH EVENTS */

[
    "searchInput",
    "typeFilter",
    "categoryFilter",
    "institutionFilter"
].forEach(id => {

    $("#" + id).addEventListener("input", renderItems);

});

/* ADMIN EVENTS */

$("#adminStatusFilter").addEventListener("change", renderAdmin);

/* MOBILE MENU */

$("#menuToggle").addEventListener("click", () => {

    $("#navMenu").classList.toggle("open");

});

/* INITIALIZE */

$("#year").textContent = new Date().getFullYear();

seedDemo();

updateNavigation();

showView("home");
