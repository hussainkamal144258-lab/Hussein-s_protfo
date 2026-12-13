import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import {
    getAuth,
    onAuthStateChanged,
    signOut
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";
import {
    addDoc,
    collection,
    deleteDoc,
    doc,
    getFirestore,
    getDocs,
    orderBy,
    query,
    serverTimestamp,
    updateDoc
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyDCVsvDqn5_QqqGfVR9wggWprbtDYVrQXs",
  authDomain: "my-protfolio-c481f.firebaseapp.com",
  projectId: "my-protfolio-c481f",
  storageBucket: "my-protfolio-c481f.firebasestorage.app",
  messagingSenderId: "895873463739",
  appId: "1:895873463739:web:a590f5957c2c7143d2009e",
  measurementId: "G-Z2Y7LE7XW5"
};

const OWNER_UID = "VLQfqWvOzWS8GZr8Od3c0UnyEqr2";
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
let initialized = false;
let isLoggingOut = false;
let notificationTimeout;

onAuthStateChanged(auth, async (user) => {
    if (!user) {
        if (!isLoggingOut) window.location.replace("login.html");
        return;
    }

    if (user.uid !== OWNER_UID) {
        try {
            await signOut(auth);
        } catch (error) {
            console.error("Could not clear unauthorized dashboard session:", error.code);
        }
        window.location.replace("login.html");
        return;
    }

    document.body.hidden = false;
    if (initialized) return;
    initialized = true;
    init();
}, (error) => {
    console.error("Could not verify dashboard access:", error.code);
    window.location.replace("login.html");
});

function init() {
    initNavigationTabs();
    initLogout();
    loadMessages();
    initBlogEditor();
}

function initLogout() {
    const logoutButton = document.getElementById("logoutButton");
    if (!logoutButton) return;

    logoutButton.addEventListener("click", async () => {
        logoutButton.disabled = true;
        isLoggingOut = true;

        try {
            await signOut(auth);
            window.location.replace("index.html");
        } catch (error) {
            isLoggingOut = false;
            console.error("Sign out failed:", error.code);
            showNotification("We could not log you out. Please try again.", "error");
            logoutButton.disabled = false;
        }
    });
}

function initNavigationTabs() {
    const navItems = document.querySelectorAll(".nav-item[data-tab]");
    const tabContents = document.querySelectorAll(".tab-content");

    navItems.forEach((item) => {
        item.addEventListener("click", (event) => {
            event.preventDefault();
            navItems.forEach((nav) => nav.classList.remove("active"));
            tabContents.forEach((content) => content.classList.remove("active"));

            item.classList.add("active");
            document.getElementById(item.dataset.tab)?.classList.add("active");
        });
    });
}

async function loadMessages() {
    const tableBody = document.getElementById("messagesTable");
    const messageCount = document.getElementById("msgCount");
    const messageBadge = document.getElementById("badgeMsg");

    try {
        const messagesQuery = query(collection(db, "messages"), orderBy("createdAt", "desc"));
        const snapshot = await getDocs(messagesQuery);
        messageCount.textContent = snapshot.size;
        messageBadge.textContent = snapshot.size;

        if (snapshot.empty) {
            showTableState(tableBody, "No messages received yet.");
            return;
        }

        const rows = snapshot.docs.map((messageDocument) => {
            const data = messageDocument.data();
            const row = document.createElement("tr");
            row.append(
                createCell(data.name),
                createCell(data.email),
                createCell(data.message),
                createCell(formatDate(data.createdAt))
            );

            const actions = document.createElement("td");
            const deleteButton = createActionButton("Delete", "btn-danger");
            deleteButton.setAttribute(
                "aria-label",
                `Delete message from ${typeof data.name === "string" ? data.name : "visitor"}`
            );
            deleteButton.addEventListener("click", () => deleteMessage(messageDocument.id, deleteButton));
            actions.appendChild(deleteButton);
            row.appendChild(actions);
            return row;
        });

        tableBody.replaceChildren(...rows);
    } catch (error) {
        console.error("Could not load messages:", error.code);
        showTableState(tableBody, "Messages couldn't be loaded. Please try again later.");
    }
}

async function deleteMessage(messageId, button) {
    if (!window.confirm("Delete this message? This action can't be undone.")) return;

    button.disabled = true;
    try {
        await deleteDoc(doc(db, "messages", messageId));
        showNotification("Message deleted.");
        await loadMessages();
    } catch (error) {
        console.error("Could not delete message:", error.code);
        showNotification(getFriendlyErrorMessage(error, "Message deletion"), "error");
        button.disabled = false;
    }
}

function initBlogEditor() {
    const blogForm = document.getElementById("blogForm");
    const blogTitleInput = document.getElementById("blogTitle");
    const blogContentInput = document.getElementById("blogContent");
    const submitText = document.getElementById("blogSubmitText");
    const formTitle = document.getElementById("blogFormTitle");
    const cancelButton = document.getElementById("cancelBlogEdit");
    let editingBlogId = null;

    loadBlogs();

    blogForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        const title = blogTitleInput.value.trim();
        const content = blogContentInput.value.trim();
        const submitButton = blogForm.querySelector('button[type="submit"]');

        if (!title || !content) {
            showNotification("Please enter a title and post content.", "error");
            return;
        }

        submitButton.disabled = true;
        try {
            if (editingBlogId) {
                await updateDoc(doc(db, "blogs", editingBlogId), { title, content });
                showNotification("Blog post updated.");
            } else {
                await addDoc(collection(db, "blogs"), {
                    title,
                    content,
                    createdAt: serverTimestamp()
                });
                showNotification("Blog post published.");
            }

            resetEditor();
            await loadBlogs();
        } catch (error) {
            console.error("Could not save blog post:", error.code);
            showNotification(getFriendlyErrorMessage(error, "Saving the post"), "error");
        } finally {
            submitButton.disabled = false;
        }
    });

    cancelButton.addEventListener("click", resetEditor);

    function resetEditor() {
        editingBlogId = null;
        blogForm.reset();
        formTitle.textContent = "Create New Blog";
        submitText.textContent = "Publish Blog";
        cancelButton.hidden = true;
        blogTitleInput.focus();
    }

    function startEditing(blogId, title, content) {
        editingBlogId = blogId;
        blogTitleInput.value = title;
        blogContentInput.value = content;
        formTitle.textContent = "Edit Blog Post";
        submitText.textContent = "Save Changes";
        cancelButton.hidden = false;
        blogTitleInput.focus();
    }

    async function deleteBlog(blogId, button) {
        if (!window.confirm("Delete this blog post? This action can't be undone.")) return;

        button.disabled = true;
        try {
            await deleteDoc(doc(db, "blogs", blogId));
            if (editingBlogId === blogId) resetEditor();
            showNotification("Blog post deleted.");
            await loadBlogs();
        } catch (error) {
            console.error("Could not delete blog post:", error.code);
            showNotification(getFriendlyErrorMessage(error, "Deleting the post"), "error");
            button.disabled = false;
        }
    }

    async function loadBlogs() {
        const blogList = document.getElementById("dashboardBlogs");
        const postCount = document.getElementById("postCount");

        try {
            const blogsQuery = query(collection(db, "blogs"), orderBy("createdAt", "desc"));
            const snapshot = await getDocs(blogsQuery);
            postCount.textContent = snapshot.size;

            if (snapshot.empty) {
                showListState(blogList, "No blog posts published yet.");
                return;
            }

            const cards = snapshot.docs.map((blogDocument) => {
                const data = blogDocument.data();
                const title = typeof data.title === "string" ? data.title : "Untitled";
                const content = typeof data.content === "string" ? data.content : "";
                const card = document.createElement("article");
                card.className = "blog-admin-card";

                const details = document.createElement("div");
                details.className = "blog-admin-details";
                const heading = document.createElement("h3");
                heading.textContent = title;
                const date = document.createElement("p");
                date.className = "blog-admin-date";
                date.textContent = formatDate(data.createdAt);
                const excerpt = document.createElement("p");
                excerpt.className = "blog-admin-content";
                excerpt.textContent = content;
                details.append(heading, date, excerpt);

                const actions = document.createElement("div");
                actions.className = "blog-admin-actions";
                const editButton = createActionButton("Edit", "btn-secondary");
                editButton.addEventListener("click", () => startEditing(blogDocument.id, title, content));
                const deleteButton = createActionButton("Delete", "btn-danger");
                deleteButton.addEventListener("click", () => deleteBlog(blogDocument.id, deleteButton));
                actions.append(editButton, deleteButton);
                card.append(details, actions);
                return card;
            });

            blogList.replaceChildren(...cards);
        } catch (error) {
            console.error("Could not load blog posts:", error.code);
            showListState(blogList, "Blog posts couldn't be loaded. Please try again later.");
        }
    }
}

