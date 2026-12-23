
// ==========================================
// 1. إعدادات المتجر
// ==========================================

const API_BASE_URL = `http://${window.location.hostname}:3000/api`;
// أزرار الاتصال المباشر
const headerCallButton = document.getElementById("header-call-button");
const cartCallButton = document.getElementById("cart-call-button");
const SERVER_URL = `http://${window.location.hostname}:3000`;

let products = [];
let categories = [];
let selectedCategoryId = "all";

const productsGrid = document.getElementById("products-grid");
const categoriesList = document.getElementById("categories-list");
const cartContainer = document.getElementById("cart-items");
const cartTotal = document.getElementById("cart-total");
const clearCartButton = document.getElementById("clear-cart");
// عناصر الأسئلة الشائعة
const faqSection = document.getElementById("faq-section");
const faqList = document.getElementById("faq-list");

// عناصر البحث
const productSearch = document.getElementById("product-search");
const searchSuggestions = document.getElementById("product-search-suggestions");
const clearSearchButton = document.getElementById("clear-product-search");

// عناصر السلة العائمة
const floatingCartButton = document.getElementById("floating-cart");
const floatingCartCount = document.getElementById("floating-cart-count");

const cartItems = [];

// ==========================================
// تحميل رقم الهاتف وربط أزرار الاتصال
// ==========================================

async function loadStorePhoneNumber() {
    try {
        const response = await fetch(`${API_BASE_URL}/settings`);
        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error("تعذر تحميل رقم هاتف المتجر");
        }

        const phoneNumber = String(
            data.settings?.phone_number || ""
        ).trim();

        if (!phoneNumber) {
            headerCallButton.hidden = true;
            cartCallButton.hidden = true;
            return;
        }

        const phoneLink = `tel:${phoneNumber.replace(/[\s()-]/g, "")}`;

        headerCallButton.href = phoneLink;
        cartCallButton.href = phoneLink;

        headerCallButton.hidden = false;
        cartCallButton.hidden = false;

    } catch (error) {
        console.error("خطأ في تحميل رقم هاتف المتجر:", error);
        headerCallButton.hidden = true;
        cartCallButton.hidden = true;
    }
}


// ==========================================
// 2. أدوات مساعدة
// ==========================================

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, (char) => {
        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        };

        return entities[char];
    });
}


function getProductUnit(unit) {
    return unit === "kg" ? "kg" : "piece";
}


// تصحيح رابط صور المنتجات
// الصور موجودة في /uploads وليس /api/uploads

function getProductImage(imageUrl) {
    if (!imageUrl) return "";

    if (
        imageUrl.startsWith("http://") ||
        imageUrl.startsWith("https://")
    ) {
        return imageUrl;
    }

    if (imageUrl.startsWith("/uploads/")) {
        return SERVER_URL + imageUrl;
    }

    return imageUrl;
}


function getCategoryName(categoryId, product) {
    if (categoryId === null || categoryId === undefined) {
        return "منتجات أخرى";
    }

    const category = categories.find(
        (item) => Number(item.id) === Number(categoryId)
    );

    return category?.name || product.category_name || "منتجات أخرى";
}


// ==========================================
// 3. تحديث عداد السلة العائمة
// ==========================================

function updateFloatingCartCount() {
    if (!floatingCartCount) return;

    const count = cartItems.length;

    floatingCartCount.textContent = String(count);

    // إخفاء العداد عندما تكون السلة فارغة
    floatingCartCount.hidden = count === 0;
}


// ==========================================
// 4. تحميل التصنيفات
// ==========================================

async function loadCategories() {
    try {
        const response = await fetch(`${API_BASE_URL}/categories`);

        if (!response.ok) {
            throw new Error("فشل تحميل التصنيفات");
        }

        const data = await response.json();

        if (!data.success || !Array.isArray(data.categories)) {
            throw new Error("بيانات التصنيفات غير صالحة");
        }

        categories = data.categories;

    } catch (error) {
        console.error("Error loading categories:", error);
        categories = [];
    }
}


