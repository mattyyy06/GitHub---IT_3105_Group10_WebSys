/* ================= HELPERS & USER-SCOPED STORAGE ================= */

function escapeHtml(value) {
    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

function getCurrentUser() {
    try {
        return JSON.parse(localStorage.getItem("furni_current_user"));
    } catch {
        return null;
    }
}

function isAdminUser() {
    const user = getCurrentUser();
    return Boolean(user && user.role === "admin");
}

function getStorageKey(baseKey) {
    const user = getCurrentUser();
    if (!user) return `${baseKey}_guest`;
    if (user.role === "admin") return `${baseKey}_admin`;
    return `${baseKey}_${user.email.toLowerCase()}`;
}

let cart = isAdminUser() ? [] : (JSON.parse(localStorage.getItem(getStorageKey("furni_cart"))) || []);
let wishlist = isAdminUser() ? [] : (JSON.parse(localStorage.getItem(getStorageKey("furni_wishlist"))) || []);
let orderHistory = isAdminUser() ? [] : (JSON.parse(localStorage.getItem(getStorageKey("furni_orders"))) || []);

function saveState() {
    if (isAdminUser()) return;
    localStorage.setItem(getStorageKey("furni_cart"), JSON.stringify(cart));
    localStorage.setItem(getStorageKey("furni_wishlist"), JSON.stringify(wishlist));
    localStorage.setItem(getStorageKey("furni_orders"), JSON.stringify(orderHistory));
}

/* ================= CART ================= */

function addToCart(name, price) {
    if (isAdminUser()) {
        window.location.href = "admin.html";
        return;
    }

    const existing = cart.find(item => item.name === name);
    if (existing) {
        existing.quantity++;
    } else {
        cart.push({ name, price: Number(price), quantity: 1 });
    }

    saveState();
    updateCart();
    showMessage(`${name} added to your cart!`);
}

function changeQuantity(index, delta) {
    if (!cart[index]) return;

    cart[index].quantity += delta;
    if (cart[index].quantity <= 0) {
        cart.splice(index, 1);
    }

    saveState();
    updateCart();
}

function removeItem(index) {
    cart.splice(index, 1);
    saveState();
    updateCart();
}

function updateCart() {
    const items = document.getElementById("cartItems");
    const count = document.getElementById("cartCount");
    const total = document.getElementById("cartTotal");

    if (!items || !count || !total) return;

    items.innerHTML = "";
    let totalPrice = 0;
    let totalItems = 0;

    if (cart.length === 0) {
        items.innerHTML = `<p style="color:#777; text-align:center; padding:40px 0;">Your cart is currently empty.</p>`;
    } else {
        cart.forEach((item, index) => {
            totalPrice += item.price * item.quantity;
            totalItems += item.quantity;

            items.innerHTML += `
                <div class="cart-item">
                    <div>
                        <h4>${escapeHtml(item.name)}</h4>
                        <p>₱${item.price.toLocaleString()} each</p>
                        <div style="display:flex; align-items:center; gap:8px; margin-top:8px;">
                            <button type="button" onclick="changeQuantity(${index}, -1)" style="width:24px; height:24px; border:1px solid #ccc; background:#fff; border-radius:4px;">−</button>
                            <span style="font-size:12px; font-weight:bold;">${item.quantity}</span>
                            <button type="button" onclick="changeQuantity(${index}, 1)" style="width:24px; height:24px; border:1px solid #ccc; background:#fff; border-radius:4px;">+</button>
                            <button type="button" class="remove-btn" style="margin-top:0; margin-left:8px;" onclick="removeItem(${index})">Remove</button>
                        </div>
                    </div>
                    <strong>₱${(item.price * item.quantity).toLocaleString()}</strong>
                </div>
            `;
        });
    }

    count.textContent = totalItems;
    total.textContent = totalPrice.toLocaleString();
}

function toggleCart() {
    if (isAdminUser()) return;
    document.getElementById("cartOverlay")?.classList.toggle("open");
}

/* ================= SEARCH ================= */

function toggleSearch() {
    const searchArea = document.getElementById("search-Area");
    searchArea.classList.toggle("show");
    if (searchArea.classList.contains("show")) {
        document.getElementById("searchInput")?.focus();
    }
}

function searchProducts() {
    const searchInput = document.getElementById("searchInput");
    const searchTerm = searchInput.value.toLowerCase().trim();

    const products = document.querySelectorAll(".product-card");
    const resultsMessage = document.getElementById("searchResults");
    const clearButton = document.getElementById("clearSearch");

    let visibleProducts = 0;

    products.forEach(product => {
        const productName = product.dataset.name?.toLowerCase() || "";
        const category = product.dataset.category?.toLowerCase() || "";
        const description = product.querySelector(".product-info p")?.textContent.toLowerCase() || "";

        const searchableText = `${productName} ${category} ${description}`;

        if (searchTerm === "" || searchableText.includes(searchTerm)) {
            product.style.display = "";
            visibleProducts++;
        } else {
            product.style.display = "none";
        }
    });

    clearButton.style.display = searchTerm === "" ? "none" : "block";

    if (searchTerm === "") {
        resultsMessage.textContent = "";
    } else if (visibleProducts === 0) {
        resultsMessage.textContent = `No furniture found for "${searchInput.value}"`;
    } else {
        resultsMessage.textContent = `${visibleProducts} furniture item${visibleProducts > 1 ? "s" : ""} found`;
    }
}

function clearSearch() {
    const searchInput = document.getElementById("searchInput");
    searchInput.value = "";
    searchProducts();
    searchInput.focus();
}

/* ================= SORT PRODUCTS ================= */

function sortProducts() {
    const grid = document.getElementById("productGrid");
    const products = Array.from(grid.querySelectorAll(".product-card"));
    const sort = document.getElementById("sortProducts").value;

    if (sort === "low") {
        products.sort((a, b) => Number(a.dataset.price) - Number(b.dataset.price));
    } else if (sort === "high") {
        products.sort((a, b) => Number(b.dataset.price) - Number(a.dataset.price));
    } else if (sort === "name") {
        products.sort((a, b) => a.dataset.name.localeCompare(b.dataset.name));
    }

    products.forEach(product => grid.appendChild(product));
}

/* ================= MOBILE MENU ================= */

function toggleMenu() {
    document.getElementById("navLinks")?.classList.toggle("show");
}

/* ================= TOAST NOTIFICATION ================= */

let toastTimeout;

function showMessage(message) {
    let notification = document.getElementById("furniToast");

    if (!notification) {
        notification = document.createElement("div");
        notification.id = "furniToast";
        Object.assign(notification.style, {
            position: "fixed",
            bottom: "25px",
            left: "50%",
            transform: "translateX(-50%) translateY(15px)",
            background: "#30382d",
            color: "white",
            padding: "13px 24px",
            borderRadius: "8px",
            fontSize: "13px",
            boxShadow: "0 10px 25px rgba(0,0,0,0.2)",
            opacity: "0",
            transition: "opacity 0.25s ease, transform 0.25s ease",
            zIndex: "10000",
            pointerEvents: "none"
        });
        document.body.appendChild(notification);
    }

    notification.textContent = message;
    requestAnimationFrame(() => {
        notification.style.opacity = "1";
        notification.style.transform = "translateX(-50%) translateY(0)";
    });

    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
        notification.style.opacity = "0";
        notification.style.transform = "translateX(-50%) translateY(15px)";
    }, 2200);
}

