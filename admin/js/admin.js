// ======================================
// إعدادات الاتصال بالسيرفر
// ======================================

const SERVER_URL = `${window.location.protocol}//${window.location.hostname}:3000`;
const API_URL = `${SERVER_URL}/api`;

// ======================================
// عناصر الصفحة
// ======================================

const ordersList = document.getElementById("orders-list");
const allOrdersList = document.getElementById("all-orders-list");

const productsSection = document.getElementById("products");
const productsList = document.getElementById("products-list");

const productForm = document.getElementById("product-form");
const productFormContainer = document.getElementById("product-form-container");

const categoriesList = document.getElementById("categories-list");
const categoryForm = document.getElementById("category-form");
const categoryFormContainer = document.getElementById("category-form-container");
const categorySelect = document.getElementById("product-category");

const categoryDetailsContainer = document.getElementById("category-details-container");
const categoryDetailsTitle = document.getElementById("category-details-title");
const categoryProductsList = document.getElementById("category-products-list");
const backToCategoriesButton = document.getElementById("back-to-categories");
const addProductToCategoryButton = document.getElementById("add-product-to-category");

const imageInput = document.getElementById("product-image");
const cameraInput = document.getElementById("product-camera");
const imagePreview = document.getElementById("product-image-preview");
const removeImageButton = document.getElementById("remove-product-image");

// خيارات أحجام المنتج
const productHasSizes = document.getElementById("product-has-sizes");
const productSizesOptions = document.getElementById("product-sizes-options");

// إظهار أو إخفاء خيارات الأحجام
function toggleProductSizesOptions() {
    productSizesOptions.hidden = !productHasSizes.checked;
}

// متابعة تغيير حالة التفعيل
productHasSizes.addEventListener("change", toggleProductSizesOptions);

// الحالة الأولية
toggleProductSizesOptions();


const productsSearch = document.getElementById("products-search");
const categoryProductsSearch = document.getElementById("category-products-search");
const categoriesSearch = document.getElementById("categories-search");

// عناصر إدارة الأسئلة الشائعة
const faqsForm = document.getElementById("faqs-form");
const saveFaqsButton = document.getElementById("save-faqs");

// عناصر إعدادات المتجر
const storeSettingsForm = document.getElementById("store-settings-form");
const storePhoneNumber = document.getElementById("store-phone-number");
const saveStoreSettingsButton = document.getElementById("save-store-settings");
const storeSettingsMessage = document.getElementById("store-settings-message");

// ======================================
// متغيرات عامة
// ======================================

let currentImageUrl = "";
let previewObjectUrl = null;
let selectedImageFile = null;

let selectedCategoryId = null;
let selectedCategoryName = "";
let productFormCategoryId = null;

let allProducts = [];
let categoryProducts = [];
let allCategories = [];

// ======================================
// أدوات مساعدة
// ======================================

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

function getSafeImageUrl(url) {
    const value = String(url || "").trim();

    if (/^https?:\/\//i.test(value)) {
        return escapeHTML(value);
    }

    if (value.startsWith("/uploads/")) {
        return escapeHTML(`${SERVER_URL}${value}`);
    }

    if (/^(\/|images\/)/i.test(value)) {
        return escapeHTML(value);
    }

    return "";
}

function showMessage(container, message) {
    container.innerHTML = `<p>${escapeHTML(message)}</p>`;
}

// ======================================
// معاينة الصور
// ======================================

function clearPreviewObjectUrl() {
    if (previewObjectUrl) {
        URL.revokeObjectURL(previewObjectUrl);
        previewObjectUrl = null;
    }
}

function showImagePreview(url) {
    if (!url) {
        imagePreview.src = "";
        imagePreview.hidden = true;
        removeImageButton.hidden = true;
        return;
    }

    imagePreview.src = url;
    imagePreview.hidden = false;
    removeImageButton.hidden = false;
}

function restoreCurrentImagePreview() {
    if (currentImageUrl) {
        showImagePreview(getSafeImageUrl(currentImageUrl));
    } else {
        showImagePreview("");
    }
}

