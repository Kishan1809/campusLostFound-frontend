
document.addEventListener("DOMContentLoaded", () => {

    const API_URL = "https://campuslostfound-backend-hnq3.onrender.com/api";

    const form = document.getElementById("reportForm");
    const imageInput = document.getElementById("imageInput");
    const preview = document.getElementById("previewImage");
    const uploadContent = document.getElementById("uploadContent");

    // ----------------------
    // Image Preview
    // ----------------------

    imageInput.addEventListener("change", () => {

        const file = imageInput.files[0];

        if (!file) return;

        const reader = new FileReader();

        reader.onload = function (e) {

            preview.src = e.target.result;
            preview.classList.add("show");
            uploadContent.classList.add("hide-upload");

        };

        reader.readAsDataURL(file);

    });

    // ----------------------
    // Submit Form
    // ----------------------

    form.addEventListener("submit", async (e) => {

        e.preventDefault();

        const token = localStorage.getItem("token");

        if (!token) {
            alert("Please login first.");
            return;
        }

        const formData = new FormData();

        formData.append("title", document.getElementById("title").value);
        formData.append("description", document.getElementById("description").value);
        formData.append("type", document.getElementById("type").value);
        formData.append("category", document.getElementById("category").value);
        formData.append("location", document.getElementById("location").value);
        formData.append("date", document.getElementById("date").value);
        formData.append("contact", document.getElementById("contact").value);

        const imageFile = document.getElementById("imageInput").files[0];
        if (imageFile) {
            formData.append("image", imageFile);
        }

        console.log("Submitting report...");

        try {

            const response = await fetch(`${API_URL}/items`, {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${token}`
                },
                body: formData
            });

            const data = await response.json();

            console.log(data);

            if (response.ok) {

                alert("Report submitted successfully!");

                window.location.href = "home.html";

            } else {

                alert(data.message || "Failed to submit report.");

            }

        } catch (error) {

            console.error(error);

            alert("Unable to connect to the server.");

        }

    });

});

