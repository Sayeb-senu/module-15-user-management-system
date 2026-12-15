const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const nodemailer = require("nodemailer");
const User = require("../models/User");
const generateToken = require("../utils/generateToken");

const safeUserFields = "name email phone role isBlocked isEmailVerified profilePicture createdAt updatedAt";

function send(res, status, message, data) {
  const body = { success: status < 400, message };
  if (data !== undefined) body.data = data;
  return res.status(status).json(body);
}

function createVerificationToken() {
  const raw = crypto.randomBytes(32).toString("hex");
  return { raw, hash: crypto.createHash("sha256").update(raw).digest("hex") };
}

async function sendVerificationEmail(user, rawToken) {
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
    console.log(`Email verification token for ${user.email}: ${rawToken}`);
    return false;
  }
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: String(process.env.SMTP_SECURE) === "true",
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
  });
  await transporter.sendMail({
    from: process.env.MAIL_FROM || process.env.SMTP_USER,
    to: user.email,
    subject: "Verify your email",
    text: `Your email verification token is: ${rawToken}`
  });
  return true;
}

exports.createUser = async (req, res, next) => {
  try {
    const { name, email, password, phone } = req.body;
    if (!name || !email || !password) return send(res, 400, "Name, email and password are required");
    if (password.length < 8) return send(res, 400, "Password must be at least 8 characters");
    if (await User.findOne({ email: email.toLowerCase() })) return send(res, 409, "Email is already registered");
    const verification = createVerificationToken();
    const user = await User.create({
      name, email, password, phone,
      verificationTokenHash: verification.hash,
      verificationTokenExpires: new Date(Date.now() + 24 * 60 * 60 * 1000)
    });
    await sendVerificationEmail(user, verification.raw);
    return send(res, 201, "User created successfully", user);
  } catch (error) { next(error); }
};

exports.readUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).select(safeUserFields);
    return send(res, 200, "User read successfully", user);
  } catch (error) { next(error); }
};

exports.updateUser = async (req, res, next) => {
  try {
    const updates = {};
    ["name", "phone"].forEach((key) => { if (req.body[key] !== undefined) updates[key] = req.body[key]; });
    const user = await User.findByIdAndUpdate(req.user._id, updates, { new: true, runValidators: true }).select(safeUserFields);
    return send(res, 200, "User updated successfully", user);
  } catch (error) { next(error); }
};

exports.deleteUser = async (req, res, next) => {
  try {
    await User.findByIdAndDelete(req.user._id);
    return send(res, 200, "User deleted successfully");
  } catch (error) { next(error); }
};

exports.getAllUsers = async (req, res, next) => {
  try {
    const users = await User.find().select(safeUserFields).sort({ createdAt: -1 });
    return send(res, 200, "All users fetched successfully", users);
  } catch (error) { next(error); }
};

exports.getUserById = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id).select(safeUserFields);
    if (!user) return send(res, 404, "User not found");
    return send(res, 200, "User fetched by ID", user);
  } catch (error) { next(error); }
};

exports.loginUser = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return send(res, 400, "Email and password are required");
    const user = await User.findOne({ email: email.toLowerCase() }).select("+password +tokenVersion");
    if (!user || !(await user.comparePassword(password))) return send(res, 401, "Invalid email or password");
    if (user.isBlocked) return send(res, 403, "Your account has been blocked");
    return send(res, 200, "User login successful", {
      token: generateToken(user),
      user: await User.findById(user._id).select(safeUserFields)
    });
  } catch (error) { next(error); }
};

exports.logoutUser = async (req, res, next) => {
  try {
    await User.findByIdAndUpdate(req.user._id, { $inc: { tokenVersion: 1 } });
    return send(res, 200, "User logout successful");
  } catch (error) { next(error); }
};

exports.changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) return send(res, 400, "Current and new passwords are required");
    if (newPassword.length < 8) return send(res, 400, "New password must be at least 8 characters");
    const user = await User.findById(req.user._id).select("+password +tokenVersion");
    if (!(await user.comparePassword(currentPassword))) return send(res, 400, "Current password is incorrect");
    user.password = newPassword;
    user.tokenVersion += 1;
    await user.save();
    return send(res, 200, "Password changed successfully");
  } catch (error) { next(error); }
};

exports.updateProfile = async (req, res, next) => {
  try {
    const updates = {};
    ["name", "phone"].forEach((key) => { if (req.body[key] !== undefined) updates[key] = req.body[key]; });
    const user = await User.findByIdAndUpdate(req.user._id, updates, { new: true, runValidators: true }).select(safeUserFields);
    return send(res, 200, "User profile updated successfully", user);
  } catch (error) { next(error); }
};

exports.makeAdmin = async (req, res, next) => {
  try {
    const user = await User.findByIdAndUpdate(req.params.id, { role: "admin" }, { new: true }).select(safeUserFields);
    if (!user) return send(res, 404, "User not found");
    return send(res, 200, "User made admin successfully", user);
  } catch (error) { next(error); }
};

