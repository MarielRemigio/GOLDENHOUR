const dns = require("dns");
dns.setServers(["8.8.8.8", "1.1.1.1"]);

const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");

const app = express();

// Middleware
app.use(
  cors({
    origin: "http://localhost:3000",
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH"],
    credentials: true,
  })
);
app.use(express.json({ limit: "20mb" }));
app.use(express.urlencoded({ extended: true, limit: "20mb" }));

// Prevent favicon requests
app.get('/favicon.ico', (req, res) => res.status(204).end());

/* ================= SCHEMAS ================= */
const userSchema = new mongoose.Schema({
  fullname: String,
  address: String,
  email: { type: String, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true },
  role: { type: String, default: "customer" },
  isActive: { type: Boolean, default: true },
});
const User = mongoose.model("User", userSchema);

const bookingSchema = new mongoose.Schema(
  {
    customerName: String,
    email: { type: String, lowercase: true, trim: true },
    phoneNumber: String,
    theme: String,
    bundle: String,
    date: String,
    time: String,
    paymentMethod: String,
    accountName: String,
    gcashNumber: String,
    paymentType: String,
    referenceNumber: String,
    paymentStatus: String,
    transactionDate: String,
    amount: Number,
  },
  { timestamps: true }
);
const Booking = mongoose.model("Booking", bookingSchema);

const orderSchema = new mongoose.Schema({
  items: [{ name: String, price: Number, qty: Number }],
  total: Number,
  paymentMethod: String,
  cashReceived: Number,
  change: Number,
  refNo: String,
  date: { type: Date, default: Date.now },
});
const Order = mongoose.model("Order", orderSchema);

const timeSettingsSchema = new mongoose.Schema({
  availableDays: String,
  openingTime: String,
  closingTime: String,
  availableTimes: Array,
  unavailableList: Array,
  autoDisable: Boolean,
  enableBooking: Boolean,
});
const TimeSettings = mongoose.model("TimeSettings", timeSettingsSchema);

const bundleSchema = new mongoose.Schema({
  name: String,
  price: String,
  features: [String],
});
const Bundle = mongoose.model("Bundle", bundleSchema);

const inventorySchema = new mongoose.Schema(
  {
    clientId:  { type: Number, unique: true },
    name:      { type: String, required: true },
    stock:     { type: Number, default: 0 },
    unit:      { type: String, default: "kg" },
    quantity:  { type: Number, default: 0 },
    price:     { type: Number, default: 0 },
    status:    { type: String, default: "Normal Stock" },
  },
  { timestamps: true }
);
const InventoryItem = mongoose.model("InventoryItem", inventorySchema);

const productSchema = new mongoose.Schema(
  {
    clientId:    { type: Number, unique: true },
    name:        { type: String, required: true },
    price:       { type: Number, required: true },
    category:    { type: String, default: "DRINKS" },
    sub:         { type: String, default: "HOT" },
    flavor:      { type: String, default: "Original" },
    recipe: [
      {
        inventoryId: Number,
        name:        String,
        amount:      Number,
      },
    ],
    ingredients:  [String],
    imageBase64:  { type: String, default: "" },
  },
  { timestamps: true }
);
const Product = mongoose.model("Product", productSchema);

const supplierSchema = new mongoose.Schema(
  {
    clientId: { type: Number, unique: true },
    name: String,
    email: String,
    contact: String,
    address: String,
    product: String,
    productsList: {
      type: [String],
      default: [],
    },
    status: {
      type: String,
      default: "Active",
    },
  },
  { timestamps: true }
);

const Supplier = mongoose.model("Supplier", supplierSchema);

/* ================= FIXED DB CONNECTION ================= */
mongoose
  .connect(
    "mongodb+srv://Cla_db_user:cladb@cluster0.0ergeiz.mongodb.net/?retryWrites=true&w=majority"
  )
  .then(async () => {
    console.log("✅ Connected to MongoDB");
    
    try {
      // ✅ FIXED: Proper lowercase update syntax
      const result = await Booking.updateMany(
        { email: { $ne: null } },
        [{ $set: { email: { $toLower: "$email" } } }],
        { multi: true }
      );
      console.log(`✅ Normalized ${result.modifiedCount} booking emails`);
    } catch (err) {
      console.log("⚠️  Email normalization skipped:", err.message);
    }
    
    // Fix users
    await User.updateMany(
      { isActive: { $exists: false } },
      { $set: { isActive: true } }
    );
    console.log("✅ Database sync complete.");
  })
  .catch((err) => console.error("❌ MongoDB Error:", err));

