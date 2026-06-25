"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_1 = require("../middleware/auth");
const paymentController_1 = require("../controllers/paymentController");
const router = (0, express_1.Router)();
router.use(auth_1.protect);
router.get("/my-payments", paymentController_1.getMyPayments);
router.post("/:id/refund-request", paymentController_1.requestRefund);
exports.default = router;
//# sourceMappingURL=paymentRoutes.js.map