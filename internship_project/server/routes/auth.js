import express from "express";
import { login, updateprofile, getUsers } from "../controllers/auth.js";
const routes = express.Router();

routes.post("/login", login);
routes.get("/all", getUsers);
routes.patch("/update/:id", updateprofile);
export default routes;
