import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import categoriesRouter from "./categories";
import productsRouter from "./products";
import stockRouter from "./stock";
import salesRouter from "./sales";
import suppliersRouter from "./suppliers";
import purchaseOrdersRouter from "./purchase_orders";
import customersRouter from "./customers";
import usersRouter from "./users";
import dashboardRouter from "./dashboard";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(categoriesRouter);
router.use(productsRouter);
router.use(stockRouter);
router.use(salesRouter);
router.use(suppliersRouter);
router.use(purchaseOrdersRouter);
router.use(customersRouter);
router.use(usersRouter);
router.use(dashboardRouter);

export default router;
