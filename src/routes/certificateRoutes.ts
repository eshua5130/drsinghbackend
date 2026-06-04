import { Router } from "express";
import { protect, requireRole } from "../middleware/auth";
import {
  getAdminCertificates,
  issueCertificate,
  revokeCertificate,
} from "../controllers/admin/certificateController";

const router = Router();

router.use(protect, requireRole("admin"));

router.get("/",           getAdminCertificates);
router.post("/issue",     issueCertificate);
router.delete("/:id",     revokeCertificate);

export default router;
