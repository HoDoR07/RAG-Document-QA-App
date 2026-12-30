
const uploadForm = document.getElementById("upload-form");
const pdfInput = document.getElementById("pdf-file");
const fileName = document.getElementById("file-name");
const uploadButton = document.getElementById("upload-button");
const uploadStatus = document.getElementById("upload-status");
const uploadCard = document.querySelector(".upload-card");

const MAX_FILE_SIZE = 20 * 1024 * 1024;

const originalButtonText = uploadButton.textContent;


// Show upload messages
function showMessage(message, type) {
    uploadStatus.textContent = message;
    uploadStatus.className = "upload-status " + type;
}


// Validate selected PDF
function validatePDF(file) {

    if (!file) {
        showMessage("Please select a PDF file.", "error");
        return false;
    }

    const fileExtension = file.name.split(".").pop().toLowerCase();

    if (fileExtension !== "pdf") {
        showMessage("Only PDF files are allowed.", "error");
        return false;
    }

    if (file.size > MAX_FILE_SIZE) {
        showMessage("File size must not exceed 20 MB.", "error");
        return false;
    }

    if (file.size === 0) {
        showMessage("The selected file is empty.", "error");
        return false;
    }

    return true;
}


// Handle selected PDF
function handleFile(file) {

    uploadButton.disabled = true;

    if (!validatePDF(file)) {
        fileName.textContent = "PDF files only · Maximum size 20 MB";
        return;
    }

    fileName.textContent = file.name;
    uploadButton.disabled = false;

    showMessage(
        "PDF selected successfully. Ready to upload.",
        "success"
    );
}


// File selection
pdfInput.addEventListener("change", function () {

    const selectedFile = pdfInput.files[0];

    handleFile(selectedFile);

});


// Drag and drop
uploadCard.addEventListener("dragover", function (event) {

    event.preventDefault();

    uploadCard.classList.add("drag-active");

});


uploadCard.addEventListener("dragleave", function (event) {

    if (!uploadCard.contains(event.relatedTarget)) {
        uploadCard.classList.remove("drag-active");
    }

});


uploadCard.addEventListener("drop", function (event) {

    event.preventDefault();

    uploadCard.classList.remove("drag-active");

    const droppedFile = event.dataTransfer.files[0];

    if (!droppedFile) return;

    const dataTransfer = new DataTransfer();

    dataTransfer.items.add(droppedFile);

    pdfInput.files = dataTransfer.files;

    handleFile(droppedFile);

});


// Upload PDF to FastAPI
uploadForm.addEventListener("submit", async function (event) {

    event.preventDefault();

    const selectedFile = pdfInput.files[0];

    if (!validatePDF(selectedFile)) {
        return;
    }


    // Check login token
    const accessToken = sessionStorage.getItem("access_token");

    if (!accessToken) {

        showMessage(
            "Please login before uploading a document.",
            "error"
        );

        setTimeout(function () {
            window.location.href = "/login";
        }, 1200);

        return;
    }


    // Prepare PDF data
    const formData = new FormData();

    formData.append("file", selectedFile);


    // Disable button during upload
    uploadButton.disabled = true;
    uploadButton.textContent = "Uploading...";

    showMessage(
        "Uploading and processing your PDF. Please wait...",
        "success"
    );


    try {

        // Send authenticated upload request
        const response = await fetch("/documents/upload", {

            method: "POST",

            headers: {
                "Authorization": "Bearer " + accessToken
            },

            body: formData

        });


        const data = await response.json();


        // Handle API errors
        if (!response.ok) {

            if (response.status === 401) {

                sessionStorage.removeItem("access_token");

                showMessage(
                    "Your session has expired. Please login again.",
                    "error"
                );

                setTimeout(function () {
                    window.location.href = "/login";
                }, 1200);

                return;
            }

            const errorMessage =
                typeof data.detail === "string"
                    ? data.detail
                    : "PDF upload failed. Please try again.";

            showMessage(errorMessage, "error");

            return;
        }


        // Successful upload
        showMessage(
            data.message || "PDF uploaded successfully!",
            "success"
        );

        fileName.textContent =
            data.filename || selectedFile.name;

        // Save document ID for the next workflow step
        sessionStorage.setItem(
            "current_document_id",
            data.id
        );
        window.location.href = "/chat";

        pdfInput.value = "";


    } catch (error) {

        showMessage(
            "Unable to connect to the server. Please try again.",
            "error"
        );

    } finally {

        uploadButton.disabled = false;
        uploadButton.textContent = originalButtonText;

    }

});