function handleImageSelection(file, inputElement) {
    if (!file) return;

    const allowedTypes = [
        "image/jpeg",
        "image/png",
        "image/webp"
    ];

    if (!allowedTypes.includes(file.type)) {
        alert("اختر صورة بصيغة JPG أو PNG أو WEBP");

        inputElement.value = "";
        restoreCurrentImagePreview();
        return;
    }

    if (file.size > 5 * 1024 * 1024) {
        alert("حجم الصورة يجب ألا يتجاوز 5 ميغابايت");

        inputElement.value = "";
        restoreCurrentImagePreview();
        return;
    }

    clearPreviewObjectUrl();

    selectedImageFile = file;

    // إلغاء أي اختيار سابق من المصدر الآخر
    if (inputElement !== imageInput) {
        imageInput.value = "";
    }

    if (inputElement !== cameraInput) {
        cameraInput.value = "";
    }

    previewObjectUrl = URL.createObjectURL(file);

    showImagePreview(previewObjectUrl);
}

// اختيار صورة من المعرض أو الكمبيوتر
imageInput.addEventListener("change", () => {
    const file = imageInput.files[0];

    if (file) {
        handleImageSelection(file, imageInput);
    }
});

// التصوير بالكاميرا
cameraInput.addEventListener("change", () => {
    const file = cameraInput.files[0];

    if (file) {
        handleImageSelection(file, cameraInput);
    }
});

// فتح الكاميرا
document.getElementById("open-camera").addEventListener("click", () => {
    cameraInput.click();
});

// فتح المعرض
document.getElementById("open-gallery").addEventListener("click", () => {
    imageInput.click();
});

// إلغاء الصورة الجديدة المختارة
removeImageButton.addEventListener("click", () => {
    selectedImageFile = null;

    imageInput.value = "";
    cameraInput.value = "";

    clearPreviewObjectUrl();
    restoreCurrentImagePreview();
});

// ======================================
// التنقل بين الأقسام
// ======================================

const navigationLinks = document.querySelectorAll(".sidebar-nav a");
const sections = document.querySelectorAll(".admin-section");
const pageTitle = document.getElementById("page-title");

navigationLinks.forEach(link => {
    link.addEventListener("click", event => {
        event.preventDefault();

        const sectionId = link.dataset.section;
        const selectedSection = document.getElementById(sectionId);

        if (!selectedSection) return;

        navigationLinks.forEach(item => {
            item.classList.remove("active");
        });

        link.classList.add("active");

        sections.forEach(section => {
            section.classList.remove("active");
        });

        selectedSection.classList.add("active");

        pageTitle.textContent = link.textContent.trim();

        if (sectionId === "products") {
            // إعادة الاستمارة إلى قسم المنتجات إذا كانت داخل تصنيف
            if (productFormContainer.parentElement !== productsSection) {
                productsSection.insertBefore(
                    productFormContainer,
                    productsList
                );
            }

            loadCategories();
            loadProducts();
        }

        if (sectionId === "orders") {
            loadOrders();
        }

        if (sectionId === "categories") {
            closeCategoryDetails();
            loadCategories();
        }
        if (sectionId === "faqs") {
            loadFaqs();
        }
        if (sectionId === "settings") {
            loadStoreSettings();
        }
    });
});

// ======================================
// إدارة التصنيفات
// ======================================

async function loadCategories() {
    categoriesList.innerHTML = "<p>جاري تحميل التصنيفات...</p>";

    try {
        const response = await fetch(`${API_URL}/categories`);
        const data = await response.json();

        if (!response.ok || !data.success) {
            showMessage(categoriesList, "فشل تحميل التصنيفات");
            return;
        }

        const categories = data.categories || [];

        allCategories = categories;
        const previousSelection = categorySelect.value;

        categorySelect.innerHTML =
            '<option value="">بدون تصنيف</option>';

        categories.forEach(category => {
            const option = document.createElement("option");

            option.value = category.id;
            option.textContent = category.name;

            categorySelect.appendChild(option);
        });

        categorySelect.value = previousSelection;

        if (selectedCategoryId !== null) {
            const currentCategory = categories.find(category =>
                Number(category.id) === Number(selectedCategoryId)
            );

            if (currentCategory) {
                selectedCategoryName = currentCategory.name;

                categoryDetailsTitle.textContent =
                    `منتجات تصنيف: ${selectedCategoryName}`;
            }
        }
        filterCategories();

    } catch (error) {
        console.error("خطأ في تحميل التصنيفات:", error);

        showMessage(categoriesList, "تعذر الاتصال بالسيرفر");
    }
}
// عرض بطاقات التصنيفات
function renderCategoryCards(categories) {
    if (categories.length === 0) {
        const hasSearch = categoriesSearch.value.trim().length > 0;

        showMessage(
            categoriesList,
            hasSearch
                ? "لا توجد تصنيفات مطابقة للبحث"
                : "لا توجد تصنيفات حالياً"
        );

        return;
    }

    categoriesList.innerHTML = categories.map(category => `
        <div class="category-card">

            <h3>${escapeHTML(category.name)}</h3>

            <div class="category-card-actions">

                <button
                    type="button"
                    class="view-category-products"
                    data-id="${Number(category.id)}"
                    data-name="${escapeHTML(category.name)}">
                    عرض المنتجات
                </button>

                <button
                    type="button"
                    class="add-category-product"
                    data-id="${Number(category.id)}"
                    data-name="${escapeHTML(category.name)}">
                    + إضافة منتج
                </button>

                <button
                    type="button"
                    class="edit-category"
                    data-id="${Number(category.id)}"
                    data-name="${escapeHTML(category.name)}">
                    تعديل
                </button>

                <button
                    type="button"
                    class="delete-category"
                    data-id="${Number(category.id)}">
                    حذف
                </button>

            </div>

        </div>
    `).join("");
}

