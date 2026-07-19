import prisma from "../prisma";

interface ColorRule {
  value: string;
  color: string;
}

interface CreateColumnInput {
  key: string;
  label: string;
  type: string;
  visibility: string;
  mapping1c?: string;
  minScore?: number;
  colorRules?: ColorRule[];
}

interface UpdateColumnInput {
  key: string;
  label?: string;
  type?: string;
  visibility?: string;
  mapping1c?: string;
  minScore?: number | null;
  colorRules?: ColorRule[];
}

export class ColumnService {
  static async createColumn(data: CreateColumnInput) {
    return await prisma.columnSetting.create({
      data: {
        key: data.key,
        type: data.type,
        label: data.label,
        visibility: data.visibility,
        mapping1c: data.mapping1c,
        minScore: data.minScore ?? null,
        colorRules: data.colorRules ? (data.colorRules as any) : [],
      },
    });
  }

  static async getAllColumns() {
    return await prisma.columnSetting.findMany({
      orderBy: { createdAt: "asc" },
    });
  }

  static async updateColumn(id: string, updateData: UpdateColumnInput) {
    const oldColumn = await prisma.columnSetting.findUnique({
      where: { id },
      select: { key: true },
    });

    if (!oldColumn) {
      throw new Error("Колонка не найдена");
    }

    await prisma.columnSetting.update({
      where: { id },
      data: {
        key: updateData.key,
        label: updateData.label,
        type: updateData.type,
        visibility: updateData.visibility,
        mapping1c: updateData.mapping1c,
        minScore: updateData.minScore,
        colorRules: updateData.colorRules
          ? (updateData.colorRules as any)
          : undefined,
      },
    });

    if (oldColumn.key !== updateData.key) {
      await prisma.$executeRawUnsafe(`
        UPDATE "Applicant"
        SET "data" = ("data" - '${oldColumn.key}') || jsonb_build_object('${updateData.key}', "data" -> '${oldColumn.key}')
        WHERE "data" ? '${oldColumn.key}';
      `);
    }
  }

  static async deleteColumn(id: string, keyToDelete: string) {
    await prisma.columnSetting.delete({
      where: { id },
    });

    await prisma.$executeRawUnsafe(`
      UPDATE "Applicant"
      SET "data" = "data" - '${keyToDelete}'
      WHERE "data" ? '${keyToDelete}';
    `);

    return { success: true };
  }
}
