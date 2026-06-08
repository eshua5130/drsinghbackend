"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_1 = require("../middleware/auth");
const certificateController_1 = require("../controllers/admin/certificateController");
const router = (0, express_1.Router)();
router.use(auth_1.protect, (0, auth_1.requireRole)("admin"));
router.get("/", certificateController_1.getAdminCertificates);
router.post("/issue", certificateController_1.issueCertificate);
router.delete("/:id", certificateController_1.revokeCertificate);
exports.default = router;
//# sourceMappingURL=certificateRoutes.js.map