
const pool = require("../config/database");

const {
    saveProductImage,
    deleteProductImage
} = require("../services/imageService");

const STORE_ID = Number(process.env.STORE_ID);

// التحقق من رقم المنتج
const getValidProductId = (id) => {
    const productId = Number(id);

    return Number.isInteger(productId) && productId > 0
        ? productId
        : null;
};

// التحقق من بيانات المنتج
const validateProductData = async (data, isUpdate = false) => {
    const {
        name,
        description,
        price,
        unit,
        image_url,
        available,
        category_id,
        sizes
    } = data;

    const errors = {};

    if (!isUpdate || name !== undefined) {
        if (
            typeof name !== "string" ||
            name.trim() === "" ||
            name.trim().length > 150
        ) {
            errors.name = "اسم المنتج مطلوب ويجب ألا يتجاوز 150 حرفاً";
        }
    }

    let productPrice;

    if (!isUpdate || price !== undefined) {
        const validPriceInput =
            typeof price === "number" ||
            (typeof price === "string" && price.trim() !== "");

        productPrice = validPriceInput ? Number(price) : NaN;

        if (
            !validPriceInput ||
            !Number.isFinite(productPrice) ||
            productPrice < 0
        ) {
            errors.price = "السعر غير صالح";
        }
    }

    let productUnit = unit;

    if (unit !== undefined) {
        if (!["kg", "piece"].includes(unit)) {
            errors.unit = "وحدة البيع يجب أن تكون kg أو piece";
        }
    } else if (!isUpdate) {
        productUnit = "kg";
    }

    if (
        description !== undefined &&
        description !== null &&
        typeof description !== "string"
    ) {
        errors.description = "وصف المنتج غير صالح";
    }

    if (
        image_url !== undefined &&
        image_url !== null &&
        typeof image_url !== "string"
    ) {
        errors.image_url = "مسار الصورة غير صالح";
    }

    let productAvailable = available;

    if (available !== undefined) {
        if (available === "true") {
            productAvailable = true;
        } else if (available === "false") {
            productAvailable = false;
        } else if (typeof available !== "boolean") {
            errors.available = "حالة توفر المنتج غير صالحة";
        }
    }

    let categoryId;

    if (category_id !== undefined) {
        if (category_id === null || category_id === "") {
            categoryId = null;
        } else {
            categoryId = Number(category_id);

            if (!Number.isInteger(categoryId) || categoryId <= 0) {
                errors.category_id = "رقم التصنيف غير صالح";
            } else {
                const categoryResult = await pool.query(
                    "SELECT id FROM categories WHERE id = $1 AND store_id = $2",
                    [categoryId, STORE_ID]
                );

                if (categoryResult.rows.length === 0) {
                    errors.category_id = "التصنيف غير موجود";
                }
            }
        }
    } else if (!isUpdate) {
        categoryId = null;
    }

    let productSizes = sizes;

    if (sizes !== undefined) {
        let parsedSizes = sizes;

        if (typeof sizes === "string") {
            try {
                parsedSizes = JSON.parse(sizes);
            } catch {
                parsedSizes = null;
            }
        }

        if (
            !Array.isArray(parsedSizes) ||
            !parsedSizes.every(size =>
                ["رقيقة", "متوسطة", "خشينة"].includes(size)
            ) ||
            new Set(parsedSizes).size !== parsedSizes.length
        ) {
            errors.sizes = "خيارات الأحجام غير صالحة";
        } else {
            productSizes = parsedSizes;
        }
    } else if (!isUpdate) {
        productSizes = [];
    }
    return {
        errors,
        values: {
            name: name?.trim(),
            description: description?.trim() || null,
            price: productPrice,
            unit: productUnit,
            image_url: image_url?.trim() || null,

            available: productAvailable,
            categoryId,
            sizes: productSizes
        }
    };
};

