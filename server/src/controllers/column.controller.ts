import { Request, Response } from "express";
import { ColumnService } from "../services/column.service";

export class ColumnController {
  static async create(req: Request, res: Response) {
    try {
      const { key, label, type, mapping1c, visibility } = req.body;

      if (!key || !label || !type || !visibility) {
        res.status(400).json({ error: "Заполнены не все обязательные поля" });
        return;
      }

      const newColumn = await ColumnService.createColumn({
        key,
        label,
        type,
        visibility,
        mapping1c,
      });

      res.status(201).json(newColumn);
    } catch (error) {
      console.error("Ошибка в ColumnController.create:", error);

      if (error.code === "P2002") {
        res.status(400).json({ error: `Колонка с ключом уже существует` });
        return;
      }

      res.status(500).json({ error: "Внутренняя ошибка сервера" });
    }
  }

  static async getAll(req: Request, res: Response) {
    try {
      const columns = await ColumnService.getAllColumns();
      res.status(200).json(columns);
    } catch (error) {
      res.status(500).json({ error: "Не удалось получить колонки" });
    }
  }

  static async update(req: Request, res: Response): Promise<void> {
    try {
      const { key, label, type, visibility, mapping1c } = req.body;
      const { id } = req.params as { id: string };

      if (!key || !id) {
        res.status(400).json({ error: "Не заполнены обязательные поля" });
        return;
      }

      await ColumnService.updateColumn(id, {
        key,
        label,
        type,
        visibility,
        mapping1c,
      });

      res.status(200).json({ success: "Колонка успешно обновлена" });
    } catch (error) {
      console.error("Не удалось обновить колонку", error);
      res.status(500).json({ error: "Внутренняя ошибка сервера" });
    }
  }

  static async delete(req: Request, res: Response): Promise<void> {
    try {
      const { key } = req.body;
      const { id } = req.params as { id: string };

      if (!id || !key) {
        res.status(400).json({ error: "Необходимо указать id и key" });
        return;
      }

      await ColumnService.deleteColumn(id, key);
      res.status(200).json({ success: "Успешно удалена колонка" });
    } catch (error) {
      console.error("Не удалось удалить колонку", error);
      res.status(500).json({ error: "Внутренняя ошибка сервера" });
    }
  }
}