// البحث عن التصنيفات بالاسم
function filterCategories() {
    const searchValue = categoriesSearch.value
        .trim()
        .toLocaleLowerCase();

    const filteredCategories = allCategories.filter(category =>
        String(category.name || "")
            .toLocaleLowerCase()
            .includes(searchValue)
    );

    renderCategoryCards(filteredCategories);
}

// تشغيل البحث أثناء الكتابة
categoriesSearch.addEventListener("input", filterCategories);

// فتح صفحة تصنيف
async function openCategoryDetails(categoryId, categoryName) {
    selectedCategoryId = Number(categoryId);
    selectedCategoryName = categoryName;

    categoryDetailsTitle.textContent =
        `منتجات تصنيف: ${selectedCategoryName}`;

    categoriesList.hidden = true;
    categoryFormContainer.hidden = true;
    categoryDetailsContainer.hidden = false;

    categoryProductsSearch.value = "";

    await loadCategoryProducts(selectedCategoryId);
}

// الرجوع إلى قائمة التصنيفات
function closeCategoryDetails() {
    selectedCategoryId = null;
    selectedCategoryName = "";

    categoryDetailsContainer.hidden = true;
    categoriesList.hidden = false;

    productFormContainer.hidden = true;

    resetProductForm();

    productsSection.insertBefore(
        productFormContainer,
        productsList
    );
}

backToCategoriesButton.addEventListener("click", () => {
    closeCategoryDetails();
});

// ======================================
// عرض بطاقات المنتجات أفقيًا
// ======================================

function renderProductCards(products, container, trackId) {
    if (products.length === 0) {
        showMessage(container, "لا توجد منتجات مطابقة للبحث");
        return;
    }

    const cardsHTML = products.map(product => {
        const imageUrl = getSafeImageUrl(product.image_url);

        return `
            <div class="product-card">

                ${imageUrl
                ? `<img
                            class="product-card-image"
                            src="${imageUrl}"
                            alt="${escapeHTML(product.name)}"
                            loading="lazy"
                        >`
                : ""
            }

                <h3>${escapeHTML(product.name)}</h3>

                <p>
                    السعر:
                    ${escapeHTML(product.price)}
                    دج
                </p>

                <p>
                    الوحدة:
                    ${escapeHTML(product.unit)}
                </p>

                <p>
                    الحالة:
                    ${product.available ? "متوفر" : "غير متوفر"}
                </p>

                <p>
                    ${escapeHTML(product.description || "بدون وصف")}
                </p>

                <button
                    type="button"
                    class="edit-product"
                    data-id="${Number(product.id)}">
                    تعديل
                </button>

                <button
                    type="button"
                    class="delete-product"
                    data-id="${Number(product.id)}">
                    حذف
                </button>

            </div>
        `;
    }).join("");

    container.innerHTML = `
        <div class="product-carousel-shell">

            <div class="product-carousel-controls">

                <button
                    type="button"
                    class="carousel-next"
                    data-scroll-target="${trackId}"
                    aria-label="المنتجات التالية">
                    ‹
                </button>

                <button
                    type="button"
                    class="carousel-previous"
                    data-scroll-target="${trackId}"
                    aria-label="المنتجات السابقة">
                    ›
                </button>

            </div>

            <div
                class="product-carousel-track"
                id="${trackId}">

                ${cardsHTML}

            </div>

        </div>
    `;

    updateCarouselButtons(container);
}

