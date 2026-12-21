
const express = require("express");
const router = express.Router();

const {
    getCategories,
    createCategory,
    updateCategory,
    deleteCategory
} = require("../controllers/categoriesController");

// جلب جميع التصنيفات
router.get("/", getCategories);

// إضافة تصنيف
router.post("/", createCategory);

// تعديل تصنيف
router.put("/:id", updateCategory);

// حذف تصنيف
router.delete("/:id", deleteCategory);

module.exports = router;
