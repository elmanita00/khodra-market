
const sharp = require("sharp");
const path = require("path");
const fs = require("fs/promises");
const crypto = require("crypto");

// مجلد تخزين الصور
const uploadsDirectory = path.join(__dirname, "../../uploads");

// ضغط الصورة وحفظها
const saveProductImage = async (file) => {
    if (!file || !file.buffer) {
        throw new Error("لم يتم إرسال صورة");
    }

    await fs.mkdir(uploadsDirectory, { recursive: true });

    const fileName = `${crypto.randomUUID()}.webp`;

    const filePath = path.join(uploadsDirectory, fileName);

    await sharp(file.buffer)
        .rotate()
        .resize(1200, 1200, {
            fit: "inside",
            withoutEnlargement: true
        })
        .webp({ quality: 80 })
        .toFile(filePath);

    return `/uploads/${fileName}`;
};

// حذف صورة منتج من مجلد الصور
const deleteProductImage = async (imageUrl) => {
    if (
        typeof imageUrl !== "string" ||
        !imageUrl.startsWith("/uploads/")
    ) {
        return;
    }

    const fileName = path.basename(imageUrl);
    
    if (!/^[a-f0-9-]+\.webp$/i.test(fileName)) {
        return;
    }

    const filePath = path.join(uploadsDirectory, fileName);

    await fs.unlink(filePath).catch((error) => {
        if (error.code !== "ENOENT") {
            throw error;
        }
    });
};

module.exports = {
    saveProductImage,
    deleteProductImage
};