/* ================= WISHLIST ================= */

function addWishlist(button) {
    if (isAdminUser()) return;

    const productCard = button.closest(".product-card");
    const name = productCard.dataset.name;
    const price = Number(productCard.dataset.price);
    const image = productCard.querySelector("img").src;

    const existing = wishlist.find(item => item.name === name);

    if (existing) {
        wishlist = wishlist.filter(item => item.name !== name);
        button.classList.remove("active");
        button.textContent = "♡";
        showMessage(`${name} removed from wishlist.`);
    } else {
        wishlist.push({ name, price, image });
        button.classList.add("active");
        button.textContent = "♥";
        showMessage(`${name} saved to wishlist!`);
    }

    saveState();
    updateWishlist();
    updateWishlistCount();
}

function updateWishlistCount() {
    const badge = document.getElementById("wishlistCount");
    if (badge) badge.textContent = isAdminUser() ? 0 : wishlist.length;
}

function updateWishlist() {
    const wishlistItems = document.getElementById("wishlistItems");
    const emptyWishlist = document.getElementById("emptyWishlist");

    if (!wishlistItems || !emptyWishlist) return;

    wishlistItems.innerHTML = "";

    if (isAdminUser() || wishlist.length === 0) {
        emptyWishlist.style.display = "block";
        return;
    }

    emptyWishlist.style.display = "none";

    wishlist.forEach((item, index) => {
        wishlistItems.innerHTML += `
            <div class="wishlist-item">
                <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.name)}">
                <div class="wishlist-info">
                    <h3>${escapeHtml(item.name)}</h3>
                    <p>Furniture · FurniMetrics</p>
                    <strong>₱${Number(item.price).toLocaleString()}</strong>
                </div>
                <div class="wishlist-actions">
                    <button type="button" class="wishlist-cart-btn" onclick="wishlistToCart(${index})">
                        Add to Cart
                    </button>
                    <button type="button" class="wishlist-remove-btn" onclick="removeFromWishlist(${index})">
                        Remove
                    </button>
                </div>
            </div>
        `;
    });
}

