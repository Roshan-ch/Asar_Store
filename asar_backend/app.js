require("dotenv").config();
const path = require("path");
const express = require("express");
const mongoose = require("mongoose");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const cookieParser = require("cookie-parser");
const cors = require("cors");

const mongodbConnect = require("./database");
const Product = require("./model/productModel");
const Category = require("./model/categoryModel");
const User = require("./model/userModel");
const AddToCart = require("./model/addtocartModel");
const Order = require("./model/orderModel");

const verifyToken = require("./middleware/verifyToken");
const isAdmin = require("./middleware/isAdmin");
const upload = require("./middleware/upload");
const {
  validateBody,
  productSchema,
  categorySchema,
  registerSchema,
  loginSchema,
  cartSchema,
  cartQuantitySchema,
} = require("./middleware/validate");

const app = express();
app.set("trust proxy", 1);

app.use(express.json());
app.use(cookieParser());
app.use(
  cors({
    origin: true,
    credentials: true,
  })
);

// Serve uploaded product images statically
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// Helper to build an absolute URL for an uploaded file
function getUploadedImageUrl(req) {
  if (!req.file) return "";
  return `${req.protocol}://${req.get("host")}/uploads/${req.file.filename}`;
}

// ==========================================
// 1. PRODUCT ROUTES (/products)
// ==========================================

// GET /products - Retrieve all products (with search, category, price range, pagination)
app.get("/products", async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.max(1, parseInt(req.query.limit, 10) || 12);
    const skip = (page - 1) * limit;

    const { q, category, minPrice, maxPrice } = req.query;
    const filter = {};

    // Search by product name, description, or matching category name
    if (q && q.trim()) {
      const searchText = q.trim();
      const matchedCategories = await Category.find({
        name: { $regex: searchText, $options: "i" },
      }).select("_id");
      const matchingCategoryIds = matchedCategories.map((c) => c._id);

      const orConditions = [
        { name: { $regex: searchText, $options: "i" } },
        { description: { $regex: searchText, $options: "i" } },
      ];

      if (matchingCategoryIds.length > 0) {
        orConditions.push({ category: { $in: matchingCategoryIds } });
      }

      filter.$or = orConditions;
    }

    // Filter by category ID
    if (category && category !== "all") {
      if (!mongoose.isValidObjectId(category)) {
        return res.status(400).json({
          message: "Invalid category filter ID.",
        });
      }
      filter.category = category;
    }

    // Filter by price range
    if (minPrice !== undefined && minPrice !== "") {
      const min = Number(minPrice);
      if (Number.isNaN(min) || min < 0) {
        return res.status(400).json({ message: "minPrice must be a valid non-negative number." });
      }
      filter.price = { ...filter.price, $gte: min };
    }

    if (maxPrice !== undefined && maxPrice !== "") {
      const max = Number(maxPrice);
      if (Number.isNaN(max) || max < 0) {
        return res.status(400).json({ message: "maxPrice must be a valid non-negative number." });
      }
      filter.price = { ...filter.price, $lte: max };
    }

    const [products, total] = await Promise.all([
      Product.find(filter)
        .populate("category")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Product.countDocuments(filter),
    ]);

    res.status(200).json({
      message: "Successfully fetched products.",
      data: products,
      total,
    });
  } catch (error) {
    next(error);
  }
});

// GET /products/:id - Retrieve a specific product by ID
app.get("/products/:id", async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        message: "Invalid product ID.",
      });
    }

    const singleProduct = await Product.findById(id).populate("category");

    if (!singleProduct) {
      return res.status(404).json({
        message: "Product not found.",
      });
    }

    res.status(200).json({
      message: "Product fetched successfully.",
      data: singleProduct,
    });
  } catch (error) {
    next(error);
  }
});

// POST /products - Add a new product (Admin only)
app.post(
  "/products",
  verifyToken,
  isAdmin,
  upload.single("image"),
  validateBody(productSchema),
  async (req, res, next) => {
    try {
      const { name, price, description, category, stock } = req.body;

      // Ensure referenced category exists
      const categoryExists = await Category.exists({ _id: category });
      if (!categoryExists) {
        return res.status(404).json({
          message: "Category not found.",
        });
      }

      // Use uploaded file URL if present, otherwise keep provided image URL
      const imageUrl = req.file ? getUploadedImageUrl(req) : req.body.image || "";

      const product = await Product.create({
        name,
        price,
        description,
        image: imageUrl,
        category,
        stock,
      });

      const populatedProduct = await product.populate("category");

      res.status(201).json({
        message: "Product created successfully.",
        data: populatedProduct,
      });
    } catch (error) {
      next(error);
    }
  }
);

