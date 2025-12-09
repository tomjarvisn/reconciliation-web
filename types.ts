export type RowData = Record<string, any>;

export interface Dataset {
  name: string;
  data: RowData[];
  columns: string[];
  idColumn: string | null;
}

export enum MatchOperator {
  EQUALS = 'equals',
  CONTAINS = 'contains',
  STARTS_WITH = 'starts_with',
  ENDS_WITH = 'ends_with',
  // Specific requested logic: "Col A (T1) contained in Col B (T2)"
  IS_CONTAINED_IN = 'is_contained_in' 
}

export interface MatchRule {
  id: string;
  col1: string;
  col2: string;
  operator: MatchOperator;
}

export interface MatchResult {
  t1Data: RowData[];
  t2Data: RowData[];
  metrics: {
    totalRows: number;
    matchedRows: number;
    unmatchedRows: number;
  };
}

export enum AppStep {
  UPLOAD = 0,
  ID_SELECTION = 1,
  CLEANING = 2,
  RULES = 3,
  RESULTS = 4,
}