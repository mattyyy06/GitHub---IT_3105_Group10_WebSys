const express = require("express");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

// Serve static files from both root and Public/ so HTML, CSS, JS, and images always resolve
app.use(express.static(__dirname));
app.use(express.static(path.join(__dirname, "Public")));

// ================= JSON FILE STORAGE SETUP =================
const DATA_DIR = path.join(__dirname, "data");
if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
}

const FILES = {
    users: path.join(DATA_DIR, "users.json"),
    orders: path.join(DATA_DIR, "orders.json"),
    products: path.join(DATA_DIR, "products.json")
};

function readData(file, fallback) {
    if (!fs.existsSync(file)) {
        fs.writeFileSync(file, JSON.stringify(fallback, null, 2));
        return Array.isArray(fallback) ? [...fallback] : { ...fallback };
    }
    try {
        const raw = fs.readFileSync(file, "utf-8").trim();
        if (!raw) {
            fs.writeFileSync(file, JSON.stringify(fallback, null, 2));
            return Array.isArray(fallback) ? [...fallback] : { ...fallback };
        }
        return JSON.parse(raw);
    } catch {
        fs.writeFileSync(file, JSON.stringify(fallback, null, 2));
        return Array.isArray(fallback) ? [...fallback] : { ...fallback };
    }
}

function writeData(file, data) {
    fs.writeFileSync(file, JSON.stringify(data, null, 2));
}

function hashPassword(password) {
    return crypto.createHash("sha256").update(String(password)).digest("hex");
}

// ================= INITIAL SEED DATA =================
const initialUsers = [
    {
        id: "USR-ADMIN",
        name: "Store Admin",
        email: "admin@furnimetrics.com",
        password: hashPassword("admin123"),
        role: "admin",
        createdAt: new Date().toISOString()
    },
    {
        id: "USR-DEMO",
        name: "Juan Dela Cruz",
        email: "customer@furnimetrics.com",
        password: hashPassword("customer123"),
        role: "user",
        createdAt: new Date().toISOString()
    }
];

const initialProducts = [
    {
        id: "PRD-01",
        name: "Milo Lounge Sofa",
        category: "Living Room",
        subtitle: "Soft woven fabric",
        description: "A comfortable modern sofa perfect for relaxing in your living room.",
        badge: "BEST SELLER",
        price: 18900,
        stock: 12,
        image: "furnipics/phillip-goldsberry-fZuleEfeA1Q-unsplash.jpg"
    },
    {
        id: "PRD-02",
        name: "Harper Two-Seater",
        category: "Living Room",
        subtitle: "Textured upholstery · Light Grey",
        description: "A compact two-seater sofa with textured upholstery, ideal for apartments and smaller living spaces.",
        badge: "SALE",
        price: 18900,
        stock: 8,
        image: "furnipics/costa-live-wl8PoL2RKpM-unsplash.jpg"
    },
    {
        id: "PRD-03",
        name: "Walnut Slab Coffee Table",
        category: "Living Room",
        subtitle: "Dark wood · Rectangular",
        description: "Chunky rectangular coffee table in a dark brown wood finish with solid slab legs.",
        badge: "NEW",
        price: 14999,
        stock: 15,
        image: "furnipics/Walnut Slab Coffee Table.jpg"
    },
    {
        id: "PRD-04",
        name: "Walden Dining Set",
        category: "Dining & Kitchen",
        subtitle: "Solid wood · Warm Teak",
        description: "A warm wooden dining set designed for family meals, gatherings, and everyday dining.",
        badge: "SALE",
        price: 30500,
        stock: 5,
        image: "furnipics/costa-live-h_BP6DlGOvo-unsplash.jpg"
    },
    {
        id: "PRD-05",
        name: "Upholstered Platform Bed (Queen)",
        category: "Bedroom",
        subtitle: "Queen size · Fabric headboard · Slatted base",
        description: "A low-profile bed frame with a padded fabric headboard and sturdy slatted support.",
        badge: "NEW",
        price: 32000,
        stock: 7,
        image: "furnipics/Upholstered Platform Bed.jpg"
    },
    {
        id: "PRD-06",
        name: "Height-Adjustable Standing Desk",
        category: "Office",
        subtitle: "Electric height adjust · 140 cm top · Memory presets",
        description: "An electric sit-stand desk with a sturdy steel frame and a spacious tabletop.",
        badge: "NONE",
        price: 24000,
        stock: 10,
        image: "furnipics/Height-Adjustable Standing Desk.jpg"
    }
];

