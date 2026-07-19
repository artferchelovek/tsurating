import { Router } from "express";
import { ColumnController } from "../controllers/column.controller";
import { protect, restrictTo } from "../middlewares/auth.middleware";

const router = Router();

router.get("/", ColumnController.getAll);

router.use(protect);

router.post("/", restrictTo("ADMIN"), ColumnController.create);

router.put("/:id", restrictTo("ADMIN"), ColumnController.update);

router.delete("/:id", restrictTo("ADMIN"), ColumnController.delete);

export default router;