function showTableState(tableBody, message) {
    const cell = document.createElement("td");
    cell.className = "empty-msg";
    cell.colSpan = 5;
    cell.textContent = message;
    const row = document.createElement("tr");
    row.appendChild(cell);
    tableBody.replaceChildren(row);
}

function showListState(container, message) {
    const state = document.createElement("p");
    state.className = "empty-msg";
    state.textContent = message;
    container.replaceChildren(state);
}

function createCell(value) {
    const cell = document.createElement("td");
    cell.textContent = typeof value === "string" ? value : "";
    return cell;
}

function createActionButton(label, className) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `table-action ${className}`;
    button.textContent = label;
    return button;
}

function formatDate(timestamp) {
    if (!timestamp || typeof timestamp.toDate !== "function") return "Date unavailable";
    return timestamp.toDate().toLocaleDateString();
}

function getFriendlyErrorMessage(error, action) {
    if (error.code === "permission-denied") {
        return "You don't have permission to make that change.";
    }
    if (error.code === "unavailable" || error.code === "deadline-exceeded") {
        return "Firebase is temporarily unavailable. Please try again shortly.";
    }
    return `${action} couldn't be completed. Please try again.`;
}

function showNotification(message, type = "success") {
    let notification = document.getElementById("notification-banner");
    if (!notification) {
        notification = document.createElement("div");
        notification.id = "notification-banner";
        notification.className = "notification-banner";
        document.body.appendChild(notification);
    }

    window.clearTimeout(notificationTimeout);
    notification.textContent = message;
    notification.dataset.type = type;
    notification.setAttribute("role", type === "error" ? "alert" : "status");
    notification.setAttribute("aria-live", type === "error" ? "assertive" : "polite");
    notification.hidden = false;
    notificationTimeout = window.setTimeout(() => {
        notification.hidden = true;
    }, 4000);
}
