
const pool = require("../config/database");

const STORE_ID = Number(process.env.STORE_ID);

// التحقق من رقم التصنيف
const getValidCategoryId = (id) => {
    const categoryId = Number(id);

    return Number.isInteger(categoryId) && categoryId > 0
        ? categoryId
        : null;
};

// التحقق من اسم التصنيف
const validateCategoryName = (name) => {
    if (
        typeof name !== "string" ||
        name.trim() === "" ||
        name.trim().length > 100
    ) {
        return null;
    }

    return name.trim();
};

// جلب جميع التصنيفات
const getCategories = async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT id, store_id, name, created_at
             FROM categories
             WHERE store_id = $1
             ORDER BY id DESC`,
            [STORE_ID]
        );

        return res.json({
            success: true,
            categories: result.rows
        });

    } catch (error) {
        console.error("Error fetching categories:", error.message);

        return res.status(500).json({
            success: false,
            message: "حدث خطأ أثناء جلب التصنيفات"
        });
    }
};

// إضافة تصنيف
const createCategory = async (req, res) => {
    try {
        const name = validateCategoryName(req.body.name);

        if (!name) {
            return res.status(400).json({
                success: false,
                message: "اسم التصنيف مطلوب ولا يجب أن يتجاوز 100 حرف"
            });
        }

        const duplicate = await pool.query(
            `SELECT id FROM categories
             WHERE store_id = $1 AND LOWER(name) = LOWER($2)`,
            [STORE_ID, name]
        );

        if (duplicate.rows.length > 0) {
            return res.status(409).json({
                success: false,
                message: "هذا التصنيف موجود من قبل"
            });
        }

        const result = await pool.query(
            `INSERT INTO categories (store_id, name)
             VALUES ($1, $2)
             RETURNING *`,
            [STORE_ID, name]
        );

        return res.status(201).json({
            success: true,
            message: "تمت إضافة التصنيف بنجاح",
            category: result.rows[0]
        });

    } catch (error) {
        console.error("Error creating category:", error.message);

        return res.status(500).json({
            success: false,
            message: "حدث خطأ أثناء إضافة التصنيف"
        });
    }
};

// تعديل تصنيف
const updateCategory = async (req, res) => {
    try {
        const categoryId = getValidCategoryId(req.params.id);
        const name = validateCategoryName(req.body.name);

        if (!categoryId) {
            return res.status(400).json({
                success: false,
                message: "رقم التصنيف غير صالح"
            });
        }

        if (!name) {
            return res.status(400).json({
                success: false,
                message: "اسم التصنيف غير صالح"
            });
        }

        const existing = await pool.query(
            `SELECT id FROM categories
             WHERE id = $1 AND store_id = $2`,
            [categoryId, STORE_ID]
        );

        if (existing.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "التصنيف غير موجود"
            });
        }

        const duplicate = await pool.query(
            `SELECT id FROM categories
             WHERE store_id = $1
             AND LOWER(name) = LOWER($2)
             AND id != $3`,
            [STORE_ID, name, categoryId]
        );

        if (duplicate.rows.length > 0) {
            return res.status(409).json({
                success: false,
                message: "يوجد تصنيف آخر بهذا الاسم"
            });
        }

        const result = await pool.query(
            `UPDATE categories
             SET name = $1
             WHERE id = $2 AND store_id = $3
             RETURNING *`,
            [name, categoryId, STORE_ID]
        );

        return res.json({
            success: true,
            message: "تم تعديل التصنيف بنجاح",
            category: result.rows[0]
        });

    } catch (error) {
        console.error("Error updating category:", error.message);

        return res.status(500).json({
            success: false,
            message: "حدث خطأ أثناء تعديل التصنيف"
        });
    }
};

// حذف تصنيف
const deleteCategory = async (req, res) => {
    try {
        const categoryId = getValidCategoryId(req.params.id);

        if (!categoryId) {
            return res.status(400).json({
                success: false,
                message: "رقم التصنيف غير صالح"
            });
        }

        const result = await pool.query(
            `DELETE FROM categories
             WHERE id = $1 AND store_id = $2
             RETURNING id, name`,
            [categoryId, STORE_ID]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "التصنيف غير موجود"
            });
        }

        return res.json({
            success: true,
            message: "تم حذف التصنيف بنجاح، والمنتجات المرتبطة به بقيت دون تصنيف"
        });

    } catch (error) {
        console.error("Error deleting category:", error.message);

        return res.status(500).json({
            success: false,
            message: "حدث خطأ أثناء حذف التصنيف"
        });
    }
};

module.exports = {
    getCategories,
    createCategory,
    updateCategory,
    deleteCategory
};
