
// =====================================
// DOM ELEMENTS
// =====================================

const documentList = document.getElementById("document-list");
const conversationList = document.getElementById("conversation-list");

const selectedDocument = document.getElementById("selected-document");
const chatMessages = document.getElementById("chat-messages");

const newChatButton = document.getElementById("new-chat-button");

const chatForm = document.getElementById("chat-form");
const questionInput = document.getElementById("question-input");
const sendButton = document.getElementById("send-button");


// =====================================
// AUTHENTICATION
// =====================================

const accessToken = sessionStorage.getItem("access_token");

if (!accessToken) {
    window.location.href = "/login";
}


// =====================================
// APPLICATION STATE
// =====================================

let documents = [];
let conversations = [];

let currentDocumentId = null;
let currentConversationId = null;


// =====================================
// API REQUEST HELPER
// =====================================

async function apiRequest(url, options = {}) {

    const response = await fetch(url, {

        ...options,

        headers: {
            ...options.headers,
            "Authorization": "Bearer " + accessToken
        }

    });

    if (response.status === 401) {

        sessionStorage.removeItem("access_token");

        window.location.href = "/login";

        throw new Error("Session expired. Please login again.");

    }

    return response;

}


// =====================================
// FETCH USER DOCUMENTS
// =====================================

async function loadDocuments() {

    try {

        const response = await apiRequest("/documents/");

        if (!response.ok) {
            throw new Error("Unable to load documents.");
        }

        const data = await response.json();

        documents = data.documents || [];

        displayDocuments();

        const savedDocumentId = sessionStorage.getItem("current_document_id");

        if (savedDocumentId) {
            const uploadedDocument = documents.find(
                doc => String(doc.id) === String(savedDocumentId)
            );

            if (uploadedDocument) {
                selectDocument(uploadedDocument);
            }
        }

    } catch (error) {

        documentList.textContent = "Unable to load documents.";

        console.error("Document loading error:", error);

    }

}


// =====================================
// DISPLAY DOCUMENTS
// =====================================

function displayDocuments() {

    documentList.replaceChildren();

    if (documents.length === 0) {

        const message = document.createElement("p");

        message.className = "sidebar-empty";
        message.textContent = "No documents uploaded yet.";

        documentList.appendChild(message);

        return;

    }

    documents.forEach(function (doc) {

        const button = document.createElement("button");

        button.type = "button";
        button.className = "document-item";

        if (String(doc.id) === String(currentDocumentId)) {
            button.classList.add("active");
        }

        const icon = document.createElement("span");

        icon.textContent = "PDF";

        const name = document.createElement("span");

        name.textContent = doc.filename;

        button.appendChild(icon);
        button.appendChild(name);

        button.addEventListener("click", function () {

            selectDocument(doc);

        });

        documentList.appendChild(button);

    });

}


// =====================================
// SELECT DOCUMENT
// =====================================

function selectDocument(doc) {

    currentDocumentId = doc.id;

    currentConversationId = null;

    sessionStorage.setItem(
        "current_document_id",
        doc.id
    );

    sessionStorage.removeItem("current_conversation_id");

    const title = selectedDocument.querySelector(".document-title");

    title.textContent = doc.filename;

    const subtitle = selectedDocument.querySelector("span");

    subtitle.textContent = "Selected document";

    displayDocuments();

    displayConversations();

    chatMessages.replaceChildren();

    showWelcomeMessage();

    updateSendButton();

}


// =====================================
// WELCOME MESSAGE
// =====================================

function showWelcomeMessage() {

    const container = document.createElement("div");

    container.className = "welcome-message";

    const heading = document.createElement("h2");

    heading.textContent = "Ready to explore your document?";

    const description = document.createElement("p");

    description.textContent =
        "Start a new conversation and ask questions about your uploaded PDF.";

    container.appendChild(heading);
    container.appendChild(description);

    chatMessages.appendChild(container);

}


// =====================================
// CREATE NEW CONVERSATION
// =====================================