// PUT /products/:id - Update product details (Admin only)
app.put(
  "/products/:id",
  verifyToken,
  isAdmin,
  upload.single("image"),
  validateBody(productSchema),
  async (req, res, next) => {
    try {
      const { id } = req.params;

      if (!mongoose.isValidObjectId(id)) {
        return res.status(400).json({
          message: "Invalid product ID.",
        });
      }

      const { name, price, description, category, stock } = req.body;

      const categoryExists = await Category.exists({ _id: category });
      if (!categoryExists) {
        return res.status(404).json({
          message: "Category not found.",
        });
      }

      const updateFields = {
        name,
        price,
        description,
        category,
        stock,
      };

      if (req.file) {
        updateFields.image = getUploadedImageUrl(req);
      } else if (req.body.image !== undefined) {
        updateFields.image = req.body.image;
      }

      const updatedProduct = await Product.findByIdAndUpdate(id, updateFields, {
        new: true,
        runValidators: true,
      }).populate("category");

      if (!updatedProduct) {
        return res.status(404).json({
          message: "Product not found.",
        });
      }

      res.status(200).json({
        message: "Product updated successfully.",
        data: updatedProduct,
      });
    } catch (error) {
      next(error);
    }
  }
);

// DELETE /products/:id - Delete a product (Admin only)
app.delete("/products/:id", verifyToken, isAdmin, async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        message: "Invalid product ID.",
      });
    }

    const product = await Product.findByIdAndDelete(id);

    if (!product) {
      return res.status(404).json({
        message: "Product not found.",
      });
    }

    res.status(200).json({
      message: "Product deleted successfully.",
    });
  } catch (error) {
    next(error);
  }
});

// ==========================================
// 2. CATEGORY ROUTES (/category)
// ==========================================

// Get all categories (public for filter dropdown)
app.get("/category", async (req, res, next) => {
  try {
    const categories = await Category.find().sort({ name: 1 });

    res.status(200).json({
      message: "Categories fetched successfully.",
      data: categories,
    });
  } catch (error) {
    next(error);
  }
});

// Create a category (Admin only)
app.post("/category", verifyToken, isAdmin, validateBody(categorySchema), async (req, res, next) => {
  try {
    const { name } = req.body;
    const existing = await Category.findOne({ name: new RegExp(`^${name}$`, "i") });
    if (existing) {
      return res.status(400).json({
        message: "Category already exists.",
      });
    }

    const category = await Category.create({ name });

    res.status(201).json({
      message: "Category created successfully.",
      data: category,
    });
  } catch (error) {
    next(error);
  }
});

// Delete a category (Admin only)
app.delete("/category/:id", verifyToken, isAdmin, async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        message: "Category ID must be valid.",
      });
    }

    const category = await Category.findByIdAndDelete(id);

    if (!category) {
      return res.status(404).json({
        message: "Category not found.",
      });
    }

    res.status(200).json({
      message: "Category deleted successfully.",
    });
  } catch (error) {
    next(error);
  }
});

// ==========================================
// 3. AUTHENTICATION ROUTES
// ==========================================

// Prevent public admin registration: only "user" accounts can be created via /register
app.post("/register", (req, res, next) => {
  if (req.body && req.body.role && req.body.role !== "user") {
    return res.status(403).json({
      message: "Public admin registration is not allowed.",
    });
  }
  next();
}, validateBody(registerSchema), async (req, res, next) => {
  try {
    const { name, email, password } = req.body;
    const normalizedEmail = email.toLowerCase();

    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(400).json({
        message: "User already exists.",
      });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const newUser = await User.create({
      name,
      email: normalizedEmail,
      password: hashedPassword,
      role: "user",
    });

    res.status(201).json({
      message: "User registered successfully.",
      data: {
        id: newUser._id,
        name: newUser.name,
        email: newUser.email,
        role: newUser.role,
      },
    });
  } catch (error) {
    next(error);
  }
});

// Login for both customers and admins (role is stored in the database and JWT)
app.post("/login", validateBody(loginSchema), async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const normalizedEmail = email.toLowerCase();

    const user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      return res.status(400).json({
        message: "Invalid email or password.",
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({
        message: "Invalid email or password.",
      });
    }

    const token = jwt.sign(
      { id: user._id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );

    res.cookie("token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
      maxAge: 60 * 60 * 1000, // 1 hour
    });

    res.status(200).json({
      message: "Login successful.",
      data: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        token,
      },
    });
  } catch (error) {
    next(error);
  }
});

app.post("/logout", (req, res) => {
  res.clearCookie("token", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
  });
  res.status(200).json({
    message: "Logged out successfully.",
  });
});

// ==========================================
// 4. CART ROUTES (/cart)
// ==========================================

app.get("/cart", verifyToken, async (req, res, next) => {
  try {
    const cartItems = await AddToCart.find({ user: req.user.id })
      .populate("product")
      .sort({ createdAt: -1 });

    res.status(200).json({
      message: "Cart fetched successfully.",
      data: cartItems,
    });
  } catch (error) {
    next(error);
  }
});

