-- إنشاء جدول التصنيفات
CREATE TABLE categories (
    id SERIAL PRIMARY KEY,
    store_id INTEGER NOT NULL REFERENCES stores(id),
    name VARCHAR(100) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ربط المنتجات بالتصنيفات
ALTER TABLE products
ADD COLUMN category_id INTEGER REFERENCES categories(id)
ON DELETE SET NULL;

-- تاريخ آخر تعديل للمنتج
ALTER TABLE products
ADD COLUMN updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;