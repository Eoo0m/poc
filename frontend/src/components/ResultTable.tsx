import { useState } from 'react';
import type { ExtractionResult } from '../types';
import './ResultTable.css';

interface Props {
  results: ExtractionResult[];
  promptUsed?: string;
  rawResponse?: string;
}

export function ResultTable({ results, promptUsed }: Props) {
  const [showDebug, setShowDebug] = useState(false);

  const copyJson = () => {
    navigator.clipboard.writeText(JSON.stringify(results, null, 2));
  };

  if (results.length === 0) return null;

  const found = results.filter(r => r.value !== 'N/A').length;

  return (
    <div className="result-section">
      <div className="result-divider" />
      <div className="result-header">
        <div className="result-title">
          <h3>추출 결과</h3>
          <span className="result-count">{found}/{results.length}</span>
        </div>
        <div className="result-actions">
          <button onClick={copyJson} className="btn-action">JSON 복사</button>
          {promptUsed && (
            <button onClick={() => setShowDebug(!showDebug)} className="btn-action">
              {showDebug ? '프롬프트 닫기' : '프롬프트 보기'}
            </button>
          )}
        </div>
      </div>
      <table className="result-table">
        <thead>
          <tr>
            <th>필드명</th>
            <th>추출값</th>
          </tr>
        </thead>
        <tbody>
          {results.map((r, i) => (
            <tr key={i} className={r.value === 'N/A' ? 'not-found' : ''}>
              <td className="td-field">{r.field_name}</td>
              <td className="td-value">{r.value}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {showDebug && promptUsed && (
        <div className="debug-section">
          <div className="debug-header">
            <div className="debug-dot" style={{ background: '#1e5fa0' }} />
            <div className="debug-dot" style={{ background: '#2a7fd4' }} />
            <div className="debug-dot" style={{ background: '#4a9eff' }} />
            <span className="debug-label">AI Generated Prompt</span>
          </div>
          <pre>{promptUsed}</pre>
        </div>
      )}
    </div>
  );
}