// تحديث حالة أسهم التمرير
function updateCarouselButtons(container) {
    const track = container.querySelector(".product-carousel-track");

    if (!track) return;

    const buttons = container.querySelectorAll(
        ".product-carousel-controls button"
    );

    const nextButton = container.querySelector(".carousel-next");
    const previousButton = container.querySelector(".carousel-previous");

    if (!nextButton || !previousButton) return;

    const maxScroll = track.scrollWidth - track.clientWidth;

    nextButton.disabled = track.scrollLeft <= -maxScroll + 2;
    previousButton.disabled = track.scrollLeft >= -2;

    if (Math.abs(track.scrollLeft) < 2 && maxScroll <= 2) {
        nextButton.disabled = true;
        previousButton.disabled = true;
    }
}

// أسهم التمرير
document.addEventListener("click", event => {
    const button = event.target.closest(
        ".carousel-next, .carousel-previous"
    );

    if (!button) return;

    const trackId = button.dataset.scrollTarget;
    const track = document.getElementById(trackId);

    if (!track) return;

    const direction = button.classList.contains("carousel-next")
        ? -1
        : 1;

    track.scrollBy({
        left: direction * track.clientWidth * 0.75,
        behavior: "smooth"
    });
});

// تحديث الأسهم عند التمرير
document.addEventListener("scroll", event => {
    if (!event.target.classList?.contains("product-carousel-track")) {
        return;
    }

    const shell = event.target.closest(".product-carousel-shell");

    if (shell) {
        updateCarouselButtons(shell);
    }
}, true);

// ======================================
// تحميل جميع المنتجات
// ======================================

async function loadProducts() {
    productsList.innerHTML = "<p>جاري تحميل المنتجات...</p>";

    try {
        const response = await fetch(`${API_URL}/products`);
        const data = await response.json();

        if (!response.ok || !data.success) {
            showMessage(productsList, "فشل تحميل المنتجات");
            return;
        }

        allProducts = data.products || [];

        document.getElementById("products-count").textContent =
            allProducts.length;

        filterAllProducts();

    } catch (error) {
        console.error("خطأ في تحميل المنتجات:", error);

        showMessage(productsList, "تعذر الاتصال بالسيرفر");
    }
}

// البحث في جميع المنتجات
function filterAllProducts() {
    const searchValue = productsSearch.value.trim().toLowerCase();

    const filteredProducts = allProducts.filter(product =>
        String(product.name || "")
            .toLowerCase()
            .includes(searchValue)
    );

    renderProductCards(
        filteredProducts,
        productsList,
        "products-track"
    );
}

productsSearch.addEventListener("input", filterAllProducts);

// ======================================
// تحميل منتجات تصنيف معين
// ======================================

async function loadCategoryProducts(categoryId) {
    categoryProductsList.innerHTML =
        "<p>جاري تحميل منتجات التصنيف...</p>";

    try {
        const response = await fetch(`${API_URL}/products`);
        const data = await response.json();

        if (!response.ok || !data.success) {
            showMessage(categoryProductsList, "فشل تحميل المنتجات");
            return;
        }

        const products = data.products || [];

        categoryProducts = products.filter(product =>
            Number(product.category_id) === Number(categoryId)
        );

        filterCategoryProducts();

    } catch (error) {
        console.error("خطأ في تحميل منتجات التصنيف:", error);

        showMessage(categoryProductsList, "تعذر الاتصال بالسيرفر");
    }
}

// البحث داخل التصنيف المفتوح
function filterCategoryProducts() {
    const searchValue = categoryProductsSearch.value
        .trim()
        .toLowerCase();

    const filteredProducts = categoryProducts.filter(product =>
        String(product.name || "")
            .toLowerCase()
            .includes(searchValue)
    );

    renderProductCards(
        filteredProducts,
        categoryProductsList,
        "category-products-track"
    );
}

categoryProductsSearch.addEventListener(
    "input",
    filterCategoryProducts
);

// ======================================
// نموذج المنتج
// ======================================

function resetProductForm() {
    productForm.reset();
    toggleProductSizesOptions();

    clearPreviewObjectUrl();

    selectedImageFile = null;
    currentImageUrl = "";
    productFormCategoryId = null;

    imageInput.value = "";
    cameraInput.value = "";

    imagePreview.src = "";
    imagePreview.hidden = true;
    removeImageButton.hidden = true;

    document.getElementById("product-id").value = "";

    document.getElementById("product-available").checked = true;

    document.getElementById("product-form-title").textContent =
        "إضافة منتج جديد";

    document.getElementById("save-product").textContent =
        "حفظ المنتج";
}