/* ================= BACKGROUND TASKS ================= */
const autoCompletePastBookings = async () => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayStr = today.toISOString().split("T")[0];

    const past = await Booking.find({
      paymentStatus: "Upcoming",
      date: { $lt: todayStr, $exists: true, $ne: "" },
    });

    const trulyPast = past.filter((b) => {
      const sessionDate = new Date(b.date + "T00:00:00");
      return sessionDate < today;
    });

    if (trulyPast.length > 0) {
      const ids = trulyPast.map((b) => b._id);
      await Booking.updateMany(
        { _id: { $in: ids } },
        { paymentStatus: "Completed" }
      );
      console.log(`✅ Auto-completed ${trulyPast.length} bookings.`);
    }
  } catch (err) {
    console.error("❌ Auto-complete error:", err.message);
  }
};
setInterval(autoCompletePastBookings, 60 * 60 * 1000);

/* ================= TEST ROUTES ================= */
app.get("/api/test-all-bookings", async (req, res) => {
  try {
    const count = await Booking.countDocuments();
    const allBookings = await Booking.find().sort({ createdAt: -1 }).limit(10);
    console.log("🔍 TEST: Total bookings:", count);
    console.log("🔍 Sample:", allBookings.map(b => `${b.email} - ${b.date}`));
    res.json({ total: count, sample: allBookings });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get("/api/test-user-emails", async (req, res) => {
  try {
    const users = await User.find({}, "email fullname").limit(10);
    const bookingEmails = await Booking.distinct("email");
    res.json({ 
      users: users.map(u => ({ email: u.email, name: u.fullname })),
      bookingEmailsCount: bookingEmails.length,
      sampleBookingEmails: bookingEmails.slice(0, 5)
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ✅ TEMPORARY: Create test booking
app.post("/api/create-test-booking", async (req, res) => {
  try {
    const { email } = req.body;
    const normalizedEmail = email.toLowerCase().trim();
    
    const testBooking = new Booking({
      customerName: "Test Customer",
      email: normalizedEmail,
      phoneNumber: "1234567890",
      theme: "Test",
      bundle: "bundleA",
      date: "2024-12-15",
      time: "2:00 PM - 2:30 PM",
      paymentMethod: "GCash",
      accountName: "Test User",
      gcashNumber: "09123456789",
      paymentType: "Online",
      referenceNumber: "TEST-001",
      paymentStatus: "Paid",
      transactionDate: "2024-11-25",
      amount: 290,
    });
    
    await testBooking.save();
    console.log("✅ Test booking created for:", normalizedEmail);
    res.json({ success: true, bookingId: testBooking._id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* ================= AUTH ROUTES ================= */
app.post("/api/register", async (req, res) => {
  try {
    const { fullname, address, email, password } = req.body;
    const normalizedEmail = email.toLowerCase().trim();
    
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) return res.status(400).json({ error: "Email already registered" });

    const user = new User({ 
      fullname, 
      address, 
      email: normalizedEmail, 
      password 
    });
    await user.save();
    console.log("✅ New user:", normalizedEmail);
    res.json({ success: true, message: "Registered Successfully!" });
  } catch (err) {
    console.error("❌ Register error:", err.message);
    res.status(500).json({ error: "Server Error" });
  }
});

app.post("/api/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    const normalizedEmail = email.toLowerCase().trim();
    
    const user = await User.findOne({ email: normalizedEmail });

    if (!user) return res.status(400).json({ error: "User not found" });
    if (user.isActive === false)
      return res.status(403).json({ error: "Account deactivated." });
    if (user.password !== password)
      return res.status(400).json({ error: "Incorrect password" });

    console.log("✅ Login:", normalizedEmail);
    res.json({
      success: true,
      message: "Login successful",
      user: {
        id: user._id,
        fullname: user.fullname,
        email: user.email,
        role: user.role,
      },
    });
  } catch (err) {
    res.status(500).json({ error: "Server Error" });
  }
});

/* ================= ALL OTHER ROUTES (unchanged) ================= */
// User routes
app.get("/api/user/:email", async (req, res) => {
  try {
    const normalizedEmail = decodeURIComponent(req.params.email).toLowerCase().trim();
    const user = await User.findOne({ email: normalizedEmail });
    if (!user) return res.status(404).json({ error: "User not found" });
    res.json({
      fullname: user.fullname,
      email: user.email,
      address: user.address,
      password: user.password,
      role: user.role,
      isActive: user.isActive,
    });
  } catch (err) {
    res.status(500).json({ error: "Server Error" });
  }
});

app.put("/api/user/update/:email", async (req, res) => {
  try {
    const originalEmail = decodeURIComponent(req.params.email).toLowerCase().trim();
    const { fullname, email, address, password } = req.body;
    const newEmail = email ? email.toLowerCase().trim() : originalEmail;

    if (newEmail !== originalEmail) {
      const existing = await User.findOne({ email: newEmail });
      if (existing) return res.status(400).json({ error: "Email already registered" });
    }

    const updated = await User.findOneAndUpdate(
      { email: originalEmail },
      { fullname, email: newEmail, address, password },
      { new: true }
    );

    if (!updated) return res.status(404).json({ error: "User not found" });
    res.json({
      success: true,
      user: { fullname: updated.fullname, email: updated.email, address: updated.address, role: updated.role },
    });
  } catch (err) {
    res.status(500).json({ error: "Server Error" });
  }
});

app.get("/api/users", async (req, res) => {
  try {
    const users = await User.find({}, "-password");
    res.json(users);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch users" });
  }
});

app.put("/api/users/:id/toggle", async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ error: "User not found" });
    user.isActive = !user.isActive;
    await user.save();
    res.json({ success: true, isActive: user.isActive });
  } catch (err) {
    res.status(500).json({ error: "Failed to toggle user" });
  }
});

app.patch("/api/users/:id/role", async (req, res) => {
  try {
    const { role } = req.body;
    const allowed = ["customer", "staff", "admin"];
    if (!allowed.includes(role)) return res.status(400).json({ error: "Invalid role" });
    const updated = await User.findByIdAndUpdate(req.params.id, { $set: { role } }, { new: true });
    if (!updated) return res.status(404).json({ error: "User not found" });
    res.json({ success: true, role: updated.role });
  } catch (err) {
    res.status(500).json({ error: "Failed to update role" });
  }
});

app.delete("/api/user/delete/:email", async (req, res) => {
  try {
    const normalizedEmail = decodeURIComponent(req.params.email).toLowerCase().trim();
    const deleted = await User.findOneAndDelete({ email: normalizedEmail });
    if (!deleted) return res.status(404).json({ error: "User not found" });
    await Booking.deleteMany({ email: normalizedEmail });
    console.log(`✅ Deleted user: ${normalizedEmail}`);
    res.json({ success: true, message: "Account deleted" });
  } catch (err) {
    res.status(500).json({ error: "Failed to delete user" });
  }
});

// Booking routes
app.post("/api/submit-payment", async (req, res) => {
  try {
    const {
      customerName, email, phoneNumber, theme, bundle, date, time,
      paymentMethod, accountName, gcashNumber, paymentType, referenceNumber,
      paymentStatus, transactionDate, amount,
    } = req.body;

    const normalizedEmail = email.toLowerCase().trim();
    console.log("✅ Saving booking:", normalizedEmail);

    const booking = new Booking({
      customerName, email: normalizedEmail, phoneNumber, theme, bundle,
      date, time, paymentMethod, accountName, gcashNumber, paymentType,
      referenceNumber, paymentStatus: paymentStatus || "Upcoming",
      transactionDate, amount,
    });

    await booking.save();
    res.json({ success: true, message: "Payment submitted!", bookingId: booking._id });
  } catch (err) {
    console.error("❌ Booking error:", err.message);
    res.status(500).json({ error: err.message });
  }
});

app.get("/api/user-bookings/:email", async (req, res) => {
  try {
    const rawEmail = decodeURIComponent(req.params.email);
    const normalizedEmail = rawEmail.toLowerCase().trim();
    
    console.log(`🔍 [HISTORY] "${rawEmail}" → "${normalizedEmail}"`);
    
    const user = await User.findOne({ email: normalizedEmail });
    console.log(`🔍 [HISTORY] User: ${!!user}`);
    
    const bookings = await Booking.find({ email: normalizedEmail }).sort({ createdAt: -1 });
    console.log(`🔍 [HISTORY] Bookings found: ${bookings.length}`);
    
    res.json(bookings);
  } catch (err) {
    console.error("[HISTORY] Error:", err);
    res.status(500).json({ error: "Failed to fetch bookings" });
  }
});

app.get("/api/all-bookings", async (req, res) => {
  try {
    const all = await Booking.find().sort({ createdAt: -1 });
    res.json(all);
  } catch (err) {
    res.status(500).json({ error: "Fetch failed" });
  }
});

app.get("/api/bookings", async (req, res) => {
  try {
    const allBookings = await Booking.find().sort({ createdAt: -1 });
    res.json(allBookings);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch bookings" });
  }
});

app.get("/api/booked-slots/:date", async (req, res) => {
  try {
    const bookings = await Booking.find({ date: req.params.date });
    const slots = bookings.map((b) => b.time);
    res.json(slots);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch slots" });
  }
});

app.put("/api/booking-done/:id", async (req, res) => {
  try {
    await Booking.findByIdAndUpdate(req.params.id, { paymentStatus: "Completed" }, { new: true });
    res.json({ success: true, message: "Booking completed" });
  } catch (err) {
    res.status(500).json({ error: "Failed to update" });
  }
});

// Order routes
app.post("/api/save-order", async (req, res) => {
  try {
    const newOrder = new Order(req.body);
    await newOrder.save();
    res.json({ success: true, message: "Order saved!" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get("/api/orders", async (req, res) => {
  try {
    const orders = await Order.find().sort({ date: -1 });
    res.json(orders);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch orders" });
  }
});

// Settings routes
app.get("/api/time-settings", async (req, res) => {
  try {
    const settings = await TimeSettings.findOne();
    res.json(settings || {});
  } catch (err) {
    res.status(500).json({ error: "Fetch failed" });
  }
});

app.post("/api/time-settings", async (req, res) => {
  try {
    await TimeSettings.deleteMany({});
    const settings = new TimeSettings(req.body);
    await settings.save();
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: "Save failed" });
  }
});

app.get("/api/bundles", async (req, res) => {
  try {
    const bundles = await Bundle.find();
    res.json(bundles);
  } catch (err) {
    res.status(500).json({ error: "Fetch failed" });
  }
});

// Inventory routes
app.get("/api/inventory", async (req, res) => {
  try {
    const items = await InventoryItem.find().sort({ createdAt: 1 });
    res.json(items.map(i => ({
      id: i.clientId, name: i.name, stock: i.stock, unit: i.unit,
      quantity: i.quantity, price: i.price, status: i.status,
    })));
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch inventory" });
  }
});

app.post("/api/inventory", async (req, res) => {
  try {
    const { id, name, stock, unit, quantity, price, status } = req.body;
    const item = new InventoryItem({ clientId: id, name, stock, unit, quantity, price, status });
    await item.save();
    res.json({ success: true, item: { id: item.clientId, name: item.name, stock: item.stock, unit: item.unit, quantity: item.quantity, price: item.price, status: item.status } });
  } catch (err) {
    res.status(500).json({ error: "Failed to add inventory" });
  }
});

app.patch("/api/inventory/bulk-update", async (req, res) => {
  try {
    const updates = req.body;
    const ops = updates.map(u => InventoryItem.findOneAndUpdate({ clientId: Number(u.id) }, { stock: u.stock, status: u.status }, { new: true }));
    await Promise.all(ops);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put("/api/inventory/:clientId", async (req, res) => {
  try {
    const { name, stock, unit, quantity, price, status } = req.body;
    const updated = await InventoryItem.findOneAndUpdate({ clientId: Number(req.params.clientId) }, { name, stock, unit, quantity, price, status }, { new: true });
    if (!updated) return res.status(404).json({ error: "Item not found" });
    res.json({ success: true, item: { id: updated.clientId, name: updated.name, stock: updated.stock, unit: updated.unit, quantity: updated.quantity, price: updated.price, status: updated.status } });
  } catch (err) {
    res.status(500).json({ error: "Failed to update inventory" });
  }
});

app.delete("/api/inventory/:clientId", async (req, res) => {
  try {
    await InventoryItem.findOneAndDelete({ clientId: Number(req.params.clientId) });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: "Failed to delete" });
  }
});

// Product routes
app.get("/api/products", async (req, res) => {
  try {
    const products = await Product.find().sort({ createdAt: 1 });
    res.json(products.map(p => ({
      id: p.clientId, name: p.name, price: p.price, category: p.category,
      sub: p.sub, flavor: p.flavor, recipe: p.recipe, ingredients: p.ingredients,
      imageBase64: p.imageBase64
    })));
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch products" });
  }
});

app.post("/api/products", async (req, res) => {
  try {
    const { id, name, price, category, sub, flavor, recipe, ingredients, imageBase64 } = req.body;
    const product = new Product({ clientId: id, name, price, category, sub, flavor: flavor || "Original", recipe, ingredients, imageBase64 });
    await product.save();
    res.json({ success: true, product: { id: product.clientId, name: product.name, price: product.price, category: product.category, sub: product.sub, flavor: product.flavor, recipe: product.recipe, ingredients: product.ingredients, imageBase64: product.imageBase64 } });
  } catch (err) {
    res.status(500).json({ error: "Failed to add product" });
  }
});

app.put("/api/products/:clientId", async (req, res) => {
  try {
    const { name, price, category, sub, flavor, recipe, ingredients, imageBase64 } = req.body;
    const updated = await Product.findOneAndUpdate({ clientId: Number(req.params.clientId) }, { name, price, category, sub, flavor: flavor || "Original", recipe, ingredients, imageBase64 }, { new: true });
    if (!updated) return res.status(404).json({ error: "Product not found" });
    res.json({ success: true, product: { id: updated.clientId, name: updated.name, price: updated.price, category: updated.category, sub: updated.sub, flavor: updated.flavor, recipe: updated.recipe, ingredients: updated.ingredients, imageBase64: updated.imageBase64 } });
  } catch (err) {
    res.status(500).json({ error: "Failed to update product" });
  }
});

app.delete("/api/products/:clientId", async (req, res) => {
  try {
    await Product.findOneAndDelete({ clientId: Number(req.params.clientId) });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: "Failed to delete product" });
  }
});


/* ================= SUPPLIER ROUTES ================= */

// GET SUPPLIERS
app.get("/api/suppliers", async (req, res) => {
  try {
    const suppliers = await Supplier.find().sort({
      createdAt: 1,
    });

    res.json(
      suppliers.map((s) => ({
        id: s.clientId,
        name: s.name,
        email: s.email,
        contact: s.contact,
        address: s.address,
        product: s.product,
        productsList: s.productsList,
        status: s.status,
      }))
    );
  } catch (err) {
    res.status(500).json({
      error: "Failed to fetch suppliers",
    });
  }
});

// ADD SUPPLIER
app.post("/api/suppliers", async (req, res) => {
  try {
    const {
      id,
      name,
      email,
      contact,
      address,
      product,
      productsList,
      status,
    } = req.body;

    const supplier = new Supplier({
      clientId: id,
      name,
      email,
      contact,
      address,
      product,
      productsList,
      status,
    });

    await supplier.save();

    res.json({
      success: true,
      supplier,
    });
  } catch (err) {
    res.status(500).json({
      error: "Failed to add supplier",
    });
  }
});

/* ================= SUPPLIER ROUTES ================= */

// GET ALL SUPPLIERS
app.get("/api/suppliers", async (req, res) => {
  try {
    const suppliers = await Supplier.find().sort({
      clientId: 1,
    });

    const formattedSuppliers =
      suppliers.map((s) => ({
        id: s.clientId,
        name: s.name || "",
        email: s.email || "",
        contact: s.contact || "",
        address: s.address || "",
        product: s.product || "",
        productsList: Array.isArray(
          s.productsList
        )
          ? s.productsList
          : [],
        status: s.status || "Active",
      }));

    res.json(formattedSuppliers);
  } catch (err) {
    console.log(err);

    res.status(500).json({
      success: false,
      error:
        "Failed to fetch suppliers",
    });
  }
});

// ADD SUPPLIER
app.post("/api/suppliers", async (req, res) => {
  try {
    const {
      name,
      email,
      contact,
      address,
      product,
      productsList,
      status,
    } = req.body;

    // GET LAST SUPPLIER
    const lastSupplier =
      await Supplier.findOne().sort({
        clientId: -1,
      });

    // AUTO INCREMENT ID
    const newId = lastSupplier
      ? lastSupplier.clientId + 1
      : 1;

    const supplier = new Supplier({
      clientId: newId,

      name,
      email,
      contact,
      address,
      product,

      productsList: Array.isArray(
        productsList
      )
        ? productsList
        : [],

      status: status || "Active",
    });

    await supplier.save();

    res.json({
      success: true,

      supplier: {
        id: supplier.clientId,
        name: supplier.name,
        email: supplier.email,
        contact: supplier.contact,
        address: supplier.address,
        product: supplier.product,
        productsList:
          supplier.productsList,
        status: supplier.status,
      },
    });
  } catch (err) {
    console.log(err);

    res.status(500).json({
      success: false,
      error: "Failed to add supplier",
    });
  }
});

// UPDATE SUPPLIER
app.put(
  "/api/suppliers/:clientId",
  async (req, res) => {
    try {
      const {
        name,
        email,
        contact,
        address,
        product,
        productsList,
        status,
      } = req.body;

      const updated =
        await Supplier.findOneAndUpdate(
          {
            clientId: Number(
              req.params.clientId
            ),
          },
          {
            name,
            email,
            contact,
            address,
            product,

            productsList:
              Array.isArray(
                productsList
              )
                ? productsList
                : [],

            status,
          },
          { new: true }
        );

      if (!updated) {
        return res.status(404).json({
          success: false,
          error:
            "Supplier not found",
        });
      }

      res.json({
        success: true,

        supplier: {
          id: updated.clientId,
          name: updated.name,
          email: updated.email,
          contact: updated.contact,
          address: updated.address,
          product: updated.product,
          productsList:
            updated.productsList,
          status: updated.status,
        },
      });
    } catch (err) {
      console.log(err);

      res.status(500).json({
        success: false,
        error:
          "Failed to update supplier",
      });
    }
  }
);

// DELETE SUPPLIER
app.delete(
  "/api/suppliers/:clientId",
  async (req, res) => {
    try {
      const deleted =
        await Supplier.findOneAndDelete(
          {
            clientId: Number(
              req.params.clientId
            ),
          }
        );

      if (!deleted) {
        return res.status(404).json({
          success: false,
          error:
            "Supplier not found",
        });
      }

      res.json({
        success: true,
        message:
          "Supplier deleted successfully",
      });
    } catch (err) {
      console.log(err);

      res.status(500).json({
        success: false,
        error:
          "Failed to delete supplier",
      });
    }
  }
);
/* ================= 404 ================= */
app.use((req, res) => {
  res.status(404).json({ error: `Route not found: ${req.originalUrl}` });
});

/* ================= START SERVER ================= */
const PORT = 5000;
app.listen(PORT, () => {
  console.log(`🚀 Server: http://localhost:${PORT}`);
  console.log(`🔍 Test these:`);
  console.log(`   http://localhost:${PORT}/api/test-all-bookings`);
  console.log(`   http://localhost:${PORT}/api/test-user-emails`);
  console.log(`✅ FIXED! MongoDB error resolved`);
  autoCompletePastBookings();
});