// جلب جميع المنتجات مع اسم التصنيف
const getProducts = async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT
                p.*,
                c.name AS category_name
             FROM products p
             LEFT JOIN categories c
                ON c.id = p.category_id
                AND c.store_id = p.store_id
             WHERE p.store_id = $1
             ORDER BY p.id DESC`,
            [STORE_ID]
        );

        return res.json({
            success: true,
            products: result.rows
        });

    } catch (error) {
        console.error("Error fetching products:", error.message);

        return res.status(500).json({
            success: false,
            message: "حدث خطأ أثناء جلب المنتجات"
        });
    }
};

// جلب منتج واحد
const getProductById = async (req, res) => {
    try {
        const productId = getValidProductId(req.params.id);

        if (!productId) {
            return res.status(400).json({
                success: false,
                message: "رقم المنتج غير صالح"
            });
        }

        const result = await pool.query(
            `SELECT * FROM products
             WHERE id = $1 AND store_id = $2`,
            [productId, STORE_ID]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "المنتج غير موجود"
            });
        }

        return res.json({
            success: true,
            product: result.rows[0]
        });

    } catch (error) {
        console.error("Error fetching product:", error.message);

        return res.status(500).json({
            success: false,
            message: "حدث خطأ أثناء جلب المنتج"
        });
    }
};

// إضافة منتج جديد
const createProduct = async (req, res) => {
    let newImageUrl = null;

    try {
        const { errors, values } = await validateProductData(req.body);

        if (Object.keys(errors).length > 0) {
            return res.status(400).json({
                success: false,
                message: "بيانات المنتج غير صالحة",
                errors
            });
        }

        if (req.file) {
            newImageUrl = await saveProductImage(req.file);
            values.image_url = newImageUrl;
        }

        const result = await pool.query(

            [`INSERT INTO products
               (store_id, name, description, price, unit, image_url, available, category_id, sizes)
               VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
               RETURNING *`,
                STORE_ID,
                values.name,
                values.description,
                values.price,
                values.unit,
                values.image_url,
                values.available ?? true,
                values.categoryId,
                values.sizes

            ]);

        return res.status(201).json({
            success: true,
            message: "تمت إضافة المنتج بنجاح",
            product: result.rows[0]
        });

    } catch (error) {
        console.error("Error creating product:", error.message);

        if (newImageUrl) {
            await deleteProductImage(newImageUrl).catch(console.error);
        }

        return res.status(500).json({
            success: false,
            message: "حدث خطأ أثناء إضافة المنتج"
        });
    }
};

// تعديل منتج
const updateProduct = async (req, res) => {
    let newImageUrl = null;

    try {
        const productId = getValidProductId(req.params.id);

        if (!productId) {
            return res.status(400).json({
                success: false,
                message: "رقم المنتج غير صالح"
            });
        }

        const existingResult = await pool.query(
            `SELECT * FROM products
             WHERE id = $1 AND store_id = $2`,
            [productId, STORE_ID]
        );

        if (existingResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "المنتج غير موجود"
            });
        }

        const allowedFields = [
            "name",
            "description",
            "price",
            "unit",
            "image_url",
            "available",
            "category_id",
            "sizes"
        ];

        const hasData = allowedFields.some(
            (field) => Object.prototype.hasOwnProperty.call(req.body, field)
        );

        if (!hasData && !req.file) {
            return res.status(400).json({
                success: false,
                message: "لم يتم إرسال أي بيانات للتعديل"
            });
        }

        const existing = existingResult.rows[0];

        const mergedData = {
            name: req.body.name ?? existing.name,
            description: Object.prototype.hasOwnProperty.call(req.body, "description")
                ? req.body.description
                : existing.description,
            price: req.body.price ?? existing.price,
            unit: req.body.unit ?? existing.unit,
            image_url: existing.image_url,
            available: req.body.available ?? existing.available,
            category_id: Object.prototype.hasOwnProperty.call(req.body, "category_id")
                ? req.body.category_id
                : existing.category_id,
            sizes: Object.prototype.hasOwnProperty.call(req.body, "sizes")
                ? req.body.sizes
                : existing.sizes
        };


        const { errors, values } = await validateProductData(mergedData, true);
        if (Object.keys(errors).length > 0) {
            return res.status(400).json({
                success: false,
                message: "بيانات المنتج غير صالحة",
                errors
            });
        }

        if (req.file) {
            newImageUrl = await saveProductImage(req.file);
            values.image_url = newImageUrl;
        }

        const result = await pool.query(
             `UPDATE products
             SET name = $1,
             description = $2,
             price = $3,
             unit = $4,
             image_url = $5,
              available = $6,
             category_id = $7,
             sizes = $8,
             updated_at = CURRENT_TIMESTAMP
             WHERE id = $9 AND store_id = $10
             RETURNING *`,
            [
                values.name,
                values.description,
                values.price,
                values.unit,
                values.image_url,
                values.available,
                values.categoryId,
                values.sizes,
                productId,
                STORE_ID
            ]
        );

        if (newImageUrl && existing.image_url) {
            await deleteProductImage(existing.image_url).catch((error) => {
                console.error("Could not delete old product image:", error.message);
            });
        }

        return res.json({
            success: true,
            message: "تم تعديل المنتج بنجاح",
            product: result.rows[0]
        });

    } catch (error) {
        console.error("Error updating product:", error.message);

        if (newImageUrl) {
            await deleteProductImage(newImageUrl).catch(console.error);
        }

        return res.status(500).json({
            success: false,
            message: "حدث خطأ أثناء تعديل المنتج"
        });
    }
};

// حذف منتج
const deleteProduct = async (req, res) => {
    try {
        const productId = getValidProductId(req.params.id);

        if (!productId) {
            return res.status(400).json({
                success: false,
                message: "رقم المنتج غير صالح"
            });
        }

        const result = await pool.query(
            `DELETE FROM products
             WHERE id = $1 AND store_id = $2
             RETURNING id, image_url`,
            [productId, STORE_ID]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "المنتج غير موجود"
            });
        }

        if (result.rows[0].image_url) {
            await deleteProductImage(result.rows[0].image_url).catch((error) => {
                console.error("Could not delete product image:", error.message);
            });
        }

        return res.json({
            success: true,
            message: "تم حذف المنتج بنجاح"
        });

    } catch (error) {
        console.error("Error deleting product:", error.message);

        return res.status(500).json({
            success: false,
            message: "حدث خطأ أثناء حذف المنتج"
        });
    }
};

// تصدير الدوال
module.exports = {
    getProducts,
    getProductById,
    createProduct,
    updateProduct,
    deleteProduct
}
