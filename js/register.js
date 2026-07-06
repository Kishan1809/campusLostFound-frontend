
document.addEventListener("DOMContentLoaded", () => {

    const API_URL = "https://campuslostfound-backend-hnq3.onrender.com/api";

    const form = document.getElementById("registerForm");

    form.addEventListener("submit", async (e) => {

        e.preventDefault();

        const fullName = document.getElementById("fullName").value.trim();
        const email = document.getElementById("email").value.trim();
        const phone = document.getElementById("phone").value.trim();
        const department = document.getElementById("department").value;
        const year = document.getElementById("year").value;
        const password = document.getElementById("password").value;
        const confirmPassword = document.getElementById("confirmPassword").value;

        if (password !== confirmPassword) {
            alert("Passwords do not match.");
            return;
        }

        const registerBtn = document.querySelector(".login-btn");

        registerBtn.disabled = true;
        registerBtn.innerHTML = "Creating Account...";

        try {

            const response = await fetch(`${API_URL}/auth/signup`, {

                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({

                    fullName,
                    email,
                    password,
                    phone,
                    department,
                    year

                })

            });

            const data = await response.json();

            if (response.ok && data.success) {

                alert("Registration successful! Please login.");

                window.location.href = "login.html";

            } else {

                alert(data.message || "Registration failed.");

            }

        } catch (error) {

            console.error(error);

            alert("Unable to connect to the server.");

        } finally {

            registerBtn.disabled = false;

            registerBtn.innerHTML = `
                <span class="material-icons-outlined">
                    person_add
                </span>
                Register
            `;

        }

    });

});