// Initialize storage files and ensure default demo accounts exist
const seededUsers = readData(FILES.users, initialUsers);
let usersModified = false;
initialUsers.forEach(defaultUser => {
    if (!seededUsers.some(u => u.email === defaultUser.email)) {
        seededUsers.push(defaultUser);
        usersModified = true;
    }
});
if (usersModified) {
    writeData(FILES.users, seededUsers);
}

readData(FILES.orders, []);
readData(FILES.products, initialProducts);

// ================= AUTHENTICATION API =================

// POST /api/register (Customer sign up)
app.post("/api/register", (req, res) => {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
        return res.status(400).json({ message: "All fields are required." });
    }

    if (String(password).length < 6) {
        return res.status(400).json({ message: "Password must be at least 6 characters." });
    }

    const users = readData(FILES.users, initialUsers);
    const normalizedEmail = String(email).trim().toLowerCase();

    if (users.some(u => u.email === normalizedEmail)) {
        return res.status(409).json({ message: "An account with this email already exists." });
    }

    const newUser = {
        id: "USR-" + Date.now().toString().slice(-6),
        name: String(name).trim(),
        email: normalizedEmail,
        password: hashPassword(password),
        role: "user",
        createdAt: new Date().toISOString()
    };

    users.push(newUser);
    writeData(FILES.users, users);

    res.status(201).json({
        message: "Account created successfully.",
        user: { id: newUser.id, name: newUser.name, email: newUser.email, role: newUser.role }
    });
});

// POST /api/login (Customer & Admin login)
app.post("/api/login", (req, res) => {
    const { email, password, role } = req.body;
    if (!email || !password) {
        return res.status(400).json({ message: "Email and password are required." });
    }

    const users = readData(FILES.users, initialUsers);
    const normalizedEmail = String(email).trim().toLowerCase();
    const user = users.find(u => u.email === normalizedEmail);

    if (!user || user.password !== hashPassword(password)) {
        return res.status(401).json({ message: "Invalid email or password." });
    }

    if (role && user.role !== role) {
        return res.status(403).json({
            message: `This account is registered as a ${user.role}, not ${role}.`
        });
    }

    res.json({
        message: "Login successful.",
        user: { id: user.id, name: user.name, email: user.email, role: user.role }
    });
});

// ================= ORDERS API =================

app.post("/api/orders", (req, res) => {
    const {
        customerName, email, phone, address,
        city, zip, paymentMethod, items, subtotal, shipping, total
    } = req.body;

    if (!customerName || !email || !Array.isArray(items) || items.length === 0) {
        return res.status(400).json({ message: "Incomplete order details." });
    }

    const products = readData(FILES.products, initialProducts);

    // Verify stock availability before confirming order
    for (const item of items) {
        const match = products.find(
            p => p.name.trim().toLowerCase() === String(item.name).trim().toLowerCase()
        );
        if (match && Number(match.stock) < Number(item.quantity)) {
            return res.status(400).json({
                message: `Insufficient stock for "${match.name}" (only ${match.stock} left).`
            });
        }
    }

    // Deduct ordered quantities from inventory
    items.forEach(item => {
        const match = products.find(
            p => p.name.trim().toLowerCase() === String(item.name).trim().toLowerCase()
        );
        if (match) {
            match.stock = Math.max(0, Number(match.stock) - Number(item.quantity));
        }
    });
    writeData(FILES.products, products);

    const orders = readData(FILES.orders, []);
    const newOrder = {
        id: "FM-" + Date.now().toString().slice(-6),
        customerName: String(customerName).trim(),
        email: String(email).trim().toLowerCase(),
        phone: String(phone || "").trim(),
        address: String(address || "").trim(),
        city: String(city || "").trim(),
        zip: String(zip || "").trim(),
        paymentMethod: paymentMethod || "Cash on Delivery",
        items: items.map(i => ({
            name: String(i.name),
            price: Number(i.price) || 0,
            quantity: Number(i.quantity) || 1
        })),
        subtotal: Number(subtotal) || 0,
        shipping: Number(shipping) || 0,
        total: Number(total) || 0,
        status: "Pending",
        createdAt: new Date().toISOString()
    };

    orders.unshift(newOrder);
    writeData(FILES.orders, orders);

    res.status(201).json({ message: "Order placed!", order: newOrder });
});

app.get("/api/orders", (req, res) => {
    const orders = readData(FILES.orders, []);
    const { email } = req.query;

    if (email) {
        const normalized = String(email).trim().toLowerCase();
        return res.json(orders.filter(o => o.email === normalized));
    }

    res.json(orders);
});

