import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import {
    getFirestore,
    collection,
    addDoc,
    serverTimestamp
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
const db = getFirestore(app);

document.addEventListener("DOMContentLoaded", () => {
    const contactForm = document.querySelector(".contact-form");
    if (!contactForm) return;

    contactForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        const name = contactForm.querySelector('input[type="text"]').value.trim();
        const email = contactForm.querySelector('input[type="email"]').value.trim();
        const message = contactForm.querySelector("textarea").value.trim();

        if (!name || !email || !message) {
            showContactStatus("Please fill in all fields before sending.", "error");
            return;
        }

        if (name.length > 100 || email.length > 254 || message.length > 5000) {
            showContactStatus("Please shorten your name, email, or message and try again.", "error");
            return;
        }

        const submitButton = contactForm.querySelector('button[type="submit"]');
        submitButton.disabled = true;
        submitButton.textContent = "Sending...";

        try {
            await addDoc(collection(db, "messages"), {
                name,
                email,
                message,
                createdAt: serverTimestamp()
            });

            showContactStatus("Your message was sent. Thank you for contacting Hussein.");
            contactForm.reset();
        } catch (error) {
            console.error("Could not save contact message:", error.code);
            showContactStatus("We couldn't send your message right now. Please try again later.", "error");
        } finally {
            submitButton.disabled = false;
            submitButton.textContent = "Send Message";
        }
    });
});

function showContactStatus(message, type = "success") {
    const status = document.getElementById("contactStatus");
    status.textContent = message;
    status.dataset.type = type;
    status.setAttribute("role", type === "error" ? "alert" : "status");
    status.setAttribute("aria-live", type === "error" ? "assertive" : "polite");
}
