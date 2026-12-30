
const loginForm = document.getElementById("login-form");

const loginStatus = document.getElementById("login-status");

const loginButton = loginForm.querySelector(".auth-submit");


function showLoginMessage(message, type) {
    loginStatus.textContent = message;
    loginStatus.className = "auth-status " + type;
}


loginForm.addEventListener("submit", async function (event) {

    event.preventDefault();

    const email = document.getElementById("email").value.trim();

    const password = document.getElementById("password").value;


    // Step 1: Validate fields
    if (!email || !password) {
        showLoginMessage(
            "Please enter your email and password.",
            "error"
        );
        return;
    }


    // Step 2: Disable button
    loginButton.disabled = true;
    loginButton.textContent = "Signing In...";


    try {

        // Step 3: Prepare login data
        const formData = new URLSearchParams();

        formData.append("username", email);
        formData.append("password", password);


        // Step 4: Send login request
        const response = await fetch("/auth/login", {

            method: "POST",

            headers: {
                "Content-Type": "application/x-www-form-urlencoded"
            },

            body: formData

        });


        // Step 5: Read response
        const data = await response.json();


        // Step 6: Handle authentication failure
        if (!response.ok) {

            const errorMessage =
                typeof data.detail === "string"
                    ? data.detail
                    : "Invalid email or password.";

            showLoginMessage(errorMessage, "error");

            return;
        }


        // Step 7: Store JWT token
        sessionStorage.setItem(
            "access_token",
            data.access_token
        );


        // Step 8: Login successful
        showLoginMessage(
            "Login successful! Redirecting...",
            "success"
        );


        // Step 9: Redirect to home
        setTimeout(function () {
            window.location.href = "/";
        }, 1000);


    } catch (error) {

        showLoginMessage(
            "Unable to connect to the server. Please try again.",
            "error"
        );

    } finally {

        loginButton.disabled = false;
        loginButton.textContent = "Sign In →";

    }

});