function showProductForm() {
    productFormContainer.hidden = false;

    productFormContainer.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}

// إضافة منتج من قسم المنتجات
document.getElementById("show-product-form").addEventListener(
    "click",
    async () => {

        resetProductForm();

        await loadCategories();

        categorySelect.value = "";

        productsSection.insertBefore(
            productFormContainer,
            productsList
        );

        showProductForm();
    }
);

// إضافة منتج من داخل التصنيف
addProductToCategoryButton.addEventListener("click", async () => {
    const categoryId = selectedCategoryId;

    resetProductForm();

    productFormCategoryId = categoryId;

    await loadCategories();

    categorySelect.value = String(categoryId);

    categoryDetailsContainer.insertBefore(
        productFormContainer,
        categoryProductsList
    );

    showProductForm();
});

// إلغاء نموذج المنتج
document.getElementById("cancel-product-form").addEventListener(
    "click",
    () => {
        productFormContainer.hidden = true;
        resetProductForm();

        if (selectedCategoryId !== null) {
            categoryDetailsContainer.insertBefore(
                productFormContainer,
                categoryProductsList
            );
        } else {
            productsSection.insertBefore(
                productFormContainer,
                productsList
            );
        }
    }
);

// ======================================
// إضافة أو تعديل منتج
// ======================================

