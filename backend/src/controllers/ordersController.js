const pool = require("../config/database");

const createOrder = async (req, res) => {
  let client;
  let transactionStarted = false;

  try {
    const {
      customer_name,
      customer_phone,
      customer_address,
      customer_notes,
      items
    } = req.body;

    // التحقق من معلومات الزبون
    if (
      typeof customer_name !== "string" ||
      !customer_name.trim() ||
      customer_name.trim().length > 150 ||
      typeof customer_phone !== "string" ||
      !customer_phone.trim() ||
      customer_phone.trim().length > 30 ||
      typeof customer_address !== "string" ||
      !customer_address.trim() ||
      customer_address.trim().length > 500 ||
      !Array.isArray(items) ||
      items.length === 0 ||
      items.length > 50
    ) {
      return res.status(400).json({
        success: false,
        message: "يرجى إدخال معلومات الزبون والمنتجات بشكل صحيح"
      });
    }

    // التحقق من رقم المتجر
    const storeId = Number(process.env.STORE_ID);
    if (!Number.isInteger(storeId) || storeId <= 0) {
      throw new Error("Invalid STORE_ID configuration");
    }

    // التحقق من المنتجات والكميات
    const productIds = [];
    const quantities = [];

    for (const item of items) {
      if (!item || typeof item !== "object") {
        return res.status(400).json({
          success: false,
          message: "بيانات المنتج غير صحيحة"
        });
      }

      const productId = Number(item.product_id);
      const quantity = Number(item.quantity);

      if (
        !Number.isInteger(productId) ||
        productId <= 0 ||
        !Number.isFinite(quantity) ||
        quantity <= 0 ||
        quantity > 1000
      ) {
        return res.status(400).json({
          success: false,
          message: "يوجد منتج أو كمية غير صحيحة"
        });
      }

      if (productIds.includes(productId)) {
        return res.status(400).json({
          success: false,
          message: "يوجد منتج مكرر في الطلب"
        });
      }

      productIds.push(productId);
      quantities.push(quantity);
    }

    client = await pool.connect();

    // بداية المعاملة
    await client.query("BEGIN");
    transactionStarted = true;

    // جلب المنتجات التابعة للمتجر - FOR SHARE يكفي لأننا لا نخصم المخزون
    const productsResult = await client.query(
      `SELECT id, name, price, unit, available FROM products WHERE store_id = $1 AND id = ANY($2::int[]) FOR SHARE`,
      [storeId, productIds]
    );

    if (productsResult.rows.length !== productIds.length) {
      const error = new Error("Some products were not found");
      error.statusCode = 400;
      error.publicMessage = "بعض المنتجات غير موجودة";
      throw error;
    }

    const productsMap = new Map(
      productsResult.rows.map(product => [product.id, product])
    );

    let subtotal = 0;
    const orderItems = [];

    for (let i = 0; i < productIds.length; i++) {
      const product = productsMap.get(productIds[i]);
      const quantity = quantities[i];

      if (product.available !== true) {
        const error = new Error("Product unavailable");
        error.statusCode = 400;
        error.publicMessage = `المنتج ${product.name} غير متوفر حالياً`;
        throw error;
      }

      // تحقق صريح من null للسعر قبل التحويل
      if (product.price === null || product.price === undefined) {
        const error = new Error("Product price is null");
        error.statusCode = 400;
        error.publicMessage = `سعر المنتج ${product.name} غير موجود`;
        throw error;
      }

      const unitPrice = Number(product.price);

      if (!Number.isFinite(unitPrice) || unitPrice < 0) {
        const error = new Error("Invalid product price");
        error.statusCode = 400;
        error.publicMessage = `سعر المنتج ${product.name} غير صحيح`;
        throw error;
      }

      const totalPrice = Number((unitPrice * quantity).toFixed(2));
      subtotal += totalPrice;

      orderItems.push({
        product_id: product.id,
        product_name: product.name,
        quantity,
        unit: product.unit,
        unit_price: unitPrice,
        total_price: totalPrice
      });
    }

    subtotal = Number(subtotal.toFixed(2));

    // مصاريف التوصيل مؤقتاً
    const deliveryFee = 0;
    const totalAmount = Number((subtotal + deliveryFee).toFixed(2));

    // إنشاء الطلب
    const orderResult = await client.query(
      `INSERT INTO orders (
        store_id, customer_name, customer_phone, customer_address,
        subtotal, delivery_fee, total_amount, order_status, customer_notes
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING id`,
      [
        storeId,
        customer_name.trim(),
        customer_phone.trim().replace(/\s+/g, ""),
        customer_address.trim(),
        subtotal,
        deliveryFee,
        totalAmount,
        "new",
        typeof customer_notes === "string" ? customer_notes.trim().slice(0, 500) || null : null
      ]
    );

    const orderId = orderResult.rows[0].id;

    // تسجيل تفاصيل المنتجات - في INSERT واحد
    const values = [];
    const placeholders = [];
    let paramIndex = 1;

    for (const item of orderItems) {
      placeholders.push(
        `($${paramIndex++}, $${paramIndex++}, $${paramIndex++}, $${paramIndex++}, $${paramIndex++}, $${paramIndex++}, $${paramIndex++})`
      );
      values.push(
        orderId,
        item.product_id,
        item.product_name,
        item.quantity,
        item.unit,
        item.unit_price,
        item.total_price
      );
    }

    await client.query(
      `INSERT INTO order_items (
        order_id, product_id, product_name, quantity, unit, unit_price, total_price
      ) VALUES ${placeholders.join(", ")}`,
      values
    );

    // تأكيد حفظ الطلب
    await client.query("COMMIT");
    transactionStarted = false;

    return res.status(201).json({
      success: true,
      message: "تم تسجيل الطلب بنجاح",
      order_id: orderId,
      subtotal,
      delivery_fee: deliveryFee,
      total_amount: totalAmount,
      order_status: "new"
    });

  } catch (error) {
    // إلغاء المعاملة عند حدوث خطأ
    if (transactionStarted && client) {
      try {
        await client.query("ROLLBACK");
        transactionStarted = false;
      } catch (rollbackError) {
        console.error("Rollback failed:", rollbackError.message);
      }
    }

    console.error("Error creating order:", error.message);

    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.publicMessage || "حدث خطأ أثناء تسجيل الطلب"
    });
  } finally {
    if (client) {
      client.release();
    }
  }
};

const getOrders = async (req, res) => {
    try {
        const storeId = Number(process.env.STORE_ID);

        const result = await pool.query(
            `SELECT
                o.id,
                o.customer_name,
                o.customer_phone,
                o.customer_address,
                o.customer_notes,
                o.subtotal,
                o.delivery_fee,
                o.total_amount,
                o.order_status,
                o.created_at,
                COALESCE(
                    json_agg(
                        json_build_object(
                            'product_name', oi.product_name,
                            'quantity', oi.quantity,
                            'unit', oi.unit,
                            'unit_price', oi.unit_price,
                            'total_price', oi.total_price
                        )
                    ) FILTER (WHERE oi.id IS NOT NULL),
                    '[]'
                ) AS items
            FROM orders o
            LEFT JOIN order_items oi ON oi.order_id = o.id
            WHERE o.store_id = $1
            GROUP BY o.id
            ORDER BY o.created_at DESC`,
            [storeId]
        );

        res.json({
            success: true,
            orders: result.rows
        });

    } catch (error) {
        console.error("Error fetching orders:", error.message);

        res.status(500).json({
            success: false,
            message: "حدث خطأ أثناء جلب الطلبات"
        });
    }
};
module.exports = { createOrder, getOrders };