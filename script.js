import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { 
    getAuth, 
    signInWithEmailAndPassword, 
    signOut,
    sendPasswordResetEmail
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";
import { 
    getFirestore, collection, addDoc, getDocs, serverTimestamp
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

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const OWNER_UID = "VLQfqWvOzWS8GZr8Od3c0UnyEqr2";

document.addEventListener("DOMContentLoaded", () => {
    console.log("-> DOM fully loaded and parsed");

    initAuthForms();
    initNavigationTabs();
    initBlogCreator();
    initForgotPassword();
});

function initForgotPassword() {
    const forgotLink = document.getElementById("forgotPasswordLink") || document.querySelector(".forgot-password");
    if (!forgotLink) return;

    forgotLink.addEventListener("click", async (e) => {
        e.preventDefault();

        // Grab email from the input field if user already typed it
        const emailInput = document.querySelector('input[type="email"]') || document.getElementById("email");
        let email = emailInput ? emailInput.value.trim() : "";

        // If email field is empty, pop up a prompt asking for it
        if (!email) {
            email = prompt("Please enter your account email address to reset your password:");
            if (!email) return; // User cancelled
        }

        try {
            await sendPasswordResetEmail(auth, email);
            showNotification("Password reset email sent! Check your inbox.", "success");
        } catch (err) {
            console.error("Password Reset Error:", err);
            showNotification("Error: " + err.message, "error");
        }
    });
}


function initAuthForms() {

    const loginForm = document.querySelector(".login-form");
    const loginBtnDirect = document.querySelector(".btn-login");

    const handleLogin = async (e) => {
        if (e) e.preventDefault();
        console.log("-> Login event triggered!");

        const emailInput = document.querySelector('input[type="email"]') || document.getElementById("email");
        const passwordInput = document.querySelector('input[type="password"]') || document.getElementById("password");
        const loginBtn = document.querySelector(".btn-login") || document.querySelector('button[type="submit"]');

        const email = emailInput ? emailInput.value.trim() : "";
        const password = passwordInput ? passwordInput.value.trim() : "";

        console.log("-> Email entered:", email ? "Yes" : "No");
        console.log("-> Password entered:", password ? "Yes" : "No");

        if (!email || !password) {
            showNotification("Please enter both email and password.", "error");
            return;
        }

        if (loginBtn) {
            loginBtn.disabled = true;
            loginBtn.dataset.originalText = loginBtn.textContent;
            loginBtn.textContent = "Logging in...";
        }

        try {
            console.log("-> Calling Firebase signInWithEmailAndPassword...");
            const credential = await signInWithEmailAndPassword(auth, email, password);
            console.log("-> Firebase authentication SUCCESSFUL!");

            if (credential.user.uid !== OWNER_UID) {
                await signOut(auth);
                showNotification("This account is not authorized to access the dashboard.", "error");
                if (loginBtn) {
                    loginBtn.disabled = false;
                    loginBtn.textContent = loginBtn.dataset.originalText || "login";
                }
                return;
            }
            
            showNotification("Login successful! Welcome back.", "success");

            setTimeout(() => {
                console.log("-> Redirecting to dash.html...");
                window.location.href = "dash.html";
            }, 1000);

        } catch (err) {
            console.error("-> Firebase Login Error Code:", err.code);
            console.error("-> Firebase Login Error Message:", err.message);
            
           
            alert("Login Failed!\nCode: " + err.code + "\nMessage: " + err.message);

           
let errorMsg = "Login failed. Please try again.";

if (err.code === "auth/network-request-failed") {
    errorMsg = "Network error! Please check your internet connection and try again.";

} else if (err.code === "auth/invalid-email") {
    errorMsg = "Please enter a valid email address.";

} else if (
    err.code === "auth/user-not-found" ||
    err.code === "auth/wrong-password" ||
    err.code === "auth/invalid-credential"
) {
    errorMsg = "Invalid email or password. Please try again.";

} else if (err.code === "auth/operation-not-allowed") {
    errorMsg = "Email/Password sign-in is disabled in Firebase Console.";

} else if (err.code === "auth/too-many-requests") {
    errorMsg = "Access temporarily blocked due to too many failed attempts.";
}

showNotification(errorMsg, "error");


            if (loginBtn) {
                loginBtn.disabled = false;
                loginBtn.textContent = loginBtn.dataset.originalText || "Login";
            }
        }
    };

    if (loginForm) {
        loginForm.addEventListener("submit", handleLogin);
        console.log("-> Attached submit listener to .login-form");
    }

    if (loginBtnDirect && !loginForm) {
        loginBtnDirect.addEventListener("click", handleLogin);
        console.log("-> Attached click listener directly to .btn-login");
    }

}


function initNavigationTabs() {
    const navItems = document.querySelectorAll(".nav-item[data-tab]");
    const tabContents = document.querySelectorAll(".tab-content");

    navItems.forEach(item => {
        item.addEventListener("click", (e) => {
            e.preventDefault();

            navItems.forEach(nav => nav.classList.remove("active"));
            tabContents.forEach(content => content.classList.remove("active"));

            item.classList.add("active");
            const targetTabId = item.getAttribute("data-tab");
            const targetSection = document.getElementById(targetTabId);

            if (targetSection) {
                targetSection.classList.add("active");
            }
        });
    });
}


function initBlogCreator() {
    const blogForm = document.getElementById("blogForm");
    const postCountElem = document.getElementById("postCount");
 
    getDocs(collection(db, "blogs")).then(snapshot => {
        if (postCountElem) postCountElem.textContent = snapshot.size;
    }).catch(err => console.error("Error fetching post count:", err));

    if (!blogForm) return;

    blogForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        
        const titleInput = document.getElementById("blogTitle");
        const contentInput = document.getElementById("blogContent");
        const submitBtn = blogForm.querySelector('button[type="submit"]');

        const title = titleInput ? titleInput.value.trim() : "";
        const content = contentInput ? contentInput.value.trim() : "";

        if (!title || !content) {
            showNotification("Please fill in both the blog title and content.", "error");
            return;
        }

        if (submitBtn) {
            submitBtn.disabled = true;
            submitBtn.dataset.originalText = submitBtn.textContent;
            submitBtn.textContent = "Publishing...";
        }

        try {
             
            await addDoc(collection(db, "blogs"), {
                title: title,
                content: content,
                createdAt: serverTimestamp()
            });

            showNotification("Blog post published successfully!", "success");
            blogForm.reset();

             
            setTimeout(() => {
                window.location.href = "blog.html";
            }, 1000);

        } catch (err) {
            console.error("Error publishing blog post:", err);
            showNotification("Error publishing blog post: " + err.message, "error");

            if (submitBtn) {
                submitBtn.disabled = false;
                submitBtn.textContent = submitBtn.dataset.originalText || "Publish Blog";
            }
        }
    });
}


function showNotification(message, type = "success") {
    let notif = document.getElementById("notification-banner");
    if (!notif) {
        notif = document.createElement("div");
        notif.id = "notification-banner";
        notif.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            padding: 15px 25px;
            border-radius: 6px;
            font-weight: bold;
            z-index: 10000;
            transition: opacity 0.3s ease;
            box-shadow: 0 4px 12px rgba(0,0,0,0.3);
        `;
        document.body.appendChild(notif);
    }

    notif.textContent = message;
    notif.style.backgroundColor = type === "success" ? "#D70812" : "#222";
    notif.style.color = "#fff";
    notif.style.border = type === "error" ? "1px solid #D70812" : "none";
    notif.style.opacity = "1";

    setTimeout(() => {
        notif.style.opacity = "0";
    }, 4000);
}