// ==========================================
// 5. تحميل المنتجات
// ==========================================

async function loadProducts() {
    productsGrid.innerHTML = "<p>جاري تحميل المنتجات...</p>";

    try {
        const response = await fetch(`${API_BASE_URL}/products`);

        if (!response.ok) {
            throw new Error("فشل تحميل المنتجات");
        }

        const data = await response.json();

        if (!data.success || !Array.isArray(data.products)) {
            throw new Error("بيانات المنتجات غير صالحة");
        }

        // المتجر يعرض المنتجات المتوفرة فقط
        products = data.products.filter(
            (product) => product.available === true
        );

        renderCategories();
        renderProducts();

    } catch (error) {
        console.error("Error loading products:", error);

        productsGrid.innerHTML = `
            <p class="products-error">
                تعذر تحميل المنتجات حالياً. حاول مرة أخرى لاحقاً.
            </p>
        `;
    }
}


// ==========================================
// 6. إنشاء قائمة التصنيفات
// ==========================================

function renderCategories() {
    categoriesList.innerHTML = "";

    const availableCategoryIds = new Set(
        products
            .filter((product) => product.category_id !== null)
            .map((product) => Number(product.category_id))
    );

    const visibleCategories = categories.filter(
        (category) => availableCategoryIds.has(Number(category.id))
    );

    // زر جميع التصنيفات
    const allButton = document.createElement("button");

    allButton.type = "button";

    allButton.className =
        selectedCategoryId === "all"
            ? "category-btn active"
            : "category-btn";

    allButton.textContent = "الكل";

    allButton.addEventListener("click", () => {
        selectedCategoryId = "all";
        renderCategories();
        renderProducts();
        updateSearchSuggestions();
    });

    categoriesList.appendChild(allButton);

    // أزرار التصنيفات
    visibleCategories.forEach((category) => {
        const button = document.createElement("button");

        button.type = "button";

        button.className =
            Number(selectedCategoryId) === Number(category.id)
                ? "category-btn active"
                : "category-btn";

        button.textContent = category.name;

        button.addEventListener("click", () => {
            selectedCategoryId = Number(category.id);
            renderCategories();
            renderProducts();
            updateSearchSuggestions();
        });

        categoriesList.appendChild(button);
    });
}


// ==========================================
// 7. عرض المنتجات حسب طريقة التصفح
// ==========================================

function renderProducts() {
    productsGrid.innerHTML = "";

    if (selectedCategoryId !== "all") {
        renderSelectedCategory();
        return;
    }

    renderAllCategories();
}


// ==========================================
// 8. تحديث حالة أسهم شريط المنتجات
// ==========================================

function updateCarouselArrows(carousel, leftButton, rightButton) {
    const cards = carousel.querySelectorAll(".product-card");

    if (cards.length === 0) {
        leftButton.hidden = true;
        rightButton.hidden = true;
        return;
    }

    const carouselRect = carousel.getBoundingClientRect();
    const firstCardRect = cards[0].getBoundingClientRect();
    const lastCardRect = cards[cards.length - 1].getBoundingClientRect();

    const hasMoreOnLeft =
        lastCardRect.left < carouselRect.left - 2;

    const hasMoreOnRight =
        firstCardRect.right > carouselRect.right + 2;

    leftButton.hidden = !hasMoreOnLeft;
    rightButton.hidden = !hasMoreOnRight;
}


// تحديث الأسهم عند تغيير حجم الشاشة
window.addEventListener("resize", () => {
    document
        .querySelectorAll(".category-carousel-wrapper")
        .forEach((wrapper) => {
            const carousel = wrapper.querySelector(
                ".category-products-carousel"
            );

            const leftButton = wrapper.querySelector(
                ".carousel-arrow-left"
            );

            const rightButton = wrapper.querySelector(
                ".carousel-arrow-right"
            );

            if (carousel && leftButton && rightButton) {
                updateCarouselArrows(
                    carousel,
                    leftButton,
                    rightButton
                );
            }
        });
});


