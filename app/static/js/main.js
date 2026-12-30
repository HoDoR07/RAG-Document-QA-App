
document.addEventListener("DOMContentLoaded", function () {

    // Get navbar elements
    const loginLink = document.getElementById("login-link");
    const registerLink = document.getElementById("register-link");
    const profileLink = document.getElementById("profile-link");
    const logoutButton = document.getElementById("logout-button");

    // Check login token
    const token = sessionStorage.getItem("access_token");

    // If user is logged in
    if (token) {

        if (loginLink) {
            loginLink.hidden = true;
        }

        if (registerLink) {
            registerLink.hidden = true;
        }

        if (profileLink) {
            profileLink.hidden = false;
        }

        if (logoutButton) {
            logoutButton.hidden = false;
        }

    } else {

        // If user is not logged in
        if (loginLink) {
            loginLink.hidden = false;
        }

        if (registerLink) {
            registerLink.hidden = false;
        }

        if (profileLink) {
            profileLink.hidden = true;
        }

        if (logoutButton) {
            logoutButton.hidden = true;
        }

    }

    // Logout functionality
    if (logoutButton) {

        logoutButton.addEventListener("click", function () {

            sessionStorage.removeItem("access_token");
            sessionStorage.removeItem("current_document_id");

            window.location.href = "/";

        });

    }

});
