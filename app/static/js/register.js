
const registerForm = document.getElementById("register-form");

const registerStatus = document.getElementById("register-status");

const registerButton = registerForm.querySelector(
    ".auth-submit"
);


function showRegisterMessage(message, type) {
    registerStatus.textContent = message;
    registerStatus.className = "auth-status " + type;
}


registerForm.addEventListener("submit", async function (event) {

    event.preventDefault();

    const name = document.getElementById("name").value.trim();

    const email = document.getElementById("email").value.trim();

    const password = document.getElementById("password").value;

    const confirmPassword = document.getElementById(
        "confirm-password"
    ).value;


    // Step 1: Validate name
    if (!name) {
        showRegisterMessage("Please enter your name.", "error");
        return;
    }


    // Step 2: Validate password length
    if (password.length < 8) {
        showRegisterMessage(
            "Password must contain at least 8 characters.",
            "error"
        );
        return;
    }


    // Step 3: Check password matching
    if (password !== confirmPassword) {
        showRegisterMessage(
            "Passwords do not match.",
            "error"
        );
        return;
    }


    // Step 4: Disable button during registration
    registerButton.disabled = true;
    registerButton.textContent = "Creating Account...";


    try {

        // Step 5: Send data to FastAPI
        const response = await fetch("/auth/register", {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                name: name,
                email: email,
                password: password
            })

        });


        // Step 6: Read server response
        const data = await response.json();


        // Step 7: Handle errors
        if (!response.ok) {

            const errorMessage =
                typeof data.detail === "string"
                    ? data.detail
                    : "Registration failed. Please check your details.";

            showRegisterMessage(errorMessage, "error");

            return;
        }


        // Step 8: Registration successful
        showRegisterMessage(
            "Account created successfully! Redirecting to login...",
            "success"
        );

        registerForm.reset();

        setTimeout(function () {
            window.location.href = "/login";
        }, 1500);


    } catch (error) {

        showRegisterMessage(
            "Unable to connect to the server. Please try again.",
            "error"
        );

    } finally {

        registerButton.disabled = false;
        registerButton.textContent = "Create Account →";

    }

});