function removeFromWishlist(index) {
    const removedItem = wishlist[index];
    wishlist.splice(index, 1);

    saveState();
    syncProductHeart(removedItem.name, false);
    updateWishlist();
    updateWishlistCount();
}

function wishlistToCart(index) {
    const item = wishlist[index];
    addToCart(item.name, item.price);
    wishlist.splice(index, 1);

    saveState();
    syncProductHeart(item.name, false);
    updateWishlist();
    updateWishlistCount();
}

function syncProductHeart(productName, isLiked) {
    document.querySelectorAll(".product-card").forEach(card => {
        if (card.dataset.name === productName) {
            const heart = card.querySelector(".heart");
            if (heart) {
                heart.classList.toggle("active", isLiked);
                heart.textContent = isLiked ? "♥" : "♡";
            }
        }
    });
}

function syncAllWishlistHearts() {
    if (isAdminUser()) return;
    wishlist.forEach(item => syncProductHeart(item.name, true));
}

function toggleWishlist() {
    if (isAdminUser()) return;
    const overlay = document.getElementById("wishlistOverlay");
    overlay.classList.toggle("show");
    updateWishlist();
}

/* ================= ROOM FILTERING ================= */

function filterByRoom(room, clickedCard = null) {
    const products = document.querySelectorAll(".product-card");
    const resultMessage = document.getElementById("roomResults");
    let visibleProducts = 0;

    products.forEach(product => {
        const categories = product.dataset.category.toLowerCase().split(" ");

        if (room === "all" || categories.includes(room)) {
            product.style.display = "";
            visibleProducts++;
        } else {
            product.style.display = "none";
        }
    });

    document.querySelectorAll(".room-filter").forEach(button => {
        button.classList.remove("active");
        if (button.getAttribute("onclick")?.includes(`'${room}'`)) {
            button.classList.add("active");
        }
    });

    document.querySelectorAll(".room-card").forEach(card => {
        card.classList.remove("selected");
    });

    if (clickedCard) {
        clickedCard.classList.add("selected");
    }

    if (resultMessage) {
        if (room === "all") {
            resultMessage.textContent = `Showing all ${visibleProducts} furniture items`;
        } else {
            const roomName = getRoomName(room);
            resultMessage.textContent = `${visibleProducts} furniture item${visibleProducts !== 1 ? "s" : ""} in ${roomName}`;
        }
    }

    document.getElementById("shop")?.scrollIntoView({ behavior: "smooth" });
}

