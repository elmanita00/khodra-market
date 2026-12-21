
require("dotenv").config({ path: __dirname + "/.env" });

const express = require("express");
const cors = require("cors");
const path = require("path");
const pool = require("./src/config/database");

pool.query("SELECT NOW()")
    .then(() => {
        console.log("PostgreSQL connected successfully 🌿");
    })
    .catch((error) => {
        console.error("Database connection failed:", error.message);
    });

const app = express();

app.use(cors());

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const PORT = 3000;

// إتاحة صور المنتجات للمتصفح
app.use(
    "/uploads",
    express.static(path.join(__dirname, "uploads"))
);

// استدعاء المسارات
const statusRoutes = require("./src/routes/statusRoutes");
const productRoutes = require("./src/routes/productRoutes");
const orderRoutes = require("./src/routes/orderRoutes");
const categoryRoutes = require("./src/routes/categoryRoutes");
const faqRoutes = require("./src/routes/faqRoutes");

// الصفحة الرئيسية
app.get("/", (req, res) => {
    res.send("Welcome to Khodra Market 🌿");
});

// ربط المسارات
app.use("/api/status", statusRoutes);
app.use("/api/products", productRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/faqs", faqRoutes);
// تشغيل السيرفر
app.listen(PORT, () => {
    console.log(`Khodra Market server is running on port ${PORT}`);
});
