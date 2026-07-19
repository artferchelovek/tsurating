import xlsx from "xlsx";

interface ColumnMapping {
  key: string;
  mapping1c: string;
}

export class ExcelParser {
  static parse(fileBuffer: Buffer, mappings: ColumnMapping[]) {
    const workbook = xlsx.read(fileBuffer, { type: "buffer" });
    const sheetname = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetname];

    const rawData = xlsx.utils.sheet_to_json<Record<string, string | number>>(
      worksheet,
      {
        range: 13,
      },
    );

    const mappingMap = new Map<string, string>();
    mappings.forEach((mapping) => {
      if (mapping.mapping1c) {
        const cleanKey = mapping.mapping1c
          .replace(/\s+/g, " ")
          .trim()
          .toLowerCase();
        mappingMap.set(cleanKey, mapping.key);
      }
    });

    return rawData.map((row) => {
      const mappedData: Record<string, string | number> = {};

      Object.keys(row).forEach((excelHeader) => {
        const cleanHeader = excelHeader
          .replace(/\s+/g, " ")
          .trim()
          .toLowerCase();

        if (mappingMap.has(cleanHeader)) {
          const key = mappingMap.get(cleanHeader)!;
          mappedData[key] = row[excelHeader];
        } else {
          mappedData[excelHeader] = row[excelHeader];
        }
      });

      return mappedData;
    });
  }
}
