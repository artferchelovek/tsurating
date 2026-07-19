import { Router } from "express";
import multer from "multer";
import { ApplicantController } from "../controllers/applicant.controller";
import { protect, restrictTo } from "../middlewares/auth.middleware";

const router = Router();

const upload = multer({ storage: multer.memoryStorage() });

router.post("/", ApplicantController.create);

router.get("/", ApplicantController.getAll);

router.post(
  "/import",
  protect,
  restrictTo("ADMIN"),
  upload.single("file"),
  ApplicantController.import,
);

router.patch(
  "/:id/fields",
  protect,
  restrictTo("ADMIN"),
  ApplicantController.updateFields,
);

router.delete("/", protect, restrictTo("ADMIN"), ApplicantController.clearAll);

router.put(
  "/sort",
  protect,
  restrictTo("ADMIN"),
  ApplicantController.updateSort,
);

export default router;
