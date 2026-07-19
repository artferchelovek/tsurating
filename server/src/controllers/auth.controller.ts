import { Request, Response } from "express";
import { AuthService } from "../services/auth.service";

export class AuthController {
  static async register(req: Request, res: Response) {
    try {
      const { email, password, role, fio } = req.body;
      if (!email || !password || !role || !fio) {
        res.status(400).json({ error: "Необходимо заполнить все поля" });
        return;
      }

      const user = await AuthService.register({ email, password, role, fio });
      res.status(201).json(user);
    } catch (error) {
      res.status(400).json({ error: `Ошибка регистрации ${error.message}` });
    }
  }

  static async login(req: Request, res: Response) {
    try {
      const { email, password } = req.body;
      if (!email || !password) {
        res
          .status(400)
          .json({ error: "Необходимо ввести имя пользователя или пароль" });
        return;
      }

      const user = await AuthService.login(email, password);
      res.status(200).json(user);
    } catch (error) {
      res.status(401).json({ error: error.message });
    }
  }
}