async function createNewConversation() {

    if (!currentDocumentId) {

        alert("Please select a PDF document first.");

        return;

    }

    newChatButton.disabled = true;
    newChatButton.textContent = "Creating...";

    try {

        const selectedDoc = documents.find(function (item) {

            return String(item.id) === String(currentDocumentId);

        });

        const conversationTitle = selectedDoc
            ? "Chat - " + selectedDoc.filename
            : "New Conversation";


        const response = await apiRequest("/chat/conversations", {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({

                document_id: currentDocumentId,

                title: conversationTitle

            })

        });


        const data = await response.json();

        if (!response.ok) {

            throw new Error(
                typeof data.detail === "string"
                    ? data.detail
                    : "Unable to create conversation."
            );

        }


        // Get the conversation ID
        const newConversationId =
            data.id || data.conversation_id || data.conversation?.id;

        if (!newConversationId) {

            throw new Error("Conversation ID missing in server response.");

        }


        currentConversationId = newConversationId;

        sessionStorage.setItem(
            "current_conversation_id",
            newConversationId
        );

        updateSendButton();

        chatMessages.replaceChildren();

        showWelcomeMessage();

        await loadConversations();

    } catch (error) {

        alert(error.message);

        console.error("Conversation creation error:", error);

    } finally {

        newChatButton.disabled = false;
        newChatButton.textContent = "+ New Conversation";

    }

}


// =====================================
// NEW CHAT BUTTON EVENT
// =====================================

newChatButton.addEventListener("click", function () {

    createNewConversation();

});


// =====================================
// FETCH USER CONVERSATIONS
// =====================================

async function loadConversations() {

    try {

        const response = await apiRequest("/chat/conversations");

        if (!response.ok) {
            throw new Error("Unable to load conversations.");
        }

        const data = await response.json();

        conversations = data.conversations || [];

        displayConversations();

    } catch (error) {

        conversationList.textContent = "Unable to load conversations.";

        console.error("Conversation loading error:", error);

    }

}


// =====================================
// DISPLAY CONVERSATIONS
// =====================================

function displayConversations() {

    conversationList.replaceChildren();

    if (conversations.length === 0) {

        const message = document.createElement("p");

        message.className = "sidebar-empty";
        message.textContent = "No conversations yet.";

        conversationList.appendChild(message);

        return;

    }

    conversations.forEach(function (conversation) {

        const button = document.createElement("button");

        button.type = "button";
        button.className = "conversation-item";

        if (String(conversation.id) === String(currentConversationId)) {
            button.classList.add("active");
        }

        const icon = document.createElement("span");

        icon.textContent = "✦";

        const title = document.createElement("span");

        title.textContent = conversation.title;

        button.appendChild(icon);
        button.appendChild(title);

        button.addEventListener("click", function () {

            openConversation(conversation);

        });

        conversationList.appendChild(button);

    });

}


// =====================================
// OPEN PREVIOUS CONVERSATION
// =====================================

async function openConversation(conversation) {

    currentConversationId = conversation.id;
    currentDocumentId = conversation.document_id;

    sessionStorage.setItem(
        "current_conversation_id",
        conversation.id
    );

    sessionStorage.setItem(
        "current_document_id",
        conversation.document_id
    );

    const selectedDoc = documents.find(function (item) {

        return String(item.id) === String(conversation.document_id);

    });

    if (selectedDoc) {

        const title = selectedDocument.querySelector(".document-title");

        const subtitle = selectedDocument.querySelector("span");

        title.textContent = selectedDoc.filename;

        subtitle.textContent = "Selected document";

    }

    displayDocuments();

    displayConversations();

    updateSendButton();

    chatMessages.replaceChildren();

    const loadingMessage = document.createElement("div");

    loadingMessage.className = "welcome-message";
    loadingMessage.textContent = "Loading conversation...";

    chatMessages.appendChild(loadingMessage);

    try {

        const response = await apiRequest(
            "/chat/conversations/" + conversation.id + "/messages"
        );

        if (!response.ok) {
            throw new Error("Unable to load conversation messages.");
        }

        const data = await response.json();

        const messages = Array.isArray(data)
            ? data
            : data.messages || [];

        chatMessages.replaceChildren();

        if (messages.length === 0) {

            showWelcomeMessage();

            return;

        }

        messages.forEach(function (message) {

            displayMessage(message.role, message.content);

        });

        chatMessages.scrollTop = chatMessages.scrollHeight;

    } catch (error) {

        chatMessages.replaceChildren();

        const errorMessage = document.createElement("p");

        errorMessage.className = "sidebar-empty";
        errorMessage.textContent = error.message;

        chatMessages.appendChild(errorMessage);

        console.error("Opening conversation error:", error);

    }

}


