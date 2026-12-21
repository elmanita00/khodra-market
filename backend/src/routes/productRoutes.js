
const express = require("express");

const router = express.Router();

const uploadProductImage = require("../middleware/uploadImage");

const {
    getProducts,
    getProductById,
    createProduct,
    updateProduct,
    deleteProduct
} = require("../controllers/productsController");

router.get("/", getProducts);
router.get("/:id", getProductById);

// إضافة منتج مع صورة اختيارية
router.post("/", uploadProductImage, createProduct);

// تعديل منتج مع إمكانية تغيير صورته
router.put("/:id", uploadProductImage, updateProduct);

router.delete("/:id", deleteProduct);

module.exports = router;