productForm.addEventListener("submit", async event => {
    event.preventDefault();

    const productId = document.getElementById("product-id").value;

    const name = document.getElementById("product-name").value.trim();
    const price = Number(document.getElementById("product-price").value);

    if (!name || !Number.isFinite(price) || price < 0) {
        alert("يرجى إدخال اسم وسعر صحيحين");
        return;
    }

    // التحقق من اختيار حجم واحد على الأقل
    if (
        productHasSizes.checked &&
        document.querySelectorAll('input[name="product-sizes"]:checked').length === 0
    ) {
        alert("يرجى اختيار حجم واحد على الأقل للمنتج");
        return;
    }

    const formData = new FormData();

    formData.append("name", name);
    formData.append("price", String(price));

    formData.append(
        "unit",
        document.getElementById("product-unit").value
    );

    formData.append(
        "description",
        document.getElementById("product-description").value.trim()
    );

    formData.append(
        "available",
        String(document.getElementById("product-available").checked)
    );

    const categoryId = categorySelect.value;

    formData.append("category_id", categoryId);
    const hasSizes = productHasSizes.checked;

    const selectedSizes = hasSizes
        ? Array.from(
            document.querySelectorAll('input[name="product-sizes"]:checked')
        ).map(input => input.value)
        : [];

    formData.append("sizes", JSON.stringify(selectedSizes));

    if (selectedImageFile) {
        formData.append("image", selectedImageFile);
    }

    const saveButton = document.getElementById("save-product");

    saveButton.disabled = true;

    try {
        const url = productId
            ? `${API_URL}/products/${productId}`
            : `${API_URL}/products`;

        const method = productId ? "PUT" : "POST";

        const response = await fetch(url, {
            method,
            body: formData
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            const errors = data.errors
                ? Object.values(data.errors).join("\n")
                : data.message || "تعذرت العملية";

            alert(errors);
            return;
        }

        alert(data.message || "تم حفظ المنتج بنجاح");
        // الاحتفاظ بالتصنيف واسمه قبل إعادة ضبط النموذج
        const returnCategoryId = productFormCategoryId;
        const returnCategoryName = selectedCategoryName;

        productFormContainer.hidden = true;

        resetProductForm();

        await loadProducts();

        if (returnCategoryId != null) {

            // الانتقال إلى قسم التصنيفات
            sections.forEach(section => {
                section.classList.remove("active");
            });

            document.getElementById("categories").classList.add("active");

            navigationLinks.forEach(link => {
                const isCategories =
                    link.dataset.section === "categories";

                link.classList.toggle("active", isCategories);

                if (isCategories) {
                    pageTitle.textContent = link.textContent.trim();
                }
            });

            // فتح نفس التصنيف مباشرة دون طلب إضافي
            await openCategoryDetails(
                returnCategoryId,
                returnCategoryName
            );
        }
    } catch (error) {
        console.error("خطأ في حفظ المنتج:", error);

        alert("تعذر الاتصال بالسيرفر");
    } finally {
        saveButton.disabled = false;
    }
});

// ======================================
// تعديل منتج
// ======================================

async function editProduct(productId, fromCategory = false) {
    try {
        const response = await fetch(`${API_URL}/products/${productId}`);
        const data = await response.json();

        if (!response.ok || !data.success) {
            alert(data.message || "تعذر جلب المنتج");
            return;
        }

        const product = data.product;

        resetProductForm();

        if (fromCategory && selectedCategoryId !== null) {
            productFormCategoryId = selectedCategoryId;
        }

        await loadCategories();

        document.getElementById("product-id").value = product.id;

        document.getElementById("product-name").value =
            product.name || "";

        document.getElementById("product-price").value =
            product.price;

        document.getElementById("product-unit").value =
            product.unit;

        document.getElementById("product-description").value =
            product.description || "";

        document.getElementById("product-available").checked =
            Boolean(product.available);
        const savedSizes = Array.isArray(product.sizes)
            ? product.sizes
            : [];

        productHasSizes.checked = savedSizes.length > 0;

        document.querySelectorAll('input[name="product-sizes"]').forEach(input => {
            input.checked = savedSizes.includes(input.value);
        });

        toggleProductSizesOptions();
        categorySelect.value = product.category_id || "";

        currentImageUrl = product.image_url || "";

        restoreCurrentImagePreview();

        document.getElementById("product-form-title").textContent =
            "تعديل المنتج";

        document.getElementById("save-product").textContent =
            "حفظ التعديلات";

        if (fromCategory) {
            categoryDetailsContainer.insertBefore(
                productFormContainer,
                categoryProductsList
            );
        } else {
            productsSection.insertBefore(
                productFormContainer,
                productsList
            );
        }

        showProductForm();

    } catch (error) {
        console.error("خطأ في جلب المنتج:", error);

        alert("تعذر الاتصال بالسيرفر");
    }
}

// ======================================
// حذف منتج
// ======================================

async function deleteProduct(productId, button) {
    const confirmed = confirm("هل أنت متأكد من حذف هذا المنتج؟");

    if (!confirmed) return;

    button.disabled = true;

    try {
        const response = await fetch(`${API_URL}/products/${productId}`, {
            method: "DELETE"
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            alert(data.message || "تعذر حذف المنتج");
            return;
        }

        alert(data.message || "تم حذف المنتج");

        await loadProducts();

        if (selectedCategoryId !== null) {
            await loadCategoryProducts(selectedCategoryId);
        }

    } catch (error) {
        console.error("خطأ في حذف المنتج:", error);

        alert("تعذر الاتصال بالسيرفر");
    } finally {
        button.disabled = false;
    }
}

// أحداث قوائم المنتجات
async function handleProductListClick(event) {
    const editButton = event.target.closest(".edit-product");
    const deleteButton = event.target.closest(".delete-product");

    if (editButton) {
        const fromCategory =
            event.currentTarget === categoryProductsList;

        await editProduct(editButton.dataset.id, fromCategory);
        return;
    }

    if (deleteButton) {
        await deleteProduct(
            deleteButton.dataset.id,
            deleteButton
        );
    }
}

productsList.addEventListener("click", handleProductListClick);

categoryProductsList.addEventListener(
    "click",
    handleProductListClick
);

// ======================================
// إدارة الطلبات
// ======================================

async function loadOrders() {
    try {
        const response = await fetch(`${API_URL}/orders`);
        const data = await response.json();

        if (!response.ok || !data.success) {
            showMessage(ordersList, "فشل تحميل الطلبات");
            showMessage(allOrdersList, "فشل تحميل الطلبات");
            return;
        }

        const orders = data.orders || [];

        if (orders.length === 0) {
            showMessage(ordersList, "لا توجد طلبات حالياً");
            showMessage(allOrdersList, "لا توجد طلبات حالياً");
            return;
        }

        const ordersHTML = orders.map(order => `
            <div class="order-card">

                <h3>طلب رقم #${Number(order.id)}</h3>

                <p>
                    الزبون:
                    ${escapeHTML(order.customer_name)}
                </p>

                <p>
                    الهاتف:
                    ${escapeHTML(order.customer_phone)}
                </p>

                <p>
                    العنوان:
                    ${escapeHTML(order.customer_address)}
                </p>

                <p>
                    المبلغ:
                    ${escapeHTML(order.total_amount)}
                    دج
                </p>

                <p>
                    الحالة:
                    ${escapeHTML(order.order_status)}
                </p>

                <h4>المنتجات:</h4>

                ${(order.items || []).map(item => `
                    <p>
                        ${escapeHTML(item.product_name)}
                        -
                        ${escapeHTML(item.quantity)}
                        ${escapeHTML(item.unit)}
                    </p>
                `).join("")}

            </div>
        `).join("");

        ordersList.innerHTML = ordersHTML;
        allOrdersList.innerHTML = ordersHTML;

    } catch (error) {
        console.error("خطأ في تحميل الطلبات:", error);

        showMessage(ordersList, "تعذر الاتصال بالسيرفر");
        showMessage(allOrdersList, "تعذر الاتصال بالسيرفر");
    }
}

// ======================================
// إضافة أو تعديل تصنيف
// ======================================

document.getElementById("show-category-form").addEventListener(
    "click",
    () => {

        categoryForm.reset();

        document.getElementById("category-id").value = "";

        document.getElementById("category-form-title").textContent =
            "إضافة تصنيف جديد";

        document.getElementById("save-category").textContent =
            "حفظ التصنيف";

        categoryFormContainer.hidden = false;
    }
);

document.getElementById("cancel-category-form").addEventListener(
    "click",
    () => {

        categoryForm.reset();
        categoryFormContainer.hidden = true;
    }
);

categoryForm.addEventListener("submit", async event => {
    event.preventDefault();

    const categoryId = document.getElementById("category-id").value;

    const name = document.getElementById("category-name").value.trim();

    if (!name) {
        alert("يرجى إدخال اسم التصنيف");
        return;
    }

    const saveButton = document.getElementById("save-category");

    saveButton.disabled = true;

    try {
        const url = categoryId
            ? `${API_URL}/categories/${categoryId}`
            : `${API_URL}/categories`;

        const method = categoryId ? "PUT" : "POST";

        const response = await fetch(url, {
            method,
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ name })
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            alert(data.message || "تعذرت العملية");
            return;
        }

        alert(data.message || "تم حفظ التصنيف بنجاح");

        categoryForm.reset();
        categoryFormContainer.hidden = true;

        await loadCategories();

    } catch (error) {
        console.error("خطأ في حفظ التصنيف:", error);

        alert("تعذر الاتصال بالسيرفر");
    } finally {
        saveButton.disabled = false;
    }
});

// ======================================
// أحداث بطاقات التصنيفات
// ======================================

categoriesList.addEventListener("click", async event => {
    const viewButton = event.target.closest(".view-category-products");
    const addButton = event.target.closest(".add-category-product");
    const editButton = event.target.closest(".edit-category");
    const deleteButton = event.target.closest(".delete-category");

    if (viewButton) {
        await openCategoryDetails(
            viewButton.dataset.id,
            viewButton.dataset.name
        );

        return;
    }

    if (addButton) {
        await openCategoryDetails(
            addButton.dataset.id,
            addButton.dataset.name
        );

        addProductToCategoryButton.click();

        return;
    }

    if (editButton) {
        document.getElementById("category-id").value =
            editButton.dataset.id;

        document.getElementById("category-name").value =
            editButton.dataset.name;

        document.getElementById("category-form-title").textContent =
            "تعديل التصنيف";

        document.getElementById("save-category").textContent =
            "حفظ التعديلات";

        categoryFormContainer.hidden = false;

        categoryFormContainer.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });

        return;
    }

    if (deleteButton) {
        const categoryId = Number(deleteButton.dataset.id);

        const confirmed = confirm(
            "هل أنت متأكد من حذف هذا التصنيف؟ المنتجات المرتبطة به ستبقى دون تصنيف."
        );

        if (!confirmed) return;

        deleteButton.disabled = true;

        try {
            const response = await fetch(
                `${API_URL}/categories/${categoryId}`,
                { method: "DELETE" }
            );

            const data = await response.json();

            if (!response.ok || !data.success) {
                alert(data.message || "تعذر حذف التصنيف");
                return;
            }

            alert(data.message || "تم حذف التصنيف بنجاح");

            if (selectedCategoryId === categoryId) {
                closeCategoryDetails();
            }

            await loadCategories();
            await loadProducts();

        } catch (error) {
            console.error("خطأ في حذف التصنيف:", error);

            alert("تعذر الاتصال بالسيرفر");
        } finally {
            deleteButton.disabled = false;
        }
    }
});