function getRoomName(room) {
    switch (room) {
        case "living": return "Living Room";
        case "dining": return "Dining & Kitchen";
        case "bedroom": return "Bedroom";
        case "office": return "Office";
        default: return "All Rooms";
    }
}

/* ================= PRODUCT DETAILS ================= */

function openProductDetails(card) {
    const name = card.dataset.name;
    const price = card.dataset.price;
    const category = card.dataset.category;
    const description = card.dataset.description;
    const image = card.querySelector("img");

    document.getElementById("detailName").textContent = name;
    document.getElementById("detailPrice").textContent = "₱" + Number(price).toLocaleString();
    document.getElementById("detailCategory").textContent = category.split(" ").join(" • ");
    document.getElementById("detailDescription").textContent =
        description || "A beautiful furniture piece designed for your home.";

    if (image) {
        document.getElementById("detailImage").src = image.src;
        document.getElementById("detailImage").alt = name;
    }

    const detailCartBtn = document.getElementById("detailCartButton");
    const detailWishlistBtn = document.getElementById("detailWishlistButton");

    if (isAdminUser()) {
        detailCartBtn.textContent = "Manage in Admin Dashboard";
        detailCartBtn.onclick = () => { window.location.href = "admin.html"; };
        detailWishlistBtn.style.display = "none";
    } else {
        detailCartBtn.textContent = "Add to Cart";
        detailWishlistBtn.style.display = "";
        const isLiked = wishlist.some(item => item.name === name);
        detailWishlistBtn.textContent = isLiked ? "♥ Added to Wishlist" : "♡ Wishlist";

        detailCartBtn.onclick = function () {
            addToCart(name, Number(price));
        };

        detailWishlistBtn.onclick = function () {
            addWishlistFromDetails(name, Number(price), image ? image.src : "");
        };
    }

    document.getElementById("productDetailsOverlay").classList.add("active");
}

function closeProductDetails() {
    document.getElementById("productDetailsOverlay")?.classList.remove("active");
}

function addWishlistFromDetails(name, price, image) {
    if (isAdminUser()) return;
    const exists = wishlist.find(item => item.name === name);

    if (exists) {
        showMessage("This product is already in your wishlist.");
        return;
    }

    wishlist.push({ name, price, image });
    saveState();
    syncProductHeart(name, true);
    updateWishlist();
    updateWishlistCount();

    document.getElementById("detailWishlistButton").textContent = "♥ Added to Wishlist";
    showMessage(`${name} saved to wishlist!`);
}

/* ================= UNIFIED PRODUCT GRID DELEGATION ================= */

document.getElementById("productGrid")?.addEventListener("click", (e) => {
    const card = e.target.closest(".product-card");
    if (!card) return;

    const wishlistBtn = e.target.closest(".js-wishlist-btn");
    if (wishlistBtn) {
        addWishlist(wishlistBtn);
        return;
    }

    const cartBtn = e.target.closest(".js-add-cart-btn");
    if (cartBtn) {
        addToCart(card.dataset.name, Number(card.dataset.price));
        return;
    }

    openProductDetails(card);
});

/* ================= CHECKOUT ================= */

function checkout() {
    if (isAdminUser()) return;
    if (cart.length === 0) {
        showMessage("Your cart is empty.");
        return;
    }

    const cartOverlay = document.getElementById("cartOverlay");
    const checkoutOverlay = document.getElementById("checkoutOverlay");

    if (!cartOverlay || !checkoutOverlay) return;

    cartOverlay.classList.remove("open");
    checkoutOverlay.classList.add("open");

    updateCheckout();
}