exports.removeAdmin = async (req, res, next) => {
  try {
    const user = await User.findByIdAndUpdate(req.params.id, { role: "user" }, { new: true }).select(safeUserFields);
    if (!user) return send(res, 404, "User not found");
    return send(res, 200, "Admin role removed successfully", user);
  } catch (error) { next(error); }
};

exports.searchUsers = async (req, res, next) => {
  try {
    const q = String(req.query.q || "").trim();
    if (!q) return send(res, 400, "Search query q is required");
    const users = await User.find({
      $or: [{ name: { $regex: q, $options: "i" } }, { email: { $regex: q, $options: "i" } }]
    }).select(safeUserFields);
    return send(res, 200, "User search completed successfully", users);
  } catch (error) { next(error); }
};

exports.filterUsers = async (req, res, next) => {
  try {
    const query = {};
    if (["user", "admin"].includes(req.query.role)) query.role = req.query.role;
    if (["true", "false"].includes(req.query.isBlocked)) query.isBlocked = req.query.isBlocked === "true";
    if (["true", "false"].includes(req.query.isEmailVerified)) query.isEmailVerified = req.query.isEmailVerified === "true";
    const users = await User.find(query).select(safeUserFields);
    return send(res, 200, "User filter completed successfully", users);
  } catch (error) { next(error); }
};

exports.blockUser = async (req, res, next) => {
  try {
    if (String(req.params.id) === String(req.user._id)) return send(res, 400, "You cannot block your own account");
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { $set: { isBlocked: true }, $inc: { tokenVersion: 1 } },
      { new: true }
    ).select(safeUserFields);
    if (!user) return send(res, 404, "User not found");
    return send(res, 200, "User blocked successfully", user);
  } catch (error) { next(error); }
};

exports.unblockUser = async (req, res, next) => {
  try {
    const user = await User.findByIdAndUpdate(req.params.id, { isBlocked: false }, { new: true }).select(safeUserFields);
    if (!user) return send(res, 404, "User not found");
    return send(res, 200, "User unblocked successfully", user);
  } catch (error) { next(error); }
};

exports.verifyEmail = async (req, res, next) => {
  try {
    const { email, token } = req.body;
    if (!email || !token) return send(res, 400, "Email and verification token are required");
    const hash = crypto.createHash("sha256").update(token).digest("hex");
    const user = await User.findOne({
      email: email.toLowerCase(),
      verificationTokenHash: hash,
      verificationTokenExpires: { $gt: new Date() }
    }).select("+verificationTokenHash +verificationTokenExpires");
    if (!user) return send(res, 400, "Invalid or expired verification token");
    user.isEmailVerified = true;
    user.verificationTokenHash = undefined;
    user.verificationTokenExpires = undefined;
    await user.save();
    return send(res, 200, "Email verified successfully");
  } catch (error) { next(error); }
};

exports.resendVerification = async (req, res, next) => {
  try {
    const { email } = req.body;
    if (!email) return send(res, 400, "Email is required");
    const user = await User.findOne({ email: email.toLowerCase() }).select("+verificationTokenHash +verificationTokenExpires");
    if (!user) return send(res, 404, "User not found");
    if (user.isEmailVerified) return send(res, 400, "Email is already verified");
    const verification = createVerificationToken();
    user.verificationTokenHash = verification.hash;
    user.verificationTokenExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);
    await user.save();
    await sendVerificationEmail(user, verification.raw);
    return send(res, 200, "Verification email resent");
  } catch (error) { next(error); }
};

exports.uploadProfilePicture = async (req, res, next) => {
  try {
    if (!req.file) return send(res, 400, "Please upload a JPG, PNG or WEBP image");
    const profilePicture = `/uploads/profiles/${req.file.filename}`;
    const user = await User.findByIdAndUpdate(req.user._id, { profilePicture }, { new: true }).select(safeUserFields);
    return send(res, 200, "Profile picture uploaded successfully", user);
  } catch (error) { next(error); }
};

exports.deleteAccount = async (req, res, next) => {
  try {
    const user = await User.findByIdAndDelete(req.user._id);
    if (user && user.profilePicture) {
      const filePath = path.join(__dirname, "..", user.profilePicture.replace(/^\/+/, ""));
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    }
    return send(res, 200, "Account deleted successfully");
  } catch (error) { next(error); }
};


// Assignment CRUD: update a user's name by MongoDB document ID.
exports.updateUserById = async (req, res, next) => {
  try {
    const { name } = req.body;
    if (typeof name !== "string" || !name.trim()) {
      return send(res, 400, "A non-empty name is required");
    }
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { name: name.trim() },
      { new: true, runValidators: true }
    ).select(safeUserFields);
    if (!user) return send(res, 404, "User not found");
    return send(res, 200, "User name updated successfully", user);
  } catch (error) {
    if (error.name === "CastError") return send(res, 400, "Invalid user ID");
    next(error);
  }
};

// Assignment CRUD: delete a user by MongoDB document ID.
exports.deleteUserById = async (req, res, next) => {
  try {
    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) return send(res, 404, "User not found");
    return send(res, 200, "User deleted successfully");
  } catch (error) {
    if (error.name === "CastError") return send(res, 400, "Invalid user ID");
    next(error);
  }
};
