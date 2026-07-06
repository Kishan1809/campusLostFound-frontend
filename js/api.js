//const API = "https://campuslostfound-backend-hnq3.onrender.com";


const API =
    window.location.hostname === "localhost"
        ? "http://localhost:5000/api"
        : "https://campuslostfound-backend-hnq3.onrender.com/api";

const UPLOADS =
    window.location.hostname === "localhost"
        ? "http://localhost:5000/uploads"
        : "https://campuslostfound-backend-hnq3.onrender.com/uploads";

window.API = API;
window.UPLOADS = UPLOADS;
