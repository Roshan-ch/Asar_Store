const mongoose = require("mongoose");

const addToCartSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },
    quantity: {
      type: Number,
      required: true,
      default: 1,
      min: 1,
      validate: {
        validator: Number.isInteger,
        message: "Quantity must be a whole number.",
      },
    },
  },
  {
    timestamps: true,
  }
);

addToCartSchema.index({ user: 1, product: 1 }, { unique: true });

const AddToCart = mongoose.model("AddToCart", addToCartSchema);

module.exports = AddToCart;