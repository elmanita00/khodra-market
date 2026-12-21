
const pool = require("../config/database");

const STORE_ID = Number(process.env.STORE_ID);

// جلب الأسئلة الشائعة للمتجر الحالي
const getFaqs = async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT id, question, answer, display_order
             FROM faqs
             WHERE store_id = $1
             ORDER BY display_order ASC`,
            [STORE_ID]
        );

        return res.json({
            success: true,
            faqs: result.rows
        });

    } catch (error) {
        console.error("Error fetching FAQs:", error.message);

        return res.status(500).json({
            success: false,
            message: "حدث خطأ أثناء جلب الأسئلة الشائعة"
        });
    }
};

// التحقق من الأسئلة الشائعة
const validateFaqs = (faqs) => {
    if (!Array.isArray(faqs) || faqs.length !== 5) {
        return null;
    }

    const validatedFaqs = [];

    for (let i = 0; i < 5; i++) {
        const item = faqs[i];

        if (
            !item ||
            typeof item.question !== "string" ||
            typeof item.answer !== "string"
        ) {
            return null;
        }

        const question = item.question.trim();
        const answer = item.answer.trim();

        if (question.length > 500 || answer.length > 10000) {
            return null;
        }

        // السؤال والجواب يجب أن يكونا معًا أو فارغين معًا
        if ((question === "") !== (answer === "")) {
            return null;
        }

        validatedFaqs.push({
            question,
            answer,
            display_order: i + 1
        });
    }

    return validatedFaqs;
};

// حفظ الأسئلة الشائعة
const saveFaqs = async (req, res) => {
    const faqs = validateFaqs(req.body.faqs);

    if (!faqs) {
        return res.status(400).json({
            success: false,
            message: "بيانات الأسئلة غير صالحة، تحقق من الخانات الخمس"
        });
    }

    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        await client.query(
            `DELETE FROM faqs
             WHERE store_id = $1`,
            [STORE_ID]
        );

        for (const faq of faqs) {
            if (faq.question === "" && faq.answer === "") {
                continue;
            }

            await client.query(
                `INSERT INTO faqs
                    (store_id, question, answer, display_order)
                 VALUES ($1, $2, $3, $4)`,
                [
                    STORE_ID,
                    faq.question,
                    faq.answer,
                    faq.display_order
                ]
            );
        }

        await client.query("COMMIT");

        return res.json({
            success: true,
            message: "تم حفظ الأسئلة الشائعة بنجاح"
        });

    } catch (error) {
        await client.query("ROLLBACK");

        console.error("Error saving FAQs:", error.message);

        return res.status(500).json({
            success: false,
            message: "حدث خطأ أثناء حفظ الأسئلة الشائعة"
        });

    } finally {
        client.release();
    }
};

module.exports = {
    getFaqs,
    saveFaqs
};