app.post("/cart", verifyToken, validateBody(cartSchema), async (req, res, next) => {
  try {
    const { product, quantity } = req.body;

    const productDoc = await Product.findById(product);
    if (!productDoc) {
      return res.status(404).json({
        message: "Product not found.",
      });
    }

    // Check if the product is already in the user's cart
    const existingCartItem = await AddToCart.findOne({
      user: req.user.id,
      product,
    });

    const newQuantity = existingCartItem
      ? existingCartItem.quantity + quantity
      : quantity;

    if (productDoc.stock < newQuantity) {
      return res.status(400).json({
        message: `Only ${productDoc.stock} item(s) available in stock.`,
      });
    }

    let cartItem;
    if (existingCartItem) {
      existingCartItem.quantity = newQuantity;
      cartItem = await existingCartItem.save();
    } else {
      cartItem = await AddToCart.create({
        user: req.user.id,
        product,
        quantity: newQuantity,
      });
    }

    await cartItem.populate("product");

    res.status(existingCartItem ? 200 : 201).json({
      message: "Product added to cart.",
      data: cartItem,
    });
  } catch (error) {
    next(error);
  }
});

app.patch("/cart/:id", verifyToken, validateBody(cartQuantitySchema), async (req, res, next) => {
  try {
    const { id } = req.params;
    const { quantity } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        message: "Invalid cart item ID.",
      });
    }

    const cartItem = await AddToCart.findOne({
      _id: id,
      user: req.user.id,
    }).populate("product");

    if (!cartItem) {
      return res.status(404).json({
        message: "Cart item not found.",
      });
    }

    if (cartItem.product && cartItem.product.stock < quantity) {
      return res.status(400).json({
        message: `Only ${cartItem.product.stock} item(s) available in stock.`,
      });
    }

    cartItem.quantity = quantity;
    await cartItem.save();

    res.status(200).json({
      message: "Cart item updated successfully.",
      data: cartItem,
    });
  } catch (error) {
    next(error);
  }
});

app.delete("/cart/:id", verifyToken, async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        message: "Invalid cart item ID.",
      });
    }

    const deletedCartItem = await AddToCart.findOneAndDelete({
      _id: id,
      user: req.user.id,
    });

    if (!deletedCartItem) {
      return res.status(404).json({
        message: "Cart item not found.",
      });
    }

    res.status(200).json({
      message: "Cart item deleted successfully.",
    });
  } catch (error) {
    next(error);
  }
});

// ==========================================
// 5. ORDER ROUTES (/orders)
// ==========================================

// POST /orders - Place an order using items in the user's cart
app.post("/orders", verifyToken, async (req, res, next) => {
  try {
    const cartItems = await AddToCart.find({ user: req.user.id }).populate("product");

    if (!cartItems.length) {
      return res.status(400).json({
        message: "Your cart is empty.",
      });
    }

    const orderItems = [];
    let totalAmount = 0;

    // Validate stock for all cart items first
    for (const item of cartItems) {
      if (!item.product) {
        return res.status(404).json({
          message: "One of the products in your cart no longer exists.",
        });
      }

      if (item.product.stock < item.quantity) {
        return res.status(400).json({
          message: `Insufficient stock for "${item.product.name}". Available: ${item.product.stock}.`,
        });
      }

      orderItems.push({
        product: item.product._id,
        name: item.product.name,
        price: item.product.price,
        quantity: item.quantity,
      });

      totalAmount += item.product.price * item.quantity;
    }

    // Decrease stock for each ordered product
    for (const item of cartItems) {
      await Product.findByIdAndUpdate(item.product._id, {
        $inc: { stock: -item.quantity },
      });
    }

    const order = await Order.create({
      user: req.user.id,
      items: orderItems,
      totalAmount,
      status: "Confirmed",
    });

    // Clear user's cart after order is created
    await AddToCart.deleteMany({ user: req.user.id });

    res.status(201).json({
      message: "Order placed successfully.",
      data: order,
    });
  } catch (error) {
    next(error);
  }
});

// GET /orders - Admins see all customer orders; customers see their own orders
app.get("/orders", verifyToken, async (req, res, next) => {
  try {
    const filter = req.user.role === "admin" ? {} : { user: req.user.id };
    const orders = await Order.find(filter)
      .populate("user", "name email")
      .sort({ createdAt: -1 });

    res.status(200).json({
      message: "Orders fetched successfully.",
      data: orders,
    });
  } catch (error) {
    next(error);
  }
});

// ==========================================
// 6. GLOBAL ERROR HANDLER (must be last)
// ==========================================

app.use((error, req, res, next) => {
  console.error(error);

  if (error.name === "MulterError" || (error.message && error.message.includes("image files"))) {
    return res.status(400).json({
      message: error.message,
    });
  }

  if (error.name === "ValidationError") {
    return res.status(400).json({
      message: error.message,
    });
  }

  if (error.name === "CastError") {
    return res.status(400).json({
      message: "Invalid resource ID.",
    });
  }

  if (error.code === 11000) {
    return res.status(400).json({
      message: "Duplicate value entered.",
    });
  }

  res.status(500).json({
    message: "Server error",
    error: error.message,
  });
});

async function startServer() {
  try {
    await mongodbConnect();

    const port = process.env.PORT || 3000;
    app.listen(port, () => {
      console.log(`Server started on port ${port}`);
    });
  } catch (error) {
    console.error("Failed to connect to MongoDB:", error.message);
    process.exitCode = 1;
  }
}

startServer();