const ALLOWED_STATUSES = ["Pending", "Processing", "Out for Delivery", "Delivered", "Cancelled"];

app.patch("/api/orders/:id/status", (req, res) => {
    const { status } = req.body;
    if (!ALLOWED_STATUSES.includes(status)) {
        return res.status(400).json({ message: "Invalid order status." });
    }

    const orders = readData(FILES.orders, []);
    const order = orders.find(o => o.id === req.params.id);

    if (!order) {
        return res.status(404).json({ message: "Order not found." });
    }

    const previousStatus = order.status;
    order.status = status;
    writeData(FILES.orders, orders);

    // Restore stock if an active order is cancelled
    if (previousStatus !== "Cancelled" && status === "Cancelled" && Array.isArray(order.items)) {
        const products = readData(FILES.products, initialProducts);
        order.items.forEach(item => {
            const match = products.find(
                p => p.name.trim().toLowerCase() === String(item.name).trim().toLowerCase()
            );
            if (match) {
                match.stock = Number(match.stock || 0) + Number(item.quantity || 0);
            }
        });
        writeData(FILES.products, products);
    }

    res.json({ message: "Order status updated.", order });
});

// ================= PRODUCTS & ADMIN METRICS API =================

app.get("/api/products", (req, res) => {
    res.json(readData(FILES.products, initialProducts));
});

app.post("/api/products", (req, res) => {
    const { name, category, subtitle, description, badge, price, stock, image } = req.body;
    if (!name || !category || Number(price) <= 0) {
        return res.status(400).json({ message: "Valid name, category, and price are required." });
    }

    const products = readData(FILES.products, initialProducts);
    const cleanName = String(name).trim();
    const cleanCategory = String(category).trim();

    const newProduct = {
        id: "PRD-" + Date.now().toString().slice(-4),
        name: cleanName,
        category: cleanCategory,
        subtitle: String(subtitle || "").trim() || `${cleanCategory} · Solid Wood`,
        description: String(description || "").trim() || `Thoughtfully crafted ${cleanName.toLowerCase()} designed for your ${cleanCategory.toLowerCase()}.`,
        badge: String(badge || "NEW").trim().toUpperCase(),
        price: Number(price),
        stock: Math.max(0, Number(stock ?? 10)),
        image: String(image || "").trim() || "furnipics/Why Humidity Matters.jpg"
    };

    products.push(newProduct);
    writeData(FILES.products, products);
    res.status(201).json(newProduct);
});

app.patch("/api/products/:id", (req, res) => {
    const { stock, price } = req.body;
    const products = readData(FILES.products, initialProducts);
    const product = products.find(p => p.id === req.params.id);

    if (!product) {
        return res.status(404).json({ message: "Product not found." });
    }

    if (stock !== undefined) {
        product.stock = Math.max(0, Number(stock));
    }
    if (price !== undefined && Number(price) > 0) {
        product.price = Number(price);
    }

    writeData(FILES.products, products);
    res.json(product);
});

app.delete("/api/products/:id", (req, res) => {
    const products = readData(FILES.products, initialProducts);
    const filtered = products.filter(p => p.id !== req.params.id);
    writeData(FILES.products, filtered);
    res.json({ message: "Product removed." });
});

app.get("/api/admin/stats", (req, res) => {
    const orders = readData(FILES.orders, []);
    const users = readData(FILES.users, initialUsers);
    const products = readData(FILES.products, initialProducts);

    const totalRevenue = orders
        .filter(o => o.status !== "Cancelled")
        .reduce((sum, o) => sum + Number(o.total || 0), 0);

    const pendingOrders = orders.filter(o => o.status === "Pending").length;
    const customerCount = users.filter(u => u.role === "user").length;

    res.json({
        totalRevenue,
        totalOrders: orders.length,
        pendingOrders,
        customerCount,
        productCount: products.length
    });
});

const os = require("os");

function getLocalNetworkIp() {
    const interfaces = os.networkInterfaces();
    for (const name of Object.keys(interfaces)) {
        for (const iface of interfaces[name]) {
            if (iface.family === "IPv4" && !iface.internal) {
                return iface.address;
            }
        }
    }
    return "localhost";
}

app.listen(PORT, "0.0.0.0", () => {
    const mobileIp = getLocalNetworkIp();
    console.log(`FurniMetrics Desktop: http://localhost:${PORT}`);
    console.log(`FurniMetrics Mobile:  http://${mobileIp}:${PORT}`);
});