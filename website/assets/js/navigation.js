
/* ========================================
   THE TREEHOUSE
   Navigation Controller
   ======================================== */

"use strict";

const siteHeader = document.querySelector(".site-header");
const navToggle = document.getElementById("nav-toggle");
const navMenu = document.getElementById("nav-menu");

if (siteHeader && navToggle && navMenu) {

    const dropdowns = navMenu.querySelectorAll(".nav-dropdown");
    const navLinks = navMenu.querySelectorAll(".nav-link");

    const desktopMedia = window.matchMedia("(min-width: 1025px)");

    const menuIcon = `
        <path d="M4 6h16"></path>
        <path d="M4 12h16"></path>
        <path d="M4 18h16"></path>
    `;

    const closeIcon = `
        <path d="M6 6l12 12"></path>
        <path d="M18 6L6 18"></path>
    `;


    /* ========================================
       DROPDOWN MANAGEMENT
       ======================================== */

    function closeDropdowns(except = null) {

        dropdowns.forEach(dropdown => {

            if (dropdown !== except) {
                dropdown.open = false;
            }

        });
    }


    /* ========================================
       MOBILE NAVIGATION
       ======================================== */

    function setMenuState(isOpen) {

        navMenu.classList.toggle("is-open", isOpen);

        navToggle.setAttribute(
            "aria-expanded",
            String(isOpen)
        );

        navToggle.setAttribute(
            "aria-label",
            isOpen ? "Close navigation" : "Open navigation"
        );

        const icon = navToggle.querySelector("svg");

        if (icon) {
            icon.innerHTML = isOpen ? closeIcon : menuIcon;
        }

        if (!isOpen) {
            closeDropdowns();
        }
    }


    navToggle.addEventListener("click", () => {

        const isOpen =
            navToggle.getAttribute("aria-expanded") === "true";

        setMenuState(!isOpen);

    });


    /* ========================================
       SINGLE DROPDOWN BEHAVIOR
       ======================================== */

    dropdowns.forEach(dropdown => {

        const summary = dropdown.querySelector("summary");

        summary.addEventListener("click", () => {

            if (!dropdown.open) {
                closeDropdowns(dropdown);
            }

        });

    });


    /* ========================================
       OUTSIDE CLICK
       ======================================== */

    document.addEventListener("click", event => {

        if (!siteHeader.contains(event.target)) {

            setMenuState(false);

        } else {

            dropdowns.forEach(dropdown => {

                if (!dropdown.contains(event.target)) {
                    dropdown.open = false;
                }

            });

        }

    });


    /* ========================================
       KEYBOARD ACCESSIBILITY
       ======================================== */

    document.addEventListener("keydown", event => {

        if (event.key !== "Escape") {
            return;
        }

        const openDropdown =
            navMenu.querySelector(".nav-dropdown[open]");

        if (openDropdown) {

            openDropdown.open = false;
            openDropdown.querySelector("summary").focus();

            return;
        }

        if (navMenu.classList.contains("is-open")) {

            setMenuState(false);
            navToggle.focus();

        }

    });


    /* ========================================
       RESPONSIVE RESET
       ======================================== */

    desktopMedia.addEventListener("change", () => {

        setMenuState(false);

    });


    /* ========================================
       CURRENT PAGE HIGHLIGHTING
       ======================================== */

    function normalizePath(path) {

        return path
            .replace(/\/index\.html$/, "/")
            .replace(/\.html$/, "")
            .replace(/\/+$/, "") || "/";

    }

    const currentPath = normalizePath(window.location.pathname);

    navLinks.forEach(link => {

        const linkPath = normalizePath(link.pathname);

        if (linkPath === currentPath) {

            link.setAttribute("aria-current", "page");

            const parentDropdown = link.closest(".nav-dropdown");

            if (parentDropdown) {
                parentDropdown.classList.add("is-active");
            }

        } else {

            link.removeAttribute("aria-current");

        }

    });


    /* ========================================
       INITIALIZATION
       ======================================== */

    setMenuState(false);

    siteHeader.classList.add("nav-enhanced");

}
