import { Role } from "../generated/prisma/enums";
import prisma from "../prisma";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET || "super-secret-token";

export class AuthService {
  static async register({
    email,
    password,
    fio,
    role,
  }: {
    email: string;
    password: string;
    fio: string;
    role: Role;
  }) {
    const candidate = await prisma.user.findUnique({ where: { email } });

    if (candidate) {
      throw new Error("Пользователь уже существует");
    }

    const hashPassword = bcrypt.hashSync(password, 10);

    const user = await prisma.user.create({
      data: { email, password: hashPassword, fio, role: role || "VIEWER" },
    });

    const { password: _, ...userWithoutPassword } = user;
    return userWithoutPassword;
  }

  static async login(email: string, password: string) {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      throw new Error("Неправильный email или пароль");
    }

    const isPasswordVaild = bcrypt.compare(password, user.password);
    if (!isPasswordVaild) {
      throw new Error("Неправильный email или пароль");
    }

    const token = jwt.sign({ id: user.id, role: user.role }, JWT_SECRET, {
      expiresIn: "36h",
    });

    return {
      token,
      user: {
        id: user.id,
        role: user.role,
        fio: user.fio,
      },
    };
  }
}