function updateCheckout() {
    const checkoutItems = document.getElementById("checkoutItems");
    if (!checkoutItems) return;

    checkoutItems.innerHTML = "";
    let subtotal = 0;

    cart.forEach(item => {
        const itemTotal = Number(item.price) * Number(item.quantity);
        subtotal += itemTotal;

        checkoutItems.innerHTML += `
            <div class="checkout-item">
                <div>
                    <strong>${escapeHtml(item.name)}</strong>
                    <p>₱${Number(item.price).toLocaleString()} × ${item.quantity}</p>
                </div>
                <strong>₱${itemTotal.toLocaleString()}</strong>
            </div>
        `;
    });

    const shipping = 500;
    const total = subtotal + shipping;

    document.getElementById("checkoutSubtotal").textContent = subtotal.toLocaleString();
    document.getElementById("checkoutShipping").textContent = shipping.toLocaleString();
    document.getElementById("checkoutTotal").textContent = total.toLocaleString();
}

function closeCheckout() {
    document.getElementById("checkoutOverlay")?.classList.remove("open");
}

/* ================= PLACE ORDER ================= */

async function placeOrder() {
    if (isAdminUser()) return;

    const name = document.getElementById("customerName").value.trim();
    const email = document.getElementById("customerEmail").value.trim().toLowerCase();
    const phone = document.getElementById("customerPhone").value.trim();
    const address = document.getElementById("customerAddress").value.trim();
    const city = document.getElementById("customerCity").value.trim();
    const zip = document.getElementById("customerZip").value.trim();

    if (!name || !email || !phone || !address || !city || !zip) {
        showMessage("Please complete all customer and delivery information.");
        return;
    }

    const paymentInput = document.querySelector('input[name="payment"]:checked');
    if (!paymentInput) {
        showMessage("Please select a payment method.");
        return;
    }

    if (cart.length === 0) {
        showMessage("Your cart is empty.");
        return;
    }

    let subtotal = 0;
    cart.forEach(item => {
        subtotal += Number(item.price) * Number(item.quantity);
    });

    const shipping = 500;
    const total = subtotal + shipping;

    const orderData = {
        customerName: name,
        email,
        phone,
        address,
        city,
        zip,
        paymentMethod: paymentInput.value,
        items: cart.map(item => ({
            name: item.name,
            price: Number(item.price),
            quantity: Number(item.quantity)
        })),
        subtotal,
        shipping,
        total,
        status: "Pending",
        createdAt: new Date().toISOString()
    };

    try {
        const response = await fetch("/api/orders", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(orderData)
        });

        const data = await response.json();

        if (!response.ok) {
            showMessage(data.message || "Unable to place your order.");
            return;
        }

        completeOrderSuccess(data.order.id, orderData);
    } catch {
        const localOrderId = "FM-" + Date.now().toString().slice(-6);
        // Save to global offline order list for admin offline fallback as well
        const globalOfflineOrders = JSON.parse(localStorage.getItem("furni_all_orders_offline")) || [];
        globalOfflineOrders.unshift({ id: localOrderId, ...orderData });
        localStorage.setItem("furni_all_orders_offline", JSON.stringify(globalOfflineOrders));

        completeOrderSuccess(localOrderId, orderData);
    }
}

function completeOrderSuccess(orderId, orderData) {
    orderHistory.unshift({
        id: orderId,
        date: new Date().toLocaleDateString("en-PH", { month: "short", day: "numeric", year: "numeric" }),
        ...orderData
    });

    cart = [];
    saveState();
    updateCart();
    updateOrderHistory();
    closeCheckout();

    document.getElementById("checkoutForm")?.reset();
    const user = getCurrentUser();
    if (user && user.role === "user") {
        const nameField = document.getElementById("customerName");
        const emailField = document.getElementById("customerEmail");
        if (nameField) nameField.value = user.name;
        if (emailField) emailField.value = user.email;
    }

    showMessage(`Order ${orderId} placed! Thank you, ${orderData.customerName}.`);
}

/* ================= ORDER HISTORY ================= */

