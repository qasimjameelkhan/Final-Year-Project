const fs = require("fs");
const errorHandler = require("../utils/errorHandler.js");
const catchAsyncError = require("../middleware/catchAsyncError.js");
const { getCertificate, verifyImageFile, registerArtOnChain, isEnabled } = require("../utils/blockchain.js");

// GET /api/v1/arts/certificate/:id  (public)
const getArtCertificate = catchAsyncError(async (req, res, next) => {
  try {
    const certificate = await getCertificate(parseInt(req.params.id));
    if (!certificate) return next(new errorHandler("Art not found", 404));
    res.status(200).json({ success: true, enabled: isEnabled(), certificate });
  } catch (error) {
    return next(new errorHandler(error.message, 500));
  }
});

// POST /api/v1/arts/verify  (public, multipart field "file")
const verifyArtwork = catchAsyncError(async (req, res, next) => {
  if (!req.file) return next(new errorHandler("Please upload an image", 400));
  try {
    const result = await verifyImageFile(req.file.path);
    res.status(200).json({ success: true, ...result });
  } catch (error) {
    return next(new errorHandler(error.message, 500));
  } finally {
    fs.unlink(req.file.path, () => {});
  }
});

// POST /api/v1/admin/arts/:id/register-chain  (admin; retry a failed registration)
const retryRegistration = catchAsyncError(async (req, res, next) => {
  if (req.user.type !== "ADMIN") return next(new errorHandler("Admins only", 403));
  try {
    const art = await registerArtOnChain(parseInt(req.params.id));
    res.status(200).json({ success: !!art, art });
  } catch (error) {
    return next(new errorHandler(error.message, 500));
  }
});

module.exports = { getArtCertificate, verifyArtwork, retryRegistration };