// ==========================================
// 9. عرض جميع التصنيفات
// ==========================================

function renderAllCategories() {
    if (products.length === 0) {
        productsGrid.innerHTML = `
            <p class="empty-products">
                لا توجد منتجات متوفرة حالياً.
            </p>
        `;
        return;
    }

    const categoryGroups = new Map();

    products.forEach((product) => {
        const categoryId =
            product.category_id === null ||
                product.category_id === undefined
                ? "uncategorized"
                : Number(product.category_id);

        if (!categoryGroups.has(categoryId)) {
            categoryGroups.set(categoryId, []);
        }

        categoryGroups.get(categoryId).push(product);
    });

    categoryGroups.forEach((categoryProducts, categoryId) => {
        const firstProduct = categoryProducts[0];

        const categoryName = getCategoryName(
            categoryId === "uncategorized" ? null : categoryId,
            firstProduct
        );

        const categorySection = document.createElement("section");
        categorySection.className = "product-category";

        const title = document.createElement("h3");
        title.className = "category-title";
        title.textContent = categoryName;

        categorySection.appendChild(title);

        const hint = document.createElement("p");
        hint.className = "category-scroll-hint";
        hint.textContent =
            "استعمل الأسهم أو اسحب يميناً ويساراً لاكتشاف باقي المنتجات";

        categorySection.appendChild(hint);

        const carouselWrapper = document.createElement("div");
        carouselWrapper.className = "category-carousel-wrapper";

        // السهم الأيسر
        const leftButton = document.createElement("button");

        leftButton.type = "button";
        leftButton.className = "carousel-arrow carousel-arrow-left";
        leftButton.textContent = "‹";

        leftButton.setAttribute(
            "aria-label",
            "عرض المنتجات التالية جهة اليسار"
        );

        leftButton.hidden = true;

        // السهم الأيمن
        const rightButton = document.createElement("button");

        rightButton.type = "button";
        rightButton.className = "carousel-arrow carousel-arrow-right";
        rightButton.textContent = "›";

        rightButton.setAttribute(
            "aria-label",
            "الرجوع إلى المنتجات جهة اليمين"
        );

        rightButton.hidden = true;

        // شريط المنتجات
        const carousel = document.createElement("div");
        carousel.className = "category-products-carousel";

        categoryProducts.forEach((product) => {
            carousel.appendChild(createProductCard(product));
        });

        leftButton.addEventListener("click", () => {
            carousel.scrollBy({
                left: -carousel.clientWidth * 0.75,
                behavior: "smooth"
            });
        });

        rightButton.addEventListener("click", () => {
            carousel.scrollBy({
                left: carousel.clientWidth * 0.75,
                behavior: "smooth"
            });
        });

        carousel.addEventListener(
            "scroll",
            () => {
                updateCarouselArrows(
                    carousel,
                    leftButton,
                    rightButton
                );
            },
            { passive: true }
        );

        carouselWrapper.appendChild(leftButton);
        carouselWrapper.appendChild(carousel);
        carouselWrapper.appendChild(rightButton);

        categorySection.appendChild(carouselWrapper);
        productsGrid.appendChild(categorySection);

        requestAnimationFrame(() => {
            updateCarouselArrows(
                carousel,
                leftButton,
                rightButton
            );
        });
    });
}


// ==========================================
// 10. عرض تصنيف واحد
// ==========================================

