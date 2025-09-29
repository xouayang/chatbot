// config.js (ESM version)

export const SUPPORTED_FORMATS = ['.pdf', '.docx', '.txt', '.xlsx', '.xls', '.json', '.csv'];

export const CHUNK_SIZE = 500;
export const CHUNK_OVERLAP = 50;
export const MIN_CONFIDENCE = 0.1;
export const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB

export const PORTS = {
  MAIN: 3000,
  FALLBACK: 3001,
};

export const PATHS = {
  DOCUMENTS: './data',
  UPLOADS: './uploads',
  TEMP: './temp',
};

export const AI_MODELS = {
  QA: 'Xenova/distilbert-base-cased-distilled-squad',
  EMBEDDING: 'Xenova/all-MiniLM-L6-v2',
};
