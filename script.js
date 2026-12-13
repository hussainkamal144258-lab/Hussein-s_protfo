import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import {
    browserLocalPersistence,
    browserSessionPersistence,
    getAuth,
    sendPasswordResetEmail,
    setPersistence,
    signInWithEmailAndPassword,
    signOut
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";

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

document.addEventListener("DOMContentLoaded", () => {
    initLogin();
    initForgotPassword();
});

function initLogin() {
    const loginForm = document.querySelector(".login-form");
    if (!loginForm) return;

    loginForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        const email = loginForm.querySelector('input[type="email"]').value.trim();
        const password = loginForm.querySelector('input[type="password"]').value;
        const rememberMe = loginForm.querySelector('input[name="remember"]');
        const submitButton = loginForm.querySelector('button[type="submit"]');

        if (!email || !password) {
            showNotification("Please enter both your email and password.", "error");
            return;
        }

        submitButton.disabled = true;
        submitButton.dataset.originalText = submitButton.textContent;
        submitButton.textContent = "Logging in...";

        try {
            await setPersistence(
                auth,
                rememberMe?.checked ? browserLocalPersistence : browserSessionPersistence
            );
            const credential = await signInWithEmailAndPassword(auth, email, password);

            if (credential.user.uid !== OWNER_UID) {
                await signOut(auth);
                showNotification("This account is not authorized to access the dashboard.", "error");
                return;
            }

            window.location.replace("dash.html");
        } catch (error) {
            console.error("Login failed:", error.code);
            showNotification(getLoginErrorMessage(error.code), "error");
        } finally {
            submitButton.disabled = false;
            submitButton.textContent = submitButton.dataset.originalText || "login";
        }
    });
}

function initForgotPassword() {
    const forgotLink = document.getElementById("forgotPasswordLink");
    if (!forgotLink) return;

    forgotLink.addEventListener("click", async (event) => {
        event.preventDefault();

        const emailInput = document.querySelector('input[type="email"]');
        const email = emailInput ? emailInput.value.trim() : "";
        if (!email) {
            showNotification("Enter your account email address first, then choose password reset.", "error");
            emailInput?.focus();
            return;
        }

        try {
            await sendPasswordResetEmail(auth, email);
            showNotification("Password reset email sent. Check your inbox.");
        } catch (error) {
            console.error("Password reset failed:", error.code);
            showNotification("We couldn't send a password reset email. Please check the address and try again.", "error");
        }
    });
}

function getLoginErrorMessage(code) {
    if (code === "auth/network-request-failed") {
        return "Network error. Check your internet connection and try again.";
    }
    if (code === "auth/invalid-email") {
        return "Please enter a valid email address.";
    }
    if (
        code === "auth/user-not-found" ||
        code === "auth/wrong-password" ||
        code === "auth/invalid-credential"
    ) {
        return "The email or password is incorrect.";
    }
    if (code === "auth/too-many-requests") {
        return "Too many attempts. Please wait a moment and try again.";
    }
    if (code === "auth/operation-not-allowed") {
        return "Email and password sign-in is currently unavailable.";
    }
    return "We couldn't sign you in. Please try again.";
}

function showNotification(message, type = "success") {
    let notification = document.getElementById("notification-banner");
    if (!notification) {
        notification = document.createElement("div");
        notification.id = "notification-banner";
        notification.setAttribute("role", type === "error" ? "alert" : "status");
        notification.setAttribute("aria-live", type === "error" ? "assertive" : "polite");
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            max-width: calc(100vw - 40px);
            padding: 15px 25px;
            border-radius: 6px;
            font-weight: bold;
            z-index: 10000;
            box-shadow: 0 4px 12px rgba(0,0,0,0.3);
        `;
        document.body.appendChild(notification);
    }

    notification.textContent = message;
    notification.dataset.type = type;
    notification.style.backgroundColor = type === "success" ? "#D70812" : "#222";
    notification.style.color = "#fff";
    notification.style.border = type === "error" ? "1px solid #D70812" : "none";
    notification.hidden = false;
}