// ======================================
// تحميل إعدادات المتجر
// ======================================

async function loadStoreSettings() {
    try {
        const response = await fetch(`${API_URL}/settings`);
        const data = await response.json();

        if (!response.ok || !data.success) {
            storeSettingsMessage.textContent =
                data.message || "تعذر تحميل إعدادات المتجر";
            return;
        }

        storePhoneNumber.value =
            data.settings.phone_number || "";

        storeSettingsMessage.textContent = "";

    } catch (error) {
        console.error("خطأ في تحميل إعدادات المتجر:", error);

        storeSettingsMessage.textContent =
            "تعذر الاتصال بالسيرفر أثناء تحميل الإعدادات";
    }
}

// ======================================
// حفظ إعدادات المتجر
// ======================================

storeSettingsForm.addEventListener("submit", async event => {
    event.preventDefault();

    const phoneNumber = storePhoneNumber.value.trim();

    if (phoneNumber.length > 30) {
        alert("رقم الهاتف طويل جداً");
        return;
    }

    saveStoreSettingsButton.disabled = true;
    storeSettingsMessage.textContent = "جاري حفظ الإعدادات...";

    try {
        const response = await fetch(`${API_URL}/settings`, {
            method: "PUT",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                phone_number: phoneNumber
            })
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            storeSettingsMessage.textContent =
                data.message || "تعذر حفظ الإعدادات";
            return;
        }

        storeSettingsMessage.textContent =
            "تم حفظ رقم الهاتف بنجاح";

    } catch (error) {
        console.error("خطأ في حفظ إعدادات المتجر:", error);

        storeSettingsMessage.textContent =
            "تعذر الاتصال بالسيرفر أثناء الحفظ";

    } finally {
        saveStoreSettingsButton.disabled = false;
    }
});

