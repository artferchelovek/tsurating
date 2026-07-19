export interface SortRule {
  key: string;
  direction: "asc" | "desc";
}

interface ItemWithData {
  data: Record<string, string | number>;
}

const getCompetitionWeight = (value: any): number => {
  const str = value ? String(value).trim() : "";

  if (str === "БВИ") return 4;
  if (str === "ОК_БВИ" || str === "ОП_БВИ") return 3;

  if (
    str === "ОК" ||
    str === "ОП" ||
    str === "Особая квота" ||
    str === "Особое право"
  ) {
    return 2;
  }

  return 1;
};

export const createMultiLevelSorter = (sortRules: SortRule[]) => {
  return (a: ItemWithData, b: ItemWithData): number => {
    for (const rule of sortRules) {
      const failedA = a.data["is_failed_threshold"] === 1 ? 1 : 0;
      const failedB = b.data["is_failed_threshold"] === 1 ? 1 : 0;

      if (failedA !== failedB) {
        return failedA - failedB;
      }

      let valA = a.data[rule.key];
      let valB = b.data[rule.key];

      if (rule.key === "competition_type") {
        const weightA = getCompetitionWeight(valA);
        const weightB = getCompetitionWeight(valB);

        if (weightA !== weightB) {
          return rule.direction === "desc"
            ? weightB - weightA
            : weightA - weightB;
        }
        continue;
      }

      const isAgreeA =
        valA === "✓" || valA === "1" || String(valA).length > 0 ? 1 : 0;
      const isAgreeB =
        valB === "✓" || valB === "1" || String(valB).length > 0 ? 1 : 0;

      if ((valA === "✓" || valA === "") && (valB === "✓" || valB === "")) {
        if (isAgreeA !== isAgreeB) {
          return rule.direction === "desc"
            ? isAgreeB - isAgreeA
            : isAgreeA - isAgreeB;
        }
        continue;
      }

      const numA = Number(valA);
      const numB = Number(valB);
      if (!isNaN(numA) && !isNaN(numB) && valA !== "" && valB !== "") {
        valA = numA;
        valB = numB;
      } else {
        valA = valA ? String(valA).toLowerCase() : "";
        valB = valB ? String(valB).toLowerCase() : "";
      }

      if (valA < valB) return rule.direction === "asc" ? -1 : 1;
      if (valA > valB) return rule.direction === "asc" ? 1 : -1;
    }

    return 0;
  };
};