function toggleOrderHistory() {
    if (isAdminUser()) return;
    const overlay = document.getElementById("orderHistoryOverlay");
    overlay?.classList.toggle("open");
    updateOrderHistory();
}

async function updateOrderHistory() {
    const container = document.getElementById("orderHistoryItems");
    const emptyState = document.getElementById("emptyOrderHistory");

    if (!container || !emptyState) return;
    container.innerHTML = "";

    if (isAdminUser()) {
        emptyState.style.display = "block";
        return;
    }

    const currentUser = getCurrentUser();
    let displayOrders = orderHistory;

    if (currentUser && currentUser.email) {
        try {
            const res = await fetch(`/api/orders?email=${encodeURIComponent(currentUser.email)}`);
            if (res.ok) {
                const serverOrders = await res.json();
                if (Array.isArray(serverOrders)) displayOrders = serverOrders;
            }
        } catch {
            displayOrders = orderHistory.filter(o => (o.email || "").toLowerCase() === currentUser.email.toLowerCase());
        }
    }

    if (!displayOrders || displayOrders.length === 0) {
        emptyState.style.display = "block";
        return;
    }

    emptyState.style.display = "none";

    displayOrders.forEach(order => {
        const itemsSummary = order.items
            .map(i => `${escapeHtml(i.name)} (×${Number(i.quantity)})`)
            .join(", ");

        const dateLabel = order.date || (order.createdAt
            ? new Date(order.createdAt).toLocaleDateString("en-PH", { month: "short", day: "numeric", year: "numeric" })
            : "");

        container.innerHTML += `
            <div style="border:1px solid #e5e3da; border-radius:12px; padding:18px; margin-bottom:14px; background:#faf9f5;">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
                    <strong>Order #${escapeHtml(order.id)}</strong>
                    <span style="font-size:12px; color:#777;">${escapeHtml(dateLabel)} · ${escapeHtml(order.paymentMethod)}</span>
                </div>
                <p style="font-size:13px; color:#555; margin-bottom:10px;">${itemsSummary}</p>
                <div style="display:flex; justify-content:space-between; font-size:13px;">
                    <span style="color:#777;">Deliver to: ${escapeHtml(order.city)}</span>
                    <strong>Total: ₱${Number(order.total).toLocaleString()}</strong>
                </div>
            </div>
        `;
    });
}

/* ================= CUSTOMER CARE MODAL ================= */

function openCareModal(topic) {
    const overlay = document.getElementById("careOverlay");
    const title = document.getElementById("careTitle");
    const body = document.getElementById("careBody");
    if (!overlay || !title || !body) return;

    const content = {
        faqs: {
            title: "Frequently Asked Questions",
            html: `<p><strong>Do you offer assembly?</strong><br>Yes — free white-glove assembly is included on all beds, wardrobes, and dining sets.</p><br>
                   <p><strong>What payment methods are accepted?</strong><br>We accept Cash on Delivery (COD) and GCash upon checkout.</p>`
        },
        shipping: {
            title: "Shipping & Delivery",
            html: `<p><strong>Flat-Rate Delivery:</strong> ₱500 nationwide standard furniture delivery.</p><br>
                   <p><strong>Lead Time:</strong> 2–4 business days within Metro Manila & Calabarzon; 5–8 business days for provincial orders.</p>`
        },
        returns: {
            title: "Returns & Warranty",
            html: `<p><strong>7-Day Easy Returns:</strong> Unused items in original packaging may be returned within 7 days of delivery.</p><br>
                   <p><strong>1-Year Structural Warranty:</strong> Covers solid wood frames, joints, and recliner/desk mechanisms.</p>`
        }
    };

    const selected = content[topic] || content.faqs;
    title.textContent = selected.title;
    body.innerHTML = selected.html;
    overlay.classList.add("open");
}

function closeCareModal() {
    document.getElementById("careOverlay")?.classList.remove("open");
}