// =====================================
// CREATE MESSAGE ELEMENT
// =====================================

function displayMessage(role, content) {

    const messageContainer = document.createElement("div");

    messageContainer.className =
        role === "user" ? "message user" : "message assistant";

    const label = document.createElement("span");

    label.className = "message-label";

    label.textContent =
        role === "user" ? "YOU" : "RAG AI";

    const messageText = document.createElement("div");

    messageText.textContent = content;

    messageContainer.appendChild(label);
    messageContainer.appendChild(messageText);

    chatMessages.appendChild(messageContainer);

}


// =====================================
// UPDATE SEND BUTTON
// =====================================

function updateSendButton() {

    sendButton.disabled =
        !currentConversationId ||
        questionInput.value.trim() === "";

}


// =====================================
// SEND QUESTION TO RAG BACKEND
// =====================================

chatForm.addEventListener("submit", async function (event) {

    event.preventDefault();

    const question = questionInput.value.trim();

    if (!question) {
        return;
    }

    if (!currentConversationId) {

        alert("Please create or select a conversation first.");

        return;

    }

    displayMessage("user", question);

    questionInput.value = "";

    questionInput.style.height = "45px";

    updateSendButton();

    chatMessages.scrollTop = chatMessages.scrollHeight;

    questionInput.disabled = true;

    sendButton.disabled = true;
    sendButton.textContent = "Thinking...";


    const loadingMessage = document.createElement("div");

    loadingMessage.className = "message assistant";

    loadingMessage.textContent = "Thinking about your question...";

    chatMessages.appendChild(loadingMessage);

    chatMessages.scrollTop = chatMessages.scrollHeight;


    try {

        const response = await apiRequest("/chat/ask", {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({

                conversation_id: currentConversationId,

                question: question

            })

        });


        const data = await response.json();

        if (!response.ok) {

            throw new Error(
                typeof data.detail === "string"
                    ? data.detail
                    : "Unable to generate an answer."
            );

        }

        loadingMessage.remove();

        displayMessage("assistant", data.answer);

        chatMessages.scrollTop = chatMessages.scrollHeight;

    } catch (error) {

        loadingMessage.remove();

        displayMessage(
            "assistant",
            "Sorry, something went wrong: " + error.message
        );

        console.error("Chat error:", error);

    } finally {

        questionInput.disabled = false;

        sendButton.textContent = "Send";

        updateSendButton();

        questionInput.focus();

    }

});


// =====================================
// QUESTION INPUT EVENT
// =====================================

questionInput.addEventListener("input", function () {

    updateSendButton();

    questionInput.style.height = "auto";

    questionInput.style.height =
        Math.min(questionInput.scrollHeight, 130) + "px";

});


// =====================================
// KEYBOARD CONTROLS
// =====================================

questionInput.addEventListener("keydown", function (event) {

    if (event.key === "Enter" && !event.shiftKey) {

        event.preventDefault();

        if (!sendButton.disabled) {

            chatForm.requestSubmit();

        }

    }

});


// =====================================
// INITIALIZE CHAT PAGE
// =====================================

async function initializeChatPage() {

    if (!accessToken) {
        return;
    }

    await loadDocuments();

    await loadConversations();

    updateSendButton();

}

initializeChatPage();
