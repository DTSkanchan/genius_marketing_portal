import { Router, type IRouter } from "express";
import healthRouter from "./health";
import publicRouter from "./public";
import conversionsRouter from "./conversions";

const router: IRouter = Router();

router.use(healthRouter);
router.use(publicRouter);
router.use(conversionsRouter);

export default router;
