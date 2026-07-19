import { Router } from "express";
import columnRoutes from "./column.routes";
import applicantRoutes from "./applicant.routes";
import authRoutes from "./auth.routes";

const apiRouter = Router();

apiRouter.use("/columns", columnRoutes);
apiRouter.use("/applicants", applicantRoutes);
apiRouter.use("/auth", authRoutes);

export default apiRouter;