function renderSelectedCategory() {
    const visibleProducts = products.filter(
        (product) =>
            Number(product.category_id) === Number(selectedCategoryId)
    );

    if (visibleProducts.length === 0) {
        productsGrid.innerHTML = `
            <p class="empty-products">
                لا توجد منتجات متوفرة في هذا التصنيف حالياً.
            </p>
        `;
        return;
    }

    const category = categories.find(
        (item) => Number(item.id) === Number(selectedCategoryId)
    );

    const categorySection = document.createElement("section");
    categorySection.className = "product-category selected-category";

    const title = document.createElement("h3");
    title.className = "category-title";
    title.textContent = category?.name || "المنتجات";

    categorySection.appendChild(title);

    const hint = document.createElement("p");
    hint.className = "category-scroll-hint";
    hint.textContent =
        "مرّر إلى الأسفل لاكتشاف جميع المنتجات ↓";

    categorySection.appendChild(hint);

    const categoryGrid = document.createElement("div");
    categoryGrid.className = "products-grid category-products-grid";

    visibleProducts.forEach((product) => {
        categoryGrid.appendChild(createProductCard(product));
    });

    categorySection.appendChild(categoryGrid);
    productsGrid.appendChild(categorySection);
}


// ==========================================
// 11. إنشاء بطاقة المنتج
// ==========================================

function createProductCard(product) {
    const card = document.createElement("div");

    card.className = "product-card";
    card.dataset.productId = product.id;
    card.id = `product-${product.id}`;

    const unit = getProductUnit(product.unit);
    const unitLabel = unit === "kg" ? "كلغ" : "للقطعة";
    const imageUrl = getProductImage(product.image_url);

    card.innerHTML = `
        ${imageUrl
            ? `<img
                    src="${escapeHTML(imageUrl)}"
                    alt="${escapeHTML(product.name)}"
                    class="product-img"
                    loading="lazy"
                >`
            : `<div class="product-no-image">لا توجد صورة</div>`
        }

        <h3>${escapeHTML(product.name)}</h3>

        <p class="product-price">
            ${Number(product.price).toFixed(2)} دج / ${unitLabel}
        </p>

       <p class="product-status">متوفر</p>

${Array.isArray(product.sizes) && product.sizes.length > 0
            ? `
            <div class="product-size-box">
                <label for="product-size-${product.id}">
                    اختر الحجم:
                </label>

                <select
                    id="product-size-${product.id}"
                    class="product-size"
                >
                    <option value="">اختر الحجم</option>

                    ${product.sizes.map(size => `
                        <option value="${escapeHTML(size)}">
                            ${escapeHTML(size)}
                        </option>
                    `).join("")}
                </select>
            </div>
        `
            : ""
        }

        ${product.description
            ? `<p class="product-description">
                    ${escapeHTML(product.description)}
                </p>`
            : ""
        }

        <div class="quantity-box">
            <label>الكمية:</label>

            <button type="button" class="minus">−</button>

            <input
                type="number"
                class="product-quantity"
                min="${unit === "kg" ? "0.5" : "1"}"
                step="${unit === "kg" ? "0.5" : "1"}"
                value="${unit === "kg" ? "0.5" : "1"}"
            >

            <button type="button" class="plus">+</button>

            <button type="button" class="add-to-cart">
                أضف إلى السلة 🛒
            </button>
        </div>
    `;

    return card;
}


// ==========================================
// 12. البحث المباشر بالعربية
// ==========================================

// توحيد النص لتسهيل البحث
// مثال: إزالة التشكيل وتوحيد بعض أشكال الألف

function normalizeSearchText(value) {
    return String(value ?? "")
        .trim()
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u064B-\u065F\u0670]/g, "")
        .replace(/[أإآ]/g, "ا")
        .replace(/ى/g, "ي")
        .replace(/ؤ/g, "و")
        .replace(/ئ/g, "ي")
        .replace(/ـ/g, "")
        .replace(/\s+/g, " ");
}


// المنتجات التي تدخل في البحث
// البحث يحترم التصنيف المحدد حالياً

function getSearchableProducts() {
    if (selectedCategoryId === "all") {
        return products;
    }

    return products.filter(
        (product) =>
            Number(product.category_id) === Number(selectedCategoryId)
    );
}


// تحديث اقتراحات البحث