/* ================= GLOBAL BACKDROP & ESCAPE KEY CLOSING ================= */

document.querySelectorAll(".overlay").forEach(overlay => {
    overlay.addEventListener("click", (e) => {
        if (e.target === overlay) {
            overlay.classList.remove("open", "show", "active");
        }
    });
});

document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
        document.querySelectorAll(".overlay.open, .overlay.show, .overlay.active").forEach(overlay => {
            overlay.classList.remove("open", "show", "active");
        });
    }
});

/* ================= AUTH SESSION & ROLE ISOLATION IN NAVBAR ================= */

function initAuthNavbar() {
    const currentUser = getCurrentUser();
    const loginLink = document.querySelector('.nav-links a[href="login.html"]');

    if (isAdminUser()) {
        document.querySelector('button[onclick="toggleWishlist()"]')?.style.setProperty("display", "none");
        document.querySelector('button[onclick="toggleCart()"]')?.style.setProperty("display", "none");
        document.querySelector('button[onclick="toggleOrderHistory()"]')?.style.setProperty("display", "none");
        document.querySelectorAll(".js-wishlist-btn").forEach(btn => btn.style.display = "none");
        document.querySelectorAll(".js-add-cart-btn").forEach(btn => {
            btn.textContent = "Manage in Admin";
        });
    }

    if (!currentUser || !loginLink) return;

    const target = loginLink.parentElement.tagName === "LI" ? loginLink.parentElement : loginLink;

    if (currentUser.role === "admin") {
        target.outerHTML = `
            <li style="display:flex; align-items:center; gap:10px;">
                <a href="admin.html" style="font-size:12px; font-weight:700; color:#30382d; background:#e5e3da; padding:6px 11px; border-radius:6px;">
                    Admin Dashboard
                </a>
                <button type="button" onclick="logoutUser()" style="border:none; background:none; color:#9b6658; font-size:12px; font-weight:600;">
                    Logout
                </button>
            </li>
        `;
    } else {
        target.outerHTML = `
            <li style="display:flex; align-items:center; gap:10px;">
                <a href="dashboard.html" style="font-size:13px; font-weight:700; color:#30382d;">
                    My Account (${escapeHtml(currentUser.name)})
                </a>
                <button type="button" onclick="logoutUser()" style="border:none; background:none; color:#9b6658; font-size:12px; font-weight:600;">
                    Logout
                </button>
            </li>
        `;

        const nameField = document.getElementById("customerName");
        const emailField = document.getElementById("customerEmail");
        if (nameField && !nameField.value) nameField.value = currentUser.name;
        if (emailField && !emailField.value) emailField.value = currentUser.email;
    }
}

function logoutUser() {
    localStorage.removeItem("furni_current_user");
    showMessage("You have been logged out.");
    setTimeout(() => window.location.reload(), 600);
}

/* ================= DYNAMIC PRODUCTS FROM SERVER ================= */

function getRoomSlug(category) {
    const c = String(category || "").toLowerCase();
    if (c.includes("living")) return "living";
    if (c.includes("dining") || c.includes("kitchen")) return "dining";
    if (c.includes("bedroom")) return "bedroom";
    if (c.includes("office")) return "office";
    return "living";
}

