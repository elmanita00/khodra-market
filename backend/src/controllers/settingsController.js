
const pool = require("../config/database");

const STORE_ID = Number(process.env.STORE_ID);

// التحقق من رقم المتجر المحدد في إعدادات السيرفر
const isStoreConfigured = () => {
    return Number.isInteger(STORE_ID) && STORE_ID > 0;
};

// جلب إعدادات المتجر الحالي
const getSettings = async (req, res) => {
    if (!isStoreConfigured()) {
        return res.status(500).json({
            success: false,
            message: "إعداد STORE_ID غير صالح في ملف البيئة"
        });
    }

    try {
        const result = await pool.query(
            `SELECT phone_number
             FROM store_settings
             WHERE store_id = $1`,
            [STORE_ID]
        );

        return res.json({
            success: true,
            settings: {
                phone_number: result.rows[0]?.phone_number || ""
            }
        });

    } catch (error) {
        console.error("Error fetching store settings:", error.message);

        return res.status(500).json({
            success: false,
            message: "حدث خطأ أثناء جلب إعدادات المتجر"
        });
    }
};

// حفظ رقم هاتف المتجر الحالي
const saveSettings = async (req, res) => {
    if (!isStoreConfigured()) {
        return res.status(500).json({
            success: false,
            message: "إعداد STORE_ID غير صالح في ملف البيئة"
        });
    }

    const phoneNumber = req.body.phone_number;

    if (
        typeof phoneNumber !== "string" ||
        phoneNumber.trim().length > 30
    ) {
        return res.status(400).json({
            success: false,
            message: "رقم الهاتف غير صالح"
        });
    }

    try {
        await pool.query(
            `INSERT INTO store_settings (store_id, phone_number)
             VALUES ($1, $2)
             ON CONFLICT (store_id)
             DO UPDATE SET
                phone_number = EXCLUDED.phone_number,
                updated_at = CURRENT_TIMESTAMP`,
            [STORE_ID, phoneNumber.trim()]
        );

        return res.json({
            success: true,
            message: "تم حفظ إعدادات المتجر بنجاح"
        });

    } catch (error) {
        console.error("Error saving store settings:", error.message);

        return res.status(500).json({
            success: false,
            message: "حدث خطأ أثناء حفظ إعدادات المتجر"
        });
    }
};

module.exports = {
    getSettings,
    saveSettings
};
