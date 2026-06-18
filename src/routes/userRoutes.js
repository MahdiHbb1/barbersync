import { authRequired } from "../middleware/authMiddleware.js";
import {
  updateMyProfile,
  changeMyPassword,
} from "../controllers/userController.js";

const registerUserRoutes = (app) => {
  app.patch("/api/users/me", authRequired, updateMyProfile);
  app.patch("/api/users/me/password", authRequired, changeMyPassword);
};

export { registerUserRoutes };
