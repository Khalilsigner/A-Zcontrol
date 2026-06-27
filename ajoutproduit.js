const PRODUCT_STORAGE_KEY = "az3_products";
const MOVEMENT_STORAGE_KEY = "az3_stock_movements";

const openProductModalBtn = document.getElementById("open-product-modal");
const closeProductModalBtn = document.getElementById("close-product-modal");
const productModal = document.getElementById("product-modal");
const productForm = document.getElementById("product-form");

const openMovementModalBtn = document.getElementById("open-movement-modal");
const closeMovementModalBtn = document.getElementById("close-movement-modal");
const movementModal = document.getElementById("movement-modal");
const movementForm = document.getElementById("movement-form");
const movementProductSelect = document.getElementById("movement-product");

const productsList = document.getElementById("products-list");
const productsEmpty = document.getElementById("products-empty");
const searchProductInput = document.getElementById("search-product");
const categoryFilter = document.getElementById("category-filter");

const productsTotalCount = document.getElementById("products-total-count");
const stockValueTotal = document.getElementById("stock-value-total");
const lowStockCount = document.getElementById("low-stock-count");
const monthlyMovementsCount = document.getElementById("monthly-movements-count");
const productSubmitButton = productForm.querySelector("button[type='submit']");

let products = normalizeProducts(loadProducts());
let movements = loadMovements();
let editingProductId = null;

function loadProducts() {
    try {
        const data = localStorage.getItem(PRODUCT_STORAGE_KEY);
        return data ? JSON.parse(data) : [];
    } catch (error) {
        return [];
    }
}

function normalizeProducts(items) {
    return items.map((product, index) => ({
        ...product,
        id: String(product.id || `${Date.now()}-${index}-${Math.random()}`),
        quantity: Number(product.quantity) || 0,
        minStock: Number(product.minStock) || 0,
        price: Number(product.price) || 0
    }));
}

function saveProducts() {
    localStorage.setItem(PRODUCT_STORAGE_KEY, JSON.stringify(products));
}

function loadMovements() {
    try {
        const data = localStorage.getItem(MOVEMENT_STORAGE_KEY);
        return data ? JSON.parse(data) : [];
    } catch (error) {
        return [];
    }
}

function saveMovements() {
    localStorage.setItem(MOVEMENT_STORAGE_KEY, JSON.stringify(movements));
}

function openProductModal() {
    productModal.classList.remove("hidden");
}

function closeProductModal() {
    productModal.classList.add("hidden");
    editingProductId = null;
    setProductSubmitMode(false);
}

function openMovementModal() {
    populateMovementProducts();
    movementModal.classList.remove("hidden");
}

function closeMovementModal() {
    movementModal.classList.add("hidden");
}

function setProductSubmitMode(isEdit) {
    productSubmitButton.textContent = isEdit ? "Mettre à jour le produit" : "Ajouter le produit";
}

function openCreateProductModal() {
    productForm.reset();
    document.getElementById("product-quantity").value = "0";
    document.getElementById("product-min-stock").value = "0";
    document.getElementById("product-price").value = "0";
    editingProductId = null;
    setProductSubmitMode(false);
    openProductModal();
}

function openEditProductModal(productId) {
    const product = products.find((item) => item.id === productId);
    if (!product) {
        return;
    }

    productForm.querySelector("#product-name").value = product.name;
    productForm.querySelector("#product-sku").value = product.sku;
    productForm.querySelector("#product-category").value = product.category;
    productForm.querySelector("#product-location").value = product.location;
    productForm.querySelector("#product-quantity").value = String(product.quantity);
    productForm.querySelector("#product-min-stock").value = String(product.minStock);
    productForm.querySelector("#product-price").value = String(product.price);

    editingProductId = productId;
    setProductSubmitMode(true);
    openProductModal();
}

function formatCurrency(value) {
    const amount = Number(value) || 0;
    return `${amount.toFixed(2)} FCFA`;
}

function isCurrentMonth(dateString) {
    const date = new Date(dateString);
    if (Number.isNaN(date.getTime())) {
        return false;
    }

    const now = new Date();
    return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
}

function updateStockCounters() {
    const totalProducts = products.length;
    const totalValue = products.reduce((sum, product) => sum + product.quantity * product.price, 0);
    const lowStock = products.filter((product) => product.quantity <= product.minStock).length;
    const monthlyMovements = movements.filter((movement) => isCurrentMonth(movement.createdAt)).length;

    productsTotalCount.textContent = String(totalProducts);
    stockValueTotal.textContent = formatCurrency(totalValue);
    lowStockCount.textContent = String(lowStock);
    monthlyMovementsCount.textContent = String(monthlyMovements);
}

function populateMovementProducts() {
    movementProductSelect.innerHTML = '<option value="" selected disabled>Sélectionner un produit</option>';
    products.forEach((product) => {
        const option = document.createElement("option");
        option.value = product.id;
        option.textContent = `${product.name} (${product.sku})`;
        movementProductSelect.appendChild(option);
    });
}

