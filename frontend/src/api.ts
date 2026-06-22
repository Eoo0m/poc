import type { FieldSpec, ExtractionResponse } from './types';

export async function extractFields(
  file: File,
  fields: FieldSpec[]
): Promise<ExtractionResponse> {
  const formData = new FormData();
  formData.append('file', file);
  const payload = fields.map(({ field_name, bbox }) => ({ field_name, bbox }));
  formData.append('fields', JSON.stringify(payload));

  const res = await fetch('/api/extract', {
    method: 'POST',
    body: formData,
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Unknown error' }));
    throw new Error(err.detail ?? 'Extraction failed');
  }
  return res.json();
}
