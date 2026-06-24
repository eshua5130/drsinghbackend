import { Router } from "express";
import { protect } from "../middleware/auth";
import { getMyPayments, requestRefund } from "../controllers/paymentController";

const router = Router();

router.use(protect);

router.get("/my-payments", getMyPayments);
router.post("/:id/refund-request", requestRefund);

export default router;