function updateSearchSuggestions() {
    if (!productSearch || !searchSuggestions) return;

    const query = normalizeSearchText(productSearch.value);

    searchSuggestions.innerHTML = "";

    if (!query) {
        searchSuggestions.hidden = true;
        return;
    }

    const matchingProducts = getSearchableProducts()
        .filter((product) => {
            const productName = normalizeSearchText(product.name);
            return productName.includes(query);
        })
        .slice(0, 8);

    if (matchingProducts.length === 0) {
        searchSuggestions.innerHTML = `
            <p class="search-no-results">
                لا توجد منتجات متوفرة بهذا الاسم.
            </p>
        `;

        searchSuggestions.hidden = false;
        return;
    }

    matchingProducts.forEach((product) => {
        const suggestion = document.createElement("button");

        suggestion.type = "button";
        suggestion.className = "search-suggestion";
        suggestion.dataset.productId = product.id;
        suggestion.setAttribute("role", "option");

        const categoryName = getCategoryName(
            product.category_id,
            product
        );

        suggestion.innerHTML = `
            <span class="suggestion-product-name">
                ${escapeHTML(product.name)}
            </span>

            <span class="suggestion-product-info">
                ${escapeHTML(categoryName)}
                ·
                ${Number(product.price).toFixed(2)} دج
            </span>
        `;

        searchSuggestions.appendChild(suggestion);
    });

    searchSuggestions.hidden = false;
}


// إظهار أو إخفاء زر مسح البحث

function updateClearSearchButton() {
    if (!productSearch || !clearSearchButton) return;

    clearSearchButton.hidden = productSearch.value.length === 0;
}


// الكتابة في مربع البحث

if (productSearch) {
    productSearch.addEventListener("input", () => {
        updateSearchSuggestions();
        updateClearSearchButton();
    });

    productSearch.addEventListener("keydown", (event) => {
        if (event.key === "Escape") {
            searchSuggestions.hidden = true;
            productSearch.blur();
        }
    });
}


// اختيار اقتراح بحث

if (searchSuggestions) {
    searchSuggestions.addEventListener("click", (event) => {
        const suggestion = event.target.closest(".search-suggestion");

        if (!suggestion) return;

        const productId = Number(suggestion.dataset.productId);

        const product = products.find(
            (item) => Number(item.id) === productId
        );

        if (!product) return;

        // إذا كان المنتج داخل تصنيف نفتح ذلك التصنيف
        if (
            product.category_id !== null &&
            product.category_id !== undefined
        ) {
            selectedCategoryId = Number(product.category_id);
        } else {
            selectedCategoryId = "all";
        }

        renderCategories();
        renderProducts();

        searchSuggestions.hidden = true;

        // الانتقال إلى بطاقة المنتج بعد إعادة العرض
        requestAnimationFrame(() => {
            const productCard = document.getElementById(
                `product-${productId}`
            );

            if (productCard) {
                productCard.scrollIntoView({
                    behavior: "smooth",
                    block: "center"
                });

                productCard.classList.add("product-search-highlight");

                setTimeout(() => {
                    productCard.classList.remove(
                        "product-search-highlight"
                    );
                }, 2200);
            }
        });
    });
}


// مسح البحث

if (clearSearchButton) {
    clearSearchButton.addEventListener("click", () => {
        productSearch.value = "";

        searchSuggestions.innerHTML = "";
        searchSuggestions.hidden = true;

        updateClearSearchButton();
        productSearch.focus();
    });
}


// إغلاق الاقتراحات عند الضغط خارج البحث

document.addEventListener("click", (event) => {
    if (!event.target.closest(".product-search-container")) {
        if (searchSuggestions) {
            searchSuggestions.hidden = true;
        }
    }
});


// ==========================================
// 13. ضبط الكمية
// ==========================================

function normalizeQuantity(quantity, unit) {
    if (!Number.isFinite(quantity) || quantity <= 0) {
        return unit === "kg" ? 0.5 : 1;
    }

    if (unit === "kg") {
        return Math.max(0.5, Math.round(quantity * 2) / 2);
    }

    return Math.max(1, Math.round(quantity));
}


