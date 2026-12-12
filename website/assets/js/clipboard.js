"use strict";


/* ========================================
   THE TREEHOUSE
   Reusable Clipboard Utility
   ======================================== */

const copyButtons = document.querySelectorAll("[data-copy]");


copyButtons.forEach((button) => {

    // Only enable copying when the Clipboard API is available.

    if (!navigator.clipboard?.writeText) {
        return;
    }


    // Find the status message associated with this button.

    const container = button.closest("[data-copy-container]");
    const status = container?.querySelector(".copy-status");

    let resetTimer;


    // Reveal the button after confirming browser support.

    button.hidden = false;


    button.addEventListener("click", async () => {

        const text = button.dataset.copy;

        if (!text) {
            return;
        }


        window.clearTimeout(resetTimer);


        try {

            await navigator.clipboard.writeText(text);

            if (status) {
                status.textContent = "Copied to clipboard!";
            }

        } catch (error) {

            if (status) {
                status.textContent =
                    "Unable to copy. Please copy the text manually.";
            }

            console.warn("Clipboard copy failed:", error);

        }


        // Clear the confirmation after three seconds.

        resetTimer = window.setTimeout(() => {

            if (status) {
                status.textContent = "";
            }

        }, 3000);

    });

});