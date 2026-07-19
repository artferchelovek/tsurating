import { Request, Response } from "express";
import { ApplicantService } from "../services/applicant.service";
import { AuthenticatedRequest } from "../middlewares/auth.middleware";
import { Role } from "../generated/prisma/enums";

export class ApplicantController {
  static async create(req: Request, res: Response) {
    try {
      const { data } = req.body;

      if (!data || typeof data !== "object") {
        res.status(400).json({ error: "Поле data обязательно" });
        return;
      }

      const newApplicant = await ApplicantService.createApplicant(data);
      res.status(201).json(newApplicant);
    } catch (error) {
      console.error("Ошибка в ApplicantController.create:", error);
      res.status(500).json({ error: "Внутренняя ошибка сервера" });
    }
  }

  static async getAll(req: AuthenticatedRequest, res: Response) {
    try {
      const role = req.user?.role || Role.VIEWER;
      const applicants = await ApplicantService.getAllApplicants(role);
      res.status(201).json(applicants);
    } catch (error) {
      console.error("Ошибка в ApplicantController.getAllApplicants:", error);
      res
        .status(500)
        .json({ error: "Не удалось получить список абитуриентов" });
    }
  }

  static async import(req: Request, res: Response) {
    try {
      if (!req.file) {
        res.status(400).json({ error: "Необходимо добавить файл" });
        return;
      }

      let { competitionType } = req.body;

      if (!competitionType) {
        competitionType = "Общий конкурс";
      }

      const result = await ApplicantService.importFromExcel(
        req.file.buffer,
        competitionType,
      );

      res.status(200).json({
        message: "Импорт завершён",
        stats: {
          created: result.created,
          updated: result.updated,
          total: result.created + result.updated,
        },
      });
    } catch (error) {
      console.error("Ошибка импорта:", error);
      res.status(500).json({ error: "Ошибка при обработке файла" });
    }
  }

  static async updateFields(req: Request, res: Response) {
    try {
      const { id } = req.params as { id: string };
      const { fields } = req.body;

      if (!id || !fields || typeof fields !== "object") {
        res.status(400).json({
          error:
            "Неверные параметры запроса или отсутствуют поля для обновления",
        });
        return;
      }

      const updatedApplicant = await ApplicantService.updateApplicantData(
        id,
        fields,
      );

      res.status(200).json({
        message: "Данные абитуриента успешно обновлены",
        applicant: updatedApplicant,
      });
    } catch (e) {
      console.log(e);
    }
  }

  static async clearAll(req: Request, res: Response): Promise<void> {
    try {
      const result = await ApplicantService.clearAllApplicants();

      res.status(200).json({
        message: "Таблица абитуриентов успешно очищена",
        count: result.count,
      });
    } catch (error) {
      console.error("Ошибка при очистке таблицы:", error);
      res.status(500).json({ error: "Внутренняя ошибка сервера" });
    }
  }

  static async updateSort(req: Request, res: Response): Promise<void> {
    try {
      const { rules } = req.body;

      if (!Array.isArray(rules)) {
        res
          .status(400)
          .json({ error: "Правила сортировки должны быть массивом" });
        return;
      }

      await ApplicantService.updateSortRules(rules);
      res
        .status(200)
        .json({ success: "Глобальные правила сортировки обновлены" });
    } catch (error) {
      res.status(500).json({ error: "Не удалось сохранить настройки" });
    }
  }
}
