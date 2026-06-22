export interface BBox {
  x: number;  // normalized 0-1
  y: number;
  w: number;
  h: number;
}

export interface FieldSpec {
  id: string;
  field_name: string;
  bbox: BBox;
  color: string;
}

export interface ExtractionResult {
  field_name: string;
  value: string;
}

export interface ExtractionResponse {
  results: ExtractionResult[];
  raw_response?: string;
  prompt_used?: string;
}
