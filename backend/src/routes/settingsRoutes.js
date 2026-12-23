
const express = require("express");
const router = express.Router();

const {
    getSettings,
    saveSettings
} = require("../controllers/settingsController");

// جلب إعدادات المتجر
router.get("/", getSettings);

// حفظ إعدادات المتجر
router.put("/", saveSettings);

module.exports = router;
