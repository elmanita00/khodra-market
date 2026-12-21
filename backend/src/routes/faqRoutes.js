
const express = require("express");
const router = express.Router();

const {
    getFaqs,
    saveFaqs
} = require("../controllers/faqsController");

// جلب الأسئلة الشائعة
router.get("/", getFaqs);

// حفظ الأسئلة الشائعة
router.put("/", saveFaqs);

module.exports = router;
