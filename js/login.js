document.addEventListener("DOMContentLoaded", () => {

    const API_URL =
        window.location.hostname === "localhost"
            ? "http://localhost:5000/api"
            : "https://campuslostfound-backend-hnq3.onrender.com/api";

    const form = document.getElementById("loginForm");

    form.addEventListener("submit", async (e) => {

        e.preventDefault();

        const email = document.getElementById("email").value.trim();
        const password = document.getElementById("password").value;

        const loginBtn = document.querySelector(".login-btn");

        loginBtn.disabled = true;
        loginBtn.innerHTML = "Signing In...";

        try {

            const response = await fetch(`${API_URL}/auth/login`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    email,
                    password
                })
            });

            const data = await response.json();

            if (response.ok && data.success) {

                // Save JWT
                localStorage.setItem("token", data.token);

                // Save User
                localStorage.setItem("user", JSON.stringify(data.user));

                alert("Login Successful!");

                window.location.href = "home.html";

            } else {

                alert(data.message || "Login Failed");

            }

        } catch (error) {

            console.error("Login Error:", error);

            alert("Unable to connect to server.");

        } finally {

            loginBtn.disabled = false;

            loginBtn.innerHTML = `
                <span class="material-icons-outlined">
                    login
                </span>
                Login
            `;

        }

    });

});
