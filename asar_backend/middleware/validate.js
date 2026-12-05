const Joi = require("joi");

// Validation schema for adding or updating a product
const productSchema = Joi.object({
  name: Joi.string().trim().min(2).max(150).required().messages({
    "string.empty": "Product name is required.",
    "string.min": "Product name must be at least 2 characters.",
    "any.required": "Product name is required.",
  }),
  price: Joi.number().min(0).required().messages({
    "number.base": "Price must be a valid number.",
    "number.min": "Price cannot be negative.",
    "any.required": "Price is required.",
  }),
  description: Joi.string().trim().min(3).required().messages({
    "string.empty": "Description is required.",
    "string.min": "Description must be at least 3 characters.",
    "any.required": "Description is required.",
  }),
  category: Joi.string().trim().regex(/^[0-9a-fA-F]{24}$/).required().messages({
    "string.empty": "Category is required.",
    "string.pattern.base": "Category must be a valid category ID.",
    "any.required": "Category is required.",
  }),
  stock: Joi.number().integer().min(0).required().messages({
    "number.base": "Stock quantity must be a valid number.",
    "number.integer": "Stock quantity must be a whole number.",
    "number.min": "Stock quantity cannot be negative.",
    "any.required": "Stock quantity is required.",
  }),
  image: Joi.string().trim().allow("", null).optional(),
});

// Validation schema for creating a category
const categorySchema = Joi.object({
  name: Joi.string().trim().min(2).max(80).required().messages({
    "string.empty": "Category name is required.",
    "string.min": "Category name must be at least 2 characters.",
    "any.required": "Category name is required.",
  }),
});

// Validation schema for user registration
const registerSchema = Joi.object({
  name: Joi.string().trim().min(2).max(100).required().messages({
    "string.empty": "Full name is required.",
    "string.min": "Name must be at least 2 characters.",
    "any.required": "Full name is required.",
  }),
  email: Joi.string().trim().email().required().messages({
    "string.empty": "Email is required.",
    "string.email": "Please provide a valid email address.",
    "any.required": "Email is required.",
  }),
  password: Joi.string().min(6).required().messages({
    "string.empty": "Password is required.",
    "string.min": "Password must be at least 6 characters.",
    "any.required": "Password is required.",
  }),
});

// Validation schema for user login
const loginSchema = Joi.object({
  email: Joi.string().trim().email().required().messages({
    "string.empty": "Email is required.",
    "string.email": "Please provide a valid email address.",
    "any.required": "Email is required.",
  }),
  password: Joi.string().required().messages({
    "string.empty": "Password is required.",
    "any.required": "Password is required.",
  }),
});

// Validation schema for adding/updating cart items
const cartSchema = Joi.object({
  product: Joi.string().trim().regex(/^[0-9a-fA-F]{24}$/).required().messages({
    "string.pattern.base": "Product must be a valid product ID.",
    "any.required": "Product ID is required.",
  }),
  quantity: Joi.number().integer().min(1).default(1).messages({
    "number.base": "Quantity must be a number.",
    "number.integer": "Quantity must be a whole number.",
    "number.min": "Quantity must be at least 1.",
  }),
});

const cartQuantitySchema = Joi.object({
  quantity: Joi.number().integer().min(1).required().messages({
    "number.base": "Quantity must be a number.",
    "number.integer": "Quantity must be a whole number.",
    "number.min": "Quantity must be at least 1.",
    "any.required": "Quantity is required.",
  }),
});

// Reusable Express middleware factory for validating req.body with Joi
function validateBody(schema) {
  return (req, res, next) => {
    const { error, value } = schema.validate(req.body, {
      abortEarly: true,
      stripUnknown: true,
    });

    if (error) {
      return res.status(400).json({
        message: error.details[0].message,
      });
    }

    req.body = value;
    next();
  };
}

module.exports = {
  validateBody,
  productSchema,
  categorySchema,
  registerSchema,
  loginSchema,
  cartSchema,
  cartQuantitySchema,
};
