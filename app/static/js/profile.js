
document.addEventListener("DOMContentLoaded", function () {

    // Authentication
    const token = sessionStorage.getItem("access_token");

    if (!token) {
        window.location.href = "/login";
        return;
    }

    // DOM Elements
    const profileName = document.getElementById("profile-name");
    const profileEmail = document.getElementById("profile-email");
    const profileAvatar = document.getElementById("profile-avatar");

    const totalDocuments = document.getElementById("total-documents");
    const totalConversations = document.getElementById("total-conversations");

    const documentList = document.getElementById("profile-document-list");
    const errorElement = document.getElementById("profile-error");


    // Show Error
    function showError(message) {

        errorElement.textContent = message;
        errorElement.hidden = false;

    }


    // Load User Profile
    async function loadProfile() {

        try {

            const response = await fetch("/auth/me", {
                method: "GET",
                headers: {
                    "Authorization": `Bearer ${token}`
                }
            });

            if (response.status === 401) {
                sessionStorage.removeItem("access_token");
                window.location.href = "/login";
                return;
            }

            if (!response.ok) {
                throw new Error("Unable to load profile.");
            }

            const user = await response.json();

            profileName.textContent = user.name;
            profileEmail.textContent = user.email;

            profileAvatar.textContent =
                user.name.charAt(0).toUpperCase();

        } catch (error) {

            showError("Unable to load your profile information.");

        }

    }


    // Load Documents and Conversations
    async function loadProfileStats() {

        try {

            const [documentResponse, conversationResponse] =
                await Promise.all([

                    fetch("/documents/", {
                        headers: {
                            "Authorization": `Bearer ${token}`
                        }
                    }),

                    fetch("/chat/conversations", {
                        headers: {
                            "Authorization": `Bearer ${token}`
                        }
                    })

                ]);

            if (
                documentResponse.status === 401 ||
                conversationResponse.status === 401
            ) {

                sessionStorage.removeItem("access_token");
                window.location.href = "/login";
                return;

            }

            if (!documentResponse.ok || !conversationResponse.ok) {
                throw new Error("Unable to load profile statistics.");
            }

            const documentData = await documentResponse.json();
            const conversationData = await conversationResponse.json();

            const documents = documentData.documents || [];
            const conversations = conversationData.conversations || [];

            totalDocuments.textContent = documents.length;
            totalConversations.textContent = conversations.length;

            displayDocuments(documents);

        } catch (error) {

            showError("Unable to load your documents and statistics.");

        }

    }


    // Display Uploaded Documents
    function displayDocuments(documents) {

        documentList.innerHTML = "";

        if (documents.length === 0) {

            const emptyMessage = document.createElement("p");

            emptyMessage.textContent =
                "You have not uploaded any documents yet.";

            emptyMessage.className = "profile-loading";

            documentList.appendChild(emptyMessage);

            return;

        }

        documents.forEach(function (doc) {

            // Document Card
            const card = document.createElement("div");
            card.className = "profile-document-card";


            // Document Name
            const name = document.createElement("p");

            name.textContent = doc.filename;
            name.className = "profile-document-name";


            // Action Buttons Container
            const actions = document.createElement("div");

            actions.className = "document-actions";


            // Open in Chat Button
            const openButton = document.createElement("button");

            openButton.type = "button";
            openButton.textContent = "Open in Chat";
            openButton.className = "btn btn-primary";

            openButton.addEventListener("click", function () {

                sessionStorage.setItem(
                    "current_document_id",
                    doc.id
                );

                window.location.href = "/chat";

            });


            // Delete Button
            const deleteButton = document.createElement("button");

            deleteButton.type = "button";
            deleteButton.textContent = "Delete";
            deleteButton.className = "btn btn-danger";

            deleteButton.addEventListener("click", async function () {

                const confirmed = confirm(
                    `Are you sure you want to delete "${doc.filename}"?`
                );

                if (!confirmed) {
                    return;
                }

                deleteButton.disabled = true;
                deleteButton.textContent = "Deleting...";

                try {

                    const response = await fetch(
                        `/documents/${doc.id}`,
                        {
                            method: "DELETE",
                            headers: {
                                "Authorization": `Bearer ${token}`
                            }
                        }
                    );

                    if (response.status === 401) {

                        sessionStorage.removeItem("access_token");
                        window.location.href = "/login";

                        return;

                    }

                    if (!response.ok) {
                        throw new Error("Document deletion failed.");
                    }

                    // Clear selected document if deleted
                    const savedDocumentId =
                        sessionStorage.getItem("current_document_id");

                    if (String(savedDocumentId) === String(doc.id)) {

                        sessionStorage.removeItem("current_document_id");

                    }

                    // Refresh profile data
                    errorElement.hidden = true;

                    await loadProfileStats();

                } catch (error) {

                    alert(
                        "Unable to delete document. Please try again."
                    );

                    deleteButton.disabled = false;
                    deleteButton.textContent = "Delete";

                }

            });


            // Add Elements
            actions.appendChild(openButton);
            actions.appendChild(deleteButton);

            card.appendChild(name);
            card.appendChild(actions);

            documentList.appendChild(card);

        });

    }


    // Initialize Profile
    async function initializeProfile() {

        await loadProfile();

        await loadProfileStats();

    }

    initializeProfile();

});