function showQuantityMessage(card, message) {
    let msg = card.querySelector(".round-msg");

    if (!msg) {
        msg = document.createElement("p");
        msg.className = "round-msg";
        msg.style.color = "#b45309";
        msg.style.fontSize = "13px";
        card.appendChild(msg);
    }

    msg.textContent = message;
}


// ==========================================
// 14. أزرار زيادة ونقصان الكمية
// ==========================================

productsGrid.addEventListener("click", (event) => {
    const button = event.target.closest(".plus, .minus");

    if (!button) return;

    const card = button.closest(".product-card");
    const input = card.querySelector(".product-quantity");

    const product = products.find(
        (item) => Number(item.id) === Number(card.dataset.productId)
    );

    if (!product) return;

    const unit = getProductUnit(product.unit);
    const step = unit === "kg" ? 0.5 : 1;

    let quantity = normalizeQuantity(
        parseFloat(input.value),
        unit
    );

    if (button.classList.contains("plus")) {
        quantity += step;
    } else {
        quantity = Math.max(step, quantity - step);
    }

    input.value = quantity.toFixed(unit === "kg" ? 1 : 0);
});


// ==========================================
// 15. التحقق من الكمية عند الكتابة
// ==========================================

productsGrid.addEventListener("change", (event) => {
    if (!event.target.classList.contains("product-quantity")) {
        return;
    }

    const input = event.target;
    const card = input.closest(".product-card");

    const product = products.find(
        (item) => Number(item.id) === Number(card.dataset.productId)
    );

    if (!product) return;

    const unit = getProductUnit(product.unit);
    const originalQuantity = parseFloat(input.value);

    const normalized = normalizeQuantity(originalQuantity, unit);

    input.value = normalized.toFixed(unit === "kg" ? 1 : 0);

    if (normalized !== originalQuantity) {
        showQuantityMessage(
            card,
            unit === "kg"
                ? `تم تقريب الكمية إلى ${normalized} كلغ.`
                : `تم تعديل الكمية إلى ${normalized} قطعة.`
        );
    }
});


// ==========================================
// 16. إضافة المنتج للسلة مع تأثير التأكيد
// ==========================================

// إظهار رسالة نجاح مؤقتة على الزر
function showAddToCartFeedback(button) {
    if (!button) return;

    // إلغاء المؤقت السابق إذا ضغط المستخدم بسرعة
    clearTimeout(button._feedbackTimer);

    // الاحتفاظ بالنص الأصلي
    if (!button.dataset.originalText) {
        button.dataset.originalText = button.textContent;
    }

    button.textContent = "تمت الإضافة ✓";
    button.classList.add("is-added");

    button._feedbackTimer = setTimeout(() => {
        button.textContent = button.dataset.originalText;
        button.classList.remove("is-added");
        button._feedbackTimer = null;
    }, 1400);
}


productsGrid.addEventListener("click", (event) => {
    const button = event.target.closest(".add-to-cart");

    if (!button) return;

    const card = button.closest(".product-card");

    if (!card) return;

    const product = products.find(
        (item) => Number(item.id) === Number(card.dataset.productId)
    );

    if (!product || product.available !== true) {
        alert("عذراً، هذا المنتج غير متوفر حالياً.");
        return;
    }
    const unit = getProductUnit(product.unit);
    const input = card.querySelector(".product-quantity");

    // قراءة الحجم المختار إذا كان المنتج يستعمل الأحجام
    const sizeInput = card.querySelector(".product-size");
    const size = sizeInput ? sizeInput.value : null;

    // إجبار الزبون على اختيار الحجم
    if (Array.isArray(product.sizes) && product.sizes.length > 0) {
        if (!size) {
            alert("يرجى اختيار حجم المنتج أولاً");
            sizeInput.focus();
            return;
        }
    }

    const quantity = normalizeQuantity(
        parseFloat(input.value),
        unit
    );

    input.value = quantity.toFixed(unit === "kg" ? 1 : 0);

    cartItems.push({
        id: product.id,
        name: product.name,
        quantity,
        price: Number(product.price),
        unit,
        size
    });


    renderCart();

    // إظهار نجاح الإضافة
    showAddToCartFeedback(button);
});

