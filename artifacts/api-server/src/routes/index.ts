import { Router, type IRouter } from "express";
import { createGateway } from "./gateway";
import { createAdminAdapter } from "../admin";

const router: IRouter = Router();

router.use(createGateway(createAdminAdapter()));

export default router;
