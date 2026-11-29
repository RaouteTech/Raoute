const promptForm = document.querySelector(".prompt-form");
const promptInput = promptForm.querySelector(".prompt-input");
const sendPromptBtn = document.querySelector("#send-prompt-btn");
const fileInput = promptForm.querySelector("#file-input");
const fileUploadWrapper = promptForm.querySelector(".file-upload-wrapper");
const themeToggle = document.querySelector("#theme-toggle-btn");

// Storage key dùng chung với planning.js
const HANDOFF_KEY = "raoute_initial_query";

// Biến lưu trữ dữ liệu file tạm thời
let attachedFile = {};

// Chuyển hướng sang trang planner kèm dữ liệu query và file (nếu có)
const goToPlanner = (query, destination = "") => {
    if (!query && !attachedFile.data) return;

    const payload = {
        query: query || "",
        destination: destination || "",
        file: attachedFile
    };

    sessionStorage.setItem(HANDOFF_KEY, JSON.stringify(payload));
    window.location.href = "planning.html";
};

// Xử lý gửi form
const handleFormSubmit = (e) => {
    e.preventDefault();
    const userMessage = promptInput.value.trim();
    goToPlanner(userMessage);
};

// Xử lý tải file lên và đọc dữ liệu Base64
fileInput.addEventListener("change", () => {
    const file = fileInput.files[0];
    if (!file) return;

    const isImage = file.type.startsWith("image/");
    const reader = new FileReader();

    reader.onload = (e) => {
        fileInput.value = "";
        const base64String = e.target.result.split(",")[1];
        
        fileUploadWrapper.querySelector(".file-preview").src = e.target.result;
        fileUploadWrapper.classList.add("active", isImage ? "img-attached" : "file-attached");

        // Lưu thông tin file đầy đủ để gửi sang planning.html
        attachedFile = {
            fileName: file.name,
            data: base64String,
            mime_type: file.type,
            isImage
        };
    };

    reader.readAsDataURL(file);
});

// Hủy file đã chọn
document.querySelector("#cancel-file-btn")?.addEventListener("click", () => {
    attachedFile = {};
    fileUploadWrapper.classList.remove("active", "img-attached", "file-attached");
});

// Xóa dữ liệu handoff và reset ô nhập
document.querySelector("#delete-chats-btn")?.addEventListener("click", () => {
    sessionStorage.removeItem(HANDOFF_KEY);
    attachedFile = {};
    promptInput.value = "";
    fileUploadWrapper.classList.remove("active", "img-attached", "file-attached");
});

// Xử lý sự kiện click cho Suggestions
document.querySelectorAll(".suggestions-item").forEach(item => {
    item.addEventListener("click", () => {
        const query = item.dataset.query || item.querySelector(".text")?.textContent || "";
        goToPlanner(query, item.dataset.destination);
    });
});

// Xử lý sự kiện click cho Recommended trip cards
document.querySelectorAll(".recommended-items").forEach(item => {
    item.addEventListener("click", () => {
        const query = item.dataset.query || item.querySelector(".text")?.textContent || "";
        goToPlanner(query, item.dataset.destination);
    });
});

// Xử lý sự kiện click cho "Find your next trip" cards (destinations & occasions)
document.querySelectorAll(".finder-card").forEach(card => {
    card.addEventListener("click", () => {
        const query = card.dataset.query || card.querySelector("h3")?.textContent || "";
        goToPlanner(query, card.dataset.destination);
    });
});

// Xử lý sự kiện click cho các link "Top States" ở footer
document.querySelectorAll(".footer-quick-link").forEach(link => {
    link.addEventListener("click", (e) => {
        e.preventDefault();
        goToPlanner(link.dataset.query || link.textContent, link.dataset.destination);
    });
});

// Ẩn/hiện thanh công cụ trên giao diện mobile khi focus vào ô input
document.addEventListener("click", ({ target }) => {
    const wrapper = document.querySelector(".prompt-wrapper");
    if (!wrapper) return;

    const shouldHide = target.classList.contains("prompt-input") || 
        (wrapper.classList.contains("hide-controls") && (target.id === "add-file-btn" || target.id === "stop-response-btn"));
    
    wrapper.classList.toggle("hide-controls", shouldHide);
});

// Xử lý chuyển đổi giao diện Sáng / Tối (Dark / Light mode)
const isLightTheme = localStorage.getItem("themeColor") !== "dark_mode";
document.body.classList.toggle("light-theme", isLightTheme);
if (themeToggle) {
    themeToggle.classList.replace(isLightTheme ? "fa-moon" : "fa-sun", isLightTheme ? "fa-sun" : "fa-moon");

    themeToggle.addEventListener("click", () => {
        const isLight = document.body.classList.toggle("light-theme");
        localStorage.setItem("themeColor", isLight ? "light_mode" : "dark_mode");
        themeToggle.classList.replace(isLight ? "fa-moon" : "fa-sun", isLight ? "fa-sun" : "fa-moon");
    });
}

// Gán sự kiện cho form và các nút
promptForm.addEventListener("submit", handleFormSubmit);
sendPromptBtn.addEventListener("click", handleFormSubmit);
promptForm.querySelector("#add-file-btn")?.addEventListener("click", () => fileInput.click());