// ==========================================
// 17. عرض السلة
// ==========================================

function renderCart() {
    // تحديث عداد السلة عند كل تغيير
    updateFloatingCartCount();

    cartContainer.innerHTML = "";

    if (cartItems.length === 0) {
        cartContainer.innerHTML = "<p>سلتك فارغة حالياً</p>";
        cartTotal.textContent = "0.00";
        return;
    }

    let total = 0;

    cartItems.forEach((item, index) => {
        const lineTotal = item.quantity * item.price;
        total += lineTotal;

        const productElement = document.createElement("div");
        productElement.className = "cart-item";

        const info = document.createElement("p");
        const unitLabel = item.unit === "kg" ? "كلغ" : "قطعة";

        info.textContent =
            `${item.name}` +
            (item.size ? ` - الحجم: ${item.size}` : "") +
            ` - ${item.quantity} ${unitLabel}` +
            ` × ${item.price} دج = ${lineTotal.toFixed(2)} دج`;

        productElement.appendChild(info);

        renderCartControls(productElement, item, index);

        cartContainer.appendChild(productElement);
    });

    cartTotal.textContent = total.toFixed(2);
}


// ==========================================
// 18. التحكم في السلة
// ==========================================

function renderCartControls(productElement, item, index) {
    const step = item.unit === "kg" ? 0.5 : 1;

    const minusButton = document.createElement("button");
    minusButton.type = "button";
    minusButton.textContent = "−";

    const plusButton = document.createElement("button");
    plusButton.type = "button";
    plusButton.textContent = "+";

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.textContent = "حذف المنتج 🗑️";

    minusButton.addEventListener("click", () => {
        if (item.quantity > step) {
            item.quantity = Number((item.quantity - step).toFixed(1));
            renderCart();
        }
    });

    plusButton.addEventListener("click", () => {
        item.quantity = Number((item.quantity + step).toFixed(1));
        renderCart();
    });

    deleteButton.addEventListener("click", () => {
        cartItems.splice(index, 1);
        renderCart();
    });

    productElement.appendChild(minusButton);
    productElement.appendChild(plusButton);
    productElement.appendChild(deleteButton);
}


// ==========================================
// 19. إفراغ السلة
// ==========================================

clearCartButton.addEventListener("click", () => {
    cartItems.length = 0;
    renderCart();
});


// ==========================================
// 20. خلفية الشعار عند التمرير
// ==========================================

let watermarkScrollTicking = false;

function updateLogoWatermark() {
    if (watermarkScrollTicking) return;

    watermarkScrollTicking = true;

    requestAnimationFrame(() => {
        document.body.classList.toggle(
            "store-scrolled",
            window.scrollY > 180
        );

        watermarkScrollTicking = false;
    });
}

window.addEventListener(
    "scroll",
    updateLogoWatermark,
    { passive: true }
);

// تطبيق الحالة عند فتح الصفحة
updateLogoWatermark();



// ==========================================
// تحميل وعرض الأسئلة الشائعة
// ==========================================