// ======================================
// تحميل الأسئلة الشائعة
// ======================================

async function loadFaqs() {
    try {
        const response = await fetch(`${API_URL}/faqs`);
        const data = await response.json();

        if (!response.ok || !data.success) {
            alert(data.message || "تعذر تحميل الأسئلة الشائعة");
            return;
        }

        // تفريغ الخانات الخمس بعد نجاح الجلب فقط
        for (let i = 1; i <= 5; i++) {
            document.getElementById(`faq-question-${i}`).value = "";
            document.getElementById(`faq-answer-${i}`).value = "";
        }

        // توزيع الأسئلة حسب ترتيبها
        (data.faqs || []).forEach(faq => {
            const order = Number(faq.display_order);

            if (order < 1 || order > 5) return;

            document.getElementById(`faq-question-${order}`).value =
                String(faq.question ?? "");

            document.getElementById(`faq-answer-${order}`).value =
                String(faq.answer ?? "");
        });

    } catch (error) {
        console.error("خطأ في تحميل الأسئلة الشائعة:", error);
        alert("تعذر الاتصال بالسيرفر أثناء تحميل الأسئلة");
    }
}
// ======================================
// حفظ الأسئلة الشائعة
// ======================================

faqsForm.addEventListener("submit", async event => {
    event.preventDefault();

    const faqs = Array.from({ length: 5 }, (_, index) => ({
        question: document.getElementById(`faq-question-${index + 1}`).value.trim(),
        answer: document.getElementById(`faq-answer-${index + 1}`).value.trim()
    }));

    // التحقق من أن السؤال والجواب موجودان معًا
    const hasMismatch = faqs.some(faq =>
        (faq.question === "") !== (faq.answer === "")
    );

    if (hasMismatch) {
        alert("كل سؤال يجب أن تكون له إجابة، أو اترك الاثنين فارغين.");
        return;
    }

    saveFaqsButton.disabled = true;

    try {
        const response = await fetch(`${API_URL}/faqs`, {
            method: "PUT",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ faqs })
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            alert(data.message || "تعذر حفظ الأسئلة الشائعة");
            return;
        }

        alert(data.message || "تم حفظ الأسئلة الشائعة بنجاح");

        await loadFaqs();

    } catch (error) {
        console.error("خطأ في حفظ الأسئلة الشائعة:", error);
        alert("تعذر الاتصال بالسيرفر أثناء الحفظ");

    } finally {
        saveFaqsButton.disabled = false;
    }
});

// ======================================
// تشغيل لوحة الإدارة
// ======================================

loadOrders();
loadProducts();
loadCategories();