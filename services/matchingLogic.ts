import { Dataset, MatchOperator, MatchRule, MatchResult, RowData } from '../types';

export const generateUniqueIds = (data: RowData[]): RowData[] => {
  return data.map((row) => ({
    ...row,
    _auto_id: crypto.randomUUID().split('-')[0].toUpperCase(),
  }));
};

export const removeCommonDuplicates = (
  t1: RowData[], 
  t2: RowData[]
): { t1: RowData[]; t2: RowData[]; removedCount: number } => {
  // Create signatures for rows to compare equality
  const createSignature = (row: RowData) => JSON.stringify(Object.values(row).sort());
  
  const t2Signatures = new Set(t2.map(createSignature));
  const commonSignatures = new Set<string>();

  // Find intersection
  t1.forEach(row => {
    const sig = createSignature(row);
    if (t2Signatures.has(sig)) {
      commonSignatures.add(sig);
    }
  });

  const newT1 = t1.filter(row => !commonSignatures.has(createSignature(row)));
  const newT2 = t2.filter(row => !commonSignatures.has(createSignature(row)));

  return {
    t1: newT1,
    t2: newT2,
    removedCount: (t1.length - newT1.length) + (t2.length - newT2.length)
  };
};

const checkCondition = (val1: any, val2: any, operator: MatchOperator): boolean => {
  const s1 = String(val1 || '').toLowerCase().trim();
  const s2 = String(val2 || '').toLowerCase().trim();

  switch (operator) {
    case MatchOperator.EQUALS:
      return s1 === s2;
    case MatchOperator.CONTAINS:
      return s1.includes(s2); // T1 col contains T2 col
    case MatchOperator.IS_CONTAINED_IN:
      return s2.includes(s1); // T1 col is inside T2 col
    case MatchOperator.STARTS_WITH:
      return s1.startsWith(s2);
    case MatchOperator.ENDS_WITH:
      return s1.endsWith(s2);
    default:
      return false;
  }
};

export const runMatchingProcess = (
  dataset1: Dataset,
  dataset2: Dataset,
  rules: MatchRule[]
): MatchResult => {
  if (!dataset1.idColumn || !dataset2.idColumn) {
    throw new Error("ID Columns must be selected before matching.");
  }

  const idCol1 = dataset1.idColumn;
  const idCol2 = dataset2.idColumn;
  
  // Track used IDs from Table 2 to ensure One-to-One mapping
  const usedT2Ids = new Set<string | number>();
  
  // Prepare T2 lookup optimization could happen here, but given dynamic rules (contains), 
  // we often need iteration unless we strictly use EQUALS. 
  // For simplicity and rule flexibility (AND logic), we iterate.
  
  const matches = new Map<string, string>(); // Map T1 ID -> T2 ID

  // Iterate Table 1 to find matches in Table 2
  const processedT1 = dataset1.data.map((row1) => {
    const row1Id = row1[idCol1];
    
    // Find a candidate in T2 that hasn't been used yet
    const matchRow2 = dataset2.data.find((row2) => {
      const row2Id = row2[idCol2];
      
      // Skip if already matched
      if (usedT2Ids.has(row2Id)) return false;

      // Check ALL rules (AND logic)
      const allRulesPass = rules.every((rule) => {
        return checkCondition(row1[rule.col1], row2[rule.col2], rule.operator);
      });

      return allRulesPass;
    });

    if (matchRow2) {
      const row2Id = matchRow2[idCol2];
      usedT2Ids.add(row2Id);
      matches.set(String(row1Id), String(row2Id));
      
      return {
        ...row1,
        match: true,
        matched_id: row2Id
      };
    } else {
      return {
        ...row1,
        match: false,
        matched_id: null
      };
    }
  });

  // Update Table 2 to reflect matches (reverse lookup)
  const processedT2 = dataset2.data.map((row2) => {
    const row2Id = String(row2[idCol2]);
    const isMatched = usedT2Ids.has(row2Id) || usedT2Ids.has(Number(row2Id));
    
    // Find who matched it (inefficient O(N), but acceptable for client-side < 10k rows usually)
    // Optimization: Create a reverse map if needed.
    let matchedIdT1 = null;
    if (isMatched) {
        for (const [key, val] of matches.entries()) {
            if (val === row2Id) {
                matchedIdT1 = key;
                break;
            }
        }
    }

    return {
      ...row2,
      match: isMatched,
      matched_id: matchedIdT1
    };
  });

  return {
    t1Data: processedT1,
    t2Data: processedT2,
    metrics: {
      totalRows: processedT1.length,
      matchedRows: matches.size,
      unmatchedRows: processedT1.length - matches.size
    }
  };
};