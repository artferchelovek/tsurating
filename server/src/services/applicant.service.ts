import prisma from "../prisma";
import { ExcelParser } from "../utils/xlsx.utils.sheet_to_json";
import { Role } from "../generated/prisma/enums";
import { createMultiLevelSorter, SortRule } from "../utils/sorter";
import { ColumnSetting } from "../generated/prisma/client";

export class ApplicantService {
  static async createApplicant(applicantData: Record<string, any>) {
    return await prisma.applicant.create({
      data: {
        data: applicantData,
      },
    });
  }

  static async getAllApplicants(role: Role) {
    const [columns, applicants, settings] = await prisma.$transaction([
      prisma.columnSetting.findMany(),
      prisma.applicant.findMany(),
      prisma.systemSetting.findUnique({ where: { id: "global_config" } }),
    ]);

    const sortRules = (settings?.sortRules as unknown as SortRule[]) || [
      { key: "fio", direction: "asc" },
    ];

    const forbiddenKeys = new Set<string>();
    columns.forEach((column) => {
      if (column.visibility) {
        const allowedRoles = column.visibility.split(",").map((r) => r.trim());

        if (!allowedRoles.includes(role)) {
          forbiddenKeys.add(column.key);
        }
      }
    });

    const filteredData = applicants.map((applicant) => {
      const studentData = applicant.data as Record<string, string | number>;

      const filteredData: Record<string, string | number> = {};

      Object.keys(studentData).forEach((key) => {
        if (!forbiddenKeys.has(key)) {
          filteredData[key] = studentData[key];
        }
      });

      return {
        ...applicant,
        data: filteredData,
      };
    });

    filteredData.sort(createMultiLevelSorter(sortRules));
    return filteredData;
  }

  static async importFromExcel(fileBuffer: Buffer, competitionType: string) {
    const columns = await prisma.columnSetting.findMany({
      where: { mapping1c: { not: null } },
    });

    const validMappings = columns.map((c) => ({
      key: c.key,
      mapping1c: c.mapping1c!,
    }));

    const parsedRows = ExcelParser.parse(fileBuffer, validMappings);

    const existingApplicants = await prisma.applicant.findMany();
    const existingMap = new Map<string, (typeof existingApplicants)[0]>();

    existingApplicants.forEach((applicant) => {
      const applicantData = applicant.data as Record<string, string | number>;

      if (
        applicantData &&
        applicantData.fio &&
        typeof applicantData.fio === "string"
      ) {
        existingMap.set(applicantData.fio.trim().toLowerCase(), applicant);
      }
    });

    const toCreate: { data: any }[] = [];
    let updatedCounts = 0;

    const allowedKeys = new Set(columns.map((col) => col.key));

    for (const newRow of parsedRows) {
      if (!newRow.fio) continue;

      const rawRowData = newRow as Record<string, string | number>;
      if (!rawRowData.fio) continue;

      const newRowData: Record<string, string | number> = {};
      Object.keys(rawRowData).forEach((key) => {
        if (allowedKeys.has(key)) {
          newRowData[key] = rawRowData[key];
        }
      });

      let finalCompetitionType = competitionType;

      const hasBvi = rawRowData.bvi && String(rawRowData.bvi).trim() !== "";

      if (hasBvi) {
        if (competitionType === "Общий конкурс") {
          finalCompetitionType = "БВИ";
        } else if (
          competitionType === "Особая квота" ||
          competitionType === "ОК"
        ) {
          finalCompetitionType = "ОК_БВИ";
        } else if (
          competitionType === "Особое право" ||
          competitionType === "ОП"
        ) {
          finalCompetitionType = "ОП_БВИ";
        } else {
          const abbr = competitionType
            .split(" ")
            .map((word) => word[0]?.toUpperCase())
            .join("");
          finalCompetitionType = `${abbr}_БВИ`;
        }
      }

      const fioKey = newRow.fio.trim().toLowerCase();
      const existingApplicant = existingMap.get(fioKey);

      newRowData["competition_type"] = finalCompetitionType;

      if (finalCompetitionType.includes("БВИ")) {
        columns.forEach((col) => {
          if (col.minScore !== null && col.minScore !== undefined) {
            const currentScore = rawRowData[col.key];
            if (
              !currentScore ||
              Number(currentScore) === 0 ||
              String(currentScore).trim() === ""
            ) {
              newRowData[col.key] = 100;
            }
          }
        });

        if (allowedKeys.has("score")) {
          const examColumnsCount =
            columns.filter((col) => col.minScore !== null).length || 3;
          newRowData["score"] = examColumnsCount * 100;
        }
      }

      const fullDataForCheck = existingApplicant
        ? {
            ...(existingApplicant.data as Record<string, string | number>),
            ...newRowData,
          }
        : newRowData;

      newRowData["is_failed_threshold"] = this.checkThresholds(
        fullDataForCheck,
        columns,
      );

      if (existingApplicant) {
        const currentData = existingApplicant.data as Record<string, any>;

        const cleanedCurrentData = { ...currentData };

        columns.forEach((col) => {
          if (col.mapping1c && cleanedCurrentData[col.mapping1c]) {
            delete cleanedCurrentData[col.mapping1c];
          }
        });

        const hasChanges = Object.keys(newRowData).some(
          (key) => String(newRowData[key]) !== String(cleanedCurrentData[key]),
        );

        if (hasChanges) {
          const updatedData = { ...cleanedCurrentData, ...newRowData };

          await prisma.applicant.update({
            where: { id: existingApplicant.id },
            data: { data: updatedData },
          });
          updatedCounts++;
        }
      } else {
        toCreate.push({ data: newRowData });
      }
    }

    if (toCreate.length > 0) {
      await prisma.applicant.createMany({ data: toCreate });
    }

    return {
      created: toCreate.length,
      updated: updatedCounts,
    };
  }

  static async updateApplicantData(
    id: string,
    fieldsToUpdate: Record<string, any>,
  ) {
    const applicant = await prisma.applicant.findUnique({
      where: { id },
      select: { data: true },
    });

    if (!applicant) {
      throw new Error("Абитуриент не найден");
    }

    const currentData = applicant.data as Record<string, string | number>;

    const updatedData = {
      ...currentData,
      ...fieldsToUpdate,
    };

    return await prisma.applicant.update({
      where: { id },
      data: { data: updatedData },
    });
  }

  static async clearAllApplicants() {
    return await prisma.applicant.deleteMany();
  }

  static async updateSortRules(rules: SortRule[]) {
    return await prisma.systemSetting.upsert({
      where: { id: "global_config" },
      update: { sortRules: rules as any },
      create: { id: "global_config", sortRules: rules as any },
    });
  }

  private static checkThresholds(
    studentData: Record<string, string | number>,
    columns: ColumnSetting[],
  ): number {
    const thresholdColumns = columns.filter(
      (col) => col.minScore !== null && col.minScore !== undefined,
    );

    for (const col of thresholdColumns) {
      const studentScore = Number(studentData[col.key]);

      if (!isNaN(studentScore) && col.minScore && studentScore < col.minScore) {
        return 1;
      }
    }

    return 0;
  }
}
