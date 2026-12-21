
const multer = require("multer");

// تخزين الصورة مؤقتاً في الذاكرة
const storage = multer.memoryStorage();

// إعدادات استقبال الصور
const upload = multer({
    storage,

    // الحد الأقصى لحجم الصورة 5 ميغابايت
    limits: {
        fileSize: 5 * 1024 * 1024
    },

    // السماح بصيغ الصور فقط
    fileFilter: (req, file, callback) => {
        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp"
        ];

        if (!allowedTypes.includes(file.mimetype)) {
            return callback(
                new Error("صيغة الصورة غير مدعومة. استعمل JPG أو PNG أو WEBP")
            );
        }

        callback(null, true);
    }
});

// معالجة أخطاء رفع الصور
const uploadProductImage = (req, res, next) => {
    upload.single("image")(req, res, (error) => {
        if (error) {
            if (error.code === "LIMIT_FILE_SIZE") {
                return res.status(400).json({
                    success: false,
                    message: "حجم الصورة يجب ألا يتجاوز 5 ميغابايت"
                });
            }

            return res.status(400).json({
                success: false,
                message: error.message || "فشل استقبال الصورة"
            });
        }

        next();
    });
};

module.exports = uploadProductImage;