async function loadDynamicStoreProducts() {
    const grid = document.getElementById("productGrid");
    if (!grid) return;

    try {
        const res = await fetch("/api/products");
        if (!res.ok) return;
        const products = await res.json();

        const existingMap = new Map(
            Array.from(grid.querySelectorAll(".product-card")).map(card => [
                card.dataset.name.trim().toLowerCase(),
                card
            ])
        );

        let addedCount = 0;

        products.forEach(p => {
            const key = p.name.trim().toLowerCase();
            const stock = Number(p.stock ?? 10);

            if (existingMap.has(key)) {
                const existingCard = existingMap.get(key);
                const btn = existingCard.querySelector(".js-add-cart-btn");
                if (btn && !isAdminUser() && stock <= 0) {
                    btn.textContent = "Out of Stock";
                    btn.disabled = true;
                    btn.style.opacity = "0.5";
                    btn.style.cursor = "not-allowed";
                }
                return;
            }

            const roomSlug = getRoomSlug(p.category);
            const badgeText = (p.badge || "NEW").toUpperCase();
            let badgeHtml = "";
            let badgeCategory = "";

            if (badgeText === "SALE") {
                badgeHtml = `<span class="badge sale">SALE</span>`;
                badgeCategory = "sale";
            } else if (badgeText === "BEST SELLER") {
                badgeHtml = `<span class="badge">BEST SELLER</span>`;
                badgeCategory = "best";
            } else if (badgeText !== "NONE" && badgeText !== "") {
                badgeHtml = `<span class="badge new">${escapeHtml(badgeText)}</span>`;
                badgeCategory = "new";
            }

            const subtitle = p.subtitle || `${p.category} · ${stock} in stock`;
            const description = p.description || `${p.name} — ${p.category} collection (${stock} in stock).`;
            const imgSrc = p.image || "furnipics/Why Humidity Matters.jpg";
            const isOutOfStock = stock <= 0;

            const card = document.createElement("div");
            card.className = "product-card";
            card.dataset.category = `${roomSlug} ${badgeCategory}`.trim();
            card.dataset.price = Number(p.price);
            card.dataset.name = p.name;
            card.dataset.description = description;

            const buttonLabel = isAdminUser()
                ? "Manage in Admin"
                : (isOutOfStock ? "Out of Stock" : "Add to Cart");

            card.innerHTML = `
                <div class="product-image">
                    <img src="${escapeHtml(imgSrc)}" alt="${escapeHtml(p.name)}" onerror="this.src='furnipics/Why Humidity Matters.jpg'" width="800" height="600" loading="lazy">
                    ${badgeHtml}
                    <button type="button" class="heart js-wishlist-btn" aria-label="Add to wishlist" ${isAdminUser() ? 'style="display:none;"' : ""}>♡</button>
                </div>
                <div class="product-info">
                    <div>
                        <h3>${escapeHtml(p.name)}</h3>
                        <p>${escapeHtml(subtitle)}</p>
                    </div>
                    <strong>₱${Number(p.price).toLocaleString()}</strong>
                </div>
                <button type="button" class="add-btn js-add-cart-btn" ${(!isAdminUser() && isOutOfStock) ? 'disabled style="opacity:0.5; cursor:not-allowed;"' : ""}>
                    ${buttonLabel}
                </button>
            `;

            grid.appendChild(card);
            addedCount++;
        });

        if (addedCount > 0) {
            syncAllWishlistHearts();
            const resultMessage = document.getElementById("roomResults");
            const totalCards = grid.querySelectorAll(".product-card").length;
            if (resultMessage) {
                resultMessage.textContent = `Showing all ${totalCards} furniture items`;
            }
        }
    } catch {
        // Keep static catalog if server is offline
    }
}

document.addEventListener("DOMContentLoaded", () => {
    initAuthNavbar();
    updateCart();
    updateWishlistCount();
    syncAllWishlistHearts();
    updateOrderHistory();
    loadDynamicStoreProducts();
});

/* ================= MOBILE NAVIGATION BEHAVIOR ================= */

document.addEventListener("DOMContentLoaded", () => {
    const navLinks = document.getElementById("navLinks");
    const menuBtn = document.querySelector(".menu-btn");

    if (navLinks) {
        navLinks.addEventListener("click", (e) => {
            if (e.target.closest("a") || e.target.closest("button")) {
                navLinks.classList.remove("show");
            }
        });
    }

    document.addEventListener("click", (e) => {
        if (!navLinks || !navLinks.classList.contains("show")) return;
        if (!navLinks.contains(e.target) && (!menuBtn || !menuBtn.contains(e.target))) {
            navLinks.classList.remove("show");
        }
    });
});