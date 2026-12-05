require("dotenv").config();
const bcrypt = require("bcrypt");
const mongoose = require("mongoose");
const mongodbConnect = require("../database");
const User = require("../model/userModel");

// Initialize the first Admin account directly in MongoDB using environment variables.
// Usage: Set ADMIN_EMAIL, ADMIN_PASSWORD, and optional ADMIN_NAME in .env, then run:
// node scripts/seedAdmin.js
async function seedAdmin() {
  const adminEmail = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || "";
  const adminName = (process.env.ADMIN_NAME || "Store Admin").trim();

  if (!adminEmail || !adminPassword) {
    console.error("Error: ADMIN_EMAIL and ADMIN_PASSWORD must be set in .env.");
    process.exitCode = 1;
    return;
  }

  if (adminPassword.length < 6) {
    console.error("Error: ADMIN_PASSWORD must be at least 6 characters long.");
    process.exitCode = 1;
    return;
  }

  try {
    await mongodbConnect();

    const existingUser = await User.findOne({ email: adminEmail });

    if (existingUser) {
      if (existingUser.role === "admin") {
        console.log(`Admin account (${adminEmail}) already exists. Skipping.`);
        return;
      }

      // Prevent accidental promotion of an existing customer account
      console.error(
        `Refusing to promote existing customer account (${adminEmail}) to admin. Use a dedicated admin email in ADMIN_EMAIL.`
      );
      process.exitCode = 1;
      return;
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(adminPassword, salt);

    await User.create({
      name: adminName,
      email: adminEmail,
      password: hashedPassword,
      role: "admin",
    });

    console.log(`Admin account created successfully for ${adminEmail}.`);
  } catch (error) {
    console.error("Failed to seed admin:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seedAdmin();
