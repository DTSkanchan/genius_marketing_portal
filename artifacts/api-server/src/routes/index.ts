import { Router, type IRouter } from "express";
import healthRouter from "./health";
import publicRouter from "./public";
import conversionsRouter from "./conversions";
import portalRouter from "./portal";

const router: IRouter = Router();

router.use(healthRouter);
router.use(publicRouter);
router.use(conversionsRouter);
router.use(portalRouter);

export default router;
