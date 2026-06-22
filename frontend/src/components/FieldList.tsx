import type { FieldSpec } from '../types';
import './FieldList.css';

interface Props {
  fields: FieldSpec[];
  onRemove: (id: string) => void;
}

export function FieldList({ fields, onRemove }: Props) {
  if (fields.length === 0) {
    return (
      <div className="field-list-empty">
        <span className="field-list-empty-icon">🖱️</span>
        문서 위에서 드래그해 영역을 선택하고<br />필드명을 입력하세요
      </div>
    );
  }

  return (
    <div className="field-list">
      <div className="field-list-header">
        <h3>추출 필드</h3>
        <span className="field-count-badge">{fields.length}</span>
      </div>
      {fields.map((field) => (
        <div key={field.id} className="field-item">
          <span className="field-color" style={{ background: field.color }} />
          <div className="field-info">
            <span className="field-name">{field.field_name}</span>
            <span className="field-coords">
              x:{(field.bbox.x * 100).toFixed(0)}% y:{(field.bbox.y * 100).toFixed(0)}%
              {' '}w:{(field.bbox.w * 100).toFixed(0)}% h:{(field.bbox.h * 100).toFixed(0)}%
            </span>
          </div>
          <button className="field-remove" onClick={() => onRemove(field.id)} title="삭제">✕</button>
        </div>
      ))}
    </div>
  );
}