async function loadFaqs() {
    if (!faqSection || !faqList) return;

    try {
        const response = await fetch(`${API_BASE_URL}/faqs`);

        if (!response.ok) {
            throw new Error("فشل تحميل الأسئلة الشائعة");
        }

        const data = await response.json();

        if (!data.success || !Array.isArray(data.faqs)) {
            throw new Error("بيانات الأسئلة الشائعة غير صالحة");
        }

        // الاحتفاظ بالأسئلة والأجوبة المكتملة فقط
        const validFaqs = data.faqs.filter((faq) => {
            return (
                typeof faq.question === "string" &&
                faq.question.trim() !== "" &&
                typeof faq.answer === "string" &&
                faq.answer.trim() !== ""
            );
        });

        faqList.innerHTML = "";

        // إخفاء القسم إذا لم توجد أسئلة
        if (validFaqs.length === 0) {
            faqSection.hidden = true;
            return;
        }

        validFaqs.forEach((faq, index) => {
            const item = document.createElement("article");
            item.className = "faq-item";

            const questionButton = document.createElement("button");
            questionButton.type = "button";
            questionButton.className = "faq-question";

            const answerId = `faq-answer-${index + 1}`;

            questionButton.setAttribute("aria-expanded", "false");
            questionButton.setAttribute("aria-controls", answerId);

            const questionText = document.createElement("span");
            questionText.textContent = faq.question;

            const icon = document.createElement("span");
            icon.className = "faq-icon";
            icon.textContent = "👉";
            icon.setAttribute("aria-hidden", "true");

            questionButton.appendChild(questionText);
            questionButton.appendChild(icon);

            const answer = document.createElement("div");
            answer.className = "faq-answer";
            answer.id = answerId;

            const answerInner = document.createElement("div");
            answerInner.className = "faq-answer-inner";

            const answerText = document.createElement("p");
            answerText.textContent = faq.answer;

            answerInner.appendChild(answerText);
            answer.appendChild(answerInner);

            item.appendChild(questionButton);
            item.appendChild(answer);

            faqList.appendChild(item);
        });

        faqSection.hidden = false;

    } catch (error) {
        console.error("Error loading FAQs:", error);
        faqList.innerHTML = "";
        faqSection.hidden = true;
    }
}


// فتح وإغلاق الأسئلة الشائعة

if (faqList) {
    faqList.addEventListener("click", (event) => {
        const button = event.target.closest(".faq-question");

        if (!button) return;

        const currentItem = button.closest(".faq-item");

        if (!currentItem) return;

        const isCurrentlyOpen = currentItem.classList.contains("open");

        // إغلاق جميع الأسئلة
        faqList.querySelectorAll(".faq-item.open").forEach((item) => {
            item.classList.remove("open");

            const itemButton = item.querySelector(".faq-question");

            if (itemButton) {
                itemButton.setAttribute("aria-expanded", "false");
            }
        });

        // فتح السؤال المختار إذا لم يكن مفتوحًا
        if (!isCurrentlyOpen) {
            currentItem.classList.add("open");
            button.setAttribute("aria-expanded", "true");
        }
    });
}


// ==========================================
// 21. تشغيل المتجر
// ==========================================

// ضبط العداد عند فتح الصفحة
updateFloatingCartCount();
async function initializeStore() {
    await loadCategories();
    await loadProducts();
    await loadFaqs();
    await loadStorePhoneNumber();
}

initializeStore();

// ==========================================
// ظهور بطاقات المنتجات تدريجيًا عند التمرير
// ==========================================

function setupProductReveal() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        return;
    }

    if (!("IntersectionObserver" in window)) {
        return;
    }

    const revealObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.remove("reveal-pending");
                entry.target.classList.add("reveal-visible");

                observer.unobserve(entry.target);
            }
        });
    }, {
        threshold: 0.10
    });

    function observeProductCards() {
        const cards = document.querySelectorAll(
            ".product-card:not([data-reveal-observed])"
        );

        cards.forEach(card => {
            card.setAttribute("data-reveal-observed", "true");
            card.classList.add("reveal-pending");

            revealObserver.observe(card);
        });
    }

    // مراقبة البطاقات الموجودة والجديدة في كامل المتجر
    observeProductCards();

    const mutationObserver = new MutationObserver(() => {
        observeProductCards();
    });

    const productsArea = document.getElementById("products");

    if (productsArea) {
        mutationObserver.observe(productsArea, {
            childList: true,
            subtree: true
        });
    }
}

setupProductReveal();