function buildProductCard(product) {
    const isLowStock = product.quantity <= product.minStock;
    const statusClass = isLowStock ? "status-inactif" : "status-actif";
    const statusText = isLowStock ? "Stock faible" : "Stock OK";

    const item = document.createElement("div");
    item.className = "product-item";
    item.innerHTML = `
        <div>
            <h4>${product.name}</h4>
            <p>SKU: ${product.sku}</p>
            <p>${product.category} • ${product.location}</p>
            <p>Qté: ${product.quantity} • Min: ${product.minStock} • Prix: ${formatCurrency(product.price)}</p>
        </div>
        <div class="item-actions">
            <span class="client-status ${statusClass}">${statusText}</span>
            <button type="button" class="btn-edit" data-edit-product-id="${product.id}">Modifier</button>
            <button type="button" class="btn-delete" data-product-id="${product.id}">Supprimer</button>
        </div>
    `;

    return item;
}

function renderProducts() {
    const search = searchProductInput.value.trim().toLowerCase();
    const selectedCategory = categoryFilter.value;

    const filteredProducts = products.filter((product) => {
        const matchesSearch =
            product.name.toLowerCase().includes(search) ||
            product.sku.toLowerCase().includes(search);
        const matchesCategory =
            selectedCategory === "Toutes les catégories" || product.category === selectedCategory;

        return matchesSearch && matchesCategory;
    });

    productsList.innerHTML = "";

    if (!filteredProducts.length) {
        productsEmpty.style.display = "block";
        productsEmpty.textContent =
            products.length === 0
                ? "Aucun produit en stock. Commencez par ajouter votre premier produit."
                : "Aucun produit ne correspond aux filtres.";
        return;
    }

    productsEmpty.style.display = "none";
    filteredProducts.forEach((product) => {
        productsList.appendChild(buildProductCard(product));
    });
}

function addProduct(event) {
    event.preventDefault();

    const formData = new FormData(productForm);
    const payload = {
        name: String(formData.get("name") || "").trim(),
        sku: String(formData.get("sku") || "").trim(),
        category: String(formData.get("category") || "").trim(),
        location: String(formData.get("location") || "").trim(),
        quantity: Number(formData.get("quantity") || 0),
        minStock: Number(formData.get("minStock") || 0),
        price: Number(formData.get("price") || 0)
    };

    if (editingProductId) {
        const index = products.findIndex((product) => product.id === editingProductId);
        if (index !== -1) {
            products[index] = { ...products[index], ...payload };
        }
    } else {
        products.unshift({
            id: `${Date.now()}-${Math.random()}`,
            ...payload,
            createdAt: new Date().toISOString()
        });
    }

    saveProducts();
    updateStockCounters();
    renderProducts();
    populateMovementProducts();

    closeProductModal();
}

function addMovement(event) {
    event.preventDefault();

    const formData = new FormData(movementForm);
    const productId = String(formData.get("productId") || "");
    const type = String(formData.get("type") || "");
    const quantity = Number(formData.get("quantity") || 0);

    if (!productId || !type || quantity <= 0) {
        return;
    }

    const product = products.find((item) => item.id === productId);
    if (!product) {
        return;
    }

    if (type === "sortie" && quantity > product.quantity) {
        alert("Stock insuffisant pour cette sortie.");
        return;
    }

    if (type === "entree") {
        product.quantity += quantity;
    } else {
        product.quantity -= quantity;
    }

    movements.unshift({
        productId,
        type,
        quantity,
        createdAt: new Date().toISOString()
    });

    saveProducts();
    saveMovements();
    updateStockCounters();
    renderProducts();

    movementForm.reset();
    document.getElementById("movement-quantity").value = "1";
    closeMovementModal();
}

function deleteProduct(productId) {
    const nextProducts = products.filter((product) => product.id !== productId);
    if (nextProducts.length === products.length) {
        return;
    }

    products = nextProducts;
    movements = movements.filter((movement) => String(movement.productId) !== String(productId));
    saveProducts();
    saveMovements();
    updateStockCounters();
    renderProducts();
    populateMovementProducts();
}

openProductModalBtn.addEventListener("click", openCreateProductModal);
closeProductModalBtn.addEventListener("click", closeProductModal);
openMovementModalBtn.addEventListener("click", openMovementModal);
closeMovementModalBtn.addEventListener("click", closeMovementModal);

productModal.addEventListener("click", (event) => {
    if (event.target === productModal) {
        closeProductModal();
    }
});

movementModal.addEventListener("click", (event) => {
    if (event.target === movementModal) {
        closeMovementModal();
    }
});

document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
        if (!productModal.classList.contains("hidden")) {
            closeProductModal();
        }
        if (!movementModal.classList.contains("hidden")) {
            closeMovementModal();
        }
    }
});

productForm.addEventListener("submit", addProduct);
movementForm.addEventListener("submit", addMovement);
searchProductInput.addEventListener("input", renderProducts);
categoryFilter.addEventListener("change", renderProducts);
productsList.addEventListener("click", (event) => {
    const editButton = event.target.closest("[data-edit-product-id]");
    if (editButton) {
        openEditProductModal(editButton.dataset.editProductId);
        return;
    }

    const button = event.target.closest("[data-product-id]");
    if (!button) {
        return;
    }

    const { productId } = button.dataset;
    if (window.confirm("Supprimer ce produit ?")) {
        deleteProduct(productId);
    }
});

saveProducts();
setProductSubmitMode(false);
updateStockCounters();
renderProducts();
populateMovementProducts();

