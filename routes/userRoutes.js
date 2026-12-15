const express = require("express");
const rateLimit = require("express-rate-limit");
const userController = require("../controllers/userController");
const { protect } = require("../middleware/authMiddleware");
const { adminOnly } = require("../middleware/adminMiddleware");
const upload = require("../middleware/uploadMiddleware");

const router = express.Router();
const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: "draft-7", legacyHeaders: false });

// Assignment endpoints (mounted at /api)
router.post("/register", userController.createUser);
router.post("/login", loginLimiter, userController.loginUser);
router.get("/profile", protect, userController.readUser);
router.get("/users", userController.getAllUsers);
router.get("/users/:id", userController.getUserById);
router.put("/users/:id", userController.updateUserById);
router.delete("/users/:id", userController.deleteUserById);

// Original extended user-management endpoints (mounted at /api/users)
router.post("/create-user", userController.createUser);
router.get("/read-user", protect, userController.readUser);
router.put("/update-user", protect, userController.updateUser);
router.delete("/delete-user", protect, userController.deleteUser);
router.get("/all-users", protect, adminOnly, userController.getAllUsers);
router.get("/user/:id", protect, userController.getUserById);
router.post("/logout", protect, userController.logoutUser);
router.put("/change-password", protect, userController.changePassword);
router.put("/update-profile", protect, userController.updateProfile);
router.put("/make-admin/:id", protect, adminOnly, userController.makeAdmin);
router.put("/remove-admin/:id", protect, adminOnly, userController.removeAdmin);
router.get("/search", protect, adminOnly, userController.searchUsers);
router.get("/filter", protect, adminOnly, userController.filterUsers);
router.patch("/block-user/:id", protect, adminOnly, userController.blockUser);
router.patch("/unblock-user/:id", protect, adminOnly, userController.unblockUser);
router.post("/verify-email", userController.verifyEmail);
router.post("/resend-verification", userController.resendVerification);
router.post("/upload-profile-picture", protect, upload.single("profilePicture"), userController.uploadProfilePicture);
router.delete("/delete-account", protect, userController.deleteAccount);

module.exports = router;
