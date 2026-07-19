import "dotenv/config";
import express, { Response, Request } from "express";
import apiRouter from "./routes";

const app = express();
const port = process.env.PORT || 3000;

app.use(express.json());

app.use("/api", apiRouter);

app.get("/", (req: Request, res: Response) => {
  res.json({ message: "Бэкенд на Express + TS успешно запущен!" });
});

app.listen(port, () => {
  console.log("Server started on port " + port);
});
