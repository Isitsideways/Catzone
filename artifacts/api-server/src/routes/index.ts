import { Router, type IRouter } from "express";
import healthRouter from "./health";
import usersRouter from "./users";
import photosRouter from "./photos";

const router: IRouter = Router();

router.use(healthRouter);
router.use(usersRouter);
router.use(photosRouter);

export default router;
