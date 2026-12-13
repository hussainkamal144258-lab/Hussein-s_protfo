document.querySelectorAll(".menu-toggle[aria-controls]").forEach((toggle) => {
    const menu = document.getElementById(toggle.getAttribute("aria-controls"));
    if (!menu) return;

    const desktop = window.matchMedia("(min-width: 761px)");

    const updateAccessibility = () => {
        const isVisible = desktop.matches || toggle.getAttribute("aria-expanded") === "true";
        menu.inert = !isVisible;
        menu.setAttribute("aria-hidden", String(!isVisible));
    };

    const setOpen = (open) => {
        toggle.setAttribute("aria-expanded", String(open));
        toggle.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
        menu.classList.toggle("is-open", open);
        updateAccessibility();
    };

    toggle.addEventListener("click", () => {
        setOpen(toggle.getAttribute("aria-expanded") !== "true");
    });

    menu.addEventListener("click", (event) => {
        if (event.target.closest("a")) setOpen(false);
    });

    document.addEventListener("click", (event) => {
        if (
            !desktop.matches &&
            toggle.getAttribute("aria-expanded") === "true" &&
            !menu.contains(event.target) &&
            !toggle.contains(event.target)
        ) {
            setOpen(false);
        }
    });

    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
            setOpen(false);
            toggle.focus();
        }
    });

    window.addEventListener("resize", () => {
        if (desktop.matches) {
            setOpen(false);
        } else {
            updateAccessibility();
        }
    });

    setOpen(false);
});
