import { useState, useCallback } from 'react';
import { Uploader } from './components/Uploader';
import { DocumentCanvas } from './components/DocumentCanvas';
import { FieldList } from './components/FieldList';
import { ResultTable } from './components/ResultTable';
import { extractFields } from './api';
import type { FieldSpec, ExtractionResult } from './types';
import './App.css';

function App() {
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [fields, setFields] = useState<FieldSpec[]>([]);
  const [results, setResults] = useState<ExtractionResult[]>([]);
  const [promptUsed, setPromptUsed] = useState<string | undefined>();
  const [rawResponse, setRawResponse] = useState<string | undefined>();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFileSelect = useCallback((f: File, url: string) => {
    setFile(f);
    setPreviewUrl(url);
    setFields([]);
    setResults([]);
    setError(null);
    setPromptUsed(undefined);
    setRawResponse(undefined);
  }, []);

  const handleBBoxComplete = useCallback((spec: FieldSpec) => {
    setFields(prev => [...prev, spec]);
  }, []);

  const handleFieldRemove = useCallback((id: string) => {
    setFields(prev => prev.filter(f => f.id !== id));
  }, []);

  const handleReset = useCallback(() => {
    setFile(null);
    setPreviewUrl(null);
    setFields([]);
    setResults([]);
    setError(null);
    setPromptUsed(undefined);
    setRawResponse(undefined);
  }, []);

  const handleExtract = async () => {
    if (!file || fields.length === 0) return;
    setLoading(true);
    setError(null);
    try {
      const response = await extractFields(file, fields);
      setResults(response.results);
      setPromptUsed(response.prompt_used);
      setRawResponse(response.raw_response);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const hasFile = !!previewUrl;

  return (
    <div className="app">
      {/* ── Header ── */}
      <header className="app-header">
        <div className="header-logo-box">🚢</div>
        <div className="header-brand">
          <span className="header-company">Hyundai Glovis</span>
          <span className="header-title">글로비스 문서 검증 POC</span>
        </div>
        <div className="header-divider" />
        <span className="header-sub">Document Field Extraction</span>
        <div className="header-spacer" />
        <span className="header-poc-tag">POC</span>
        <span className="header-badge">GPT-4o Vision</span>
      </header>

      {/* ── Body ── */}
      <div className="app-body">
        <div className={`app-layout ${hasFile ? 'has-file' : ''}`}>

          {/* Left — Document panel */}
          <div className="card">
            <div className="card-header">
              <div className="card-header-icon">📄</div>
              <div>
                <h2>문서 미리보기</h2>
                <p>{hasFile ? '드래그로 추출할 영역을 선택하세요' : '검증할 문서를 업로드하세요'}</p>
              </div>
            </div>

            {!hasFile ? (
              <div className="card-body">
                <Uploader onFileSelect={handleFileSelect} />
              </div>
            ) : (
              <>
                <div className="file-toolbar">
                  <button className="btn-back" onClick={handleReset}>← 다른 파일</button>
                  <div className="file-name-tag">
                    <span>📎</span>
                    <span>{file?.name}</span>
                  </div>
                  <span className="canvas-hint">✏️ 드래그로 영역 선택</span>
                </div>
                <div className="card-body">
                  <DocumentCanvas
                    imageUrl={previewUrl}
                    fields={fields}
                    onBBoxComplete={handleBBoxComplete}
                    onFieldRemove={handleFieldRemove}
                  />
                </div>
              </>
            )}
          </div>

          {/* Right — Controls panel */}
          <div className="card">
            <div className="card-header">
              <div className="card-header-icon">⚡</div>
              <div>
                <h2>필드 설정 및 추출</h2>
                <p>AI가 프롬프트를 자동 생성합니다</p>
              </div>
            </div>
            <div className="card-body">
              {!hasFile ? (
                <div className="step-guide">
                  <div className="step-guide-title">사용 방법</div>
                  <div className="step-item">
                    <div className="step-num">1</div>
                    <div className="step-desc"><strong>문서 업로드</strong> — PDF, PNG, JPG 파일을 올립니다</div>
                  </div>
                  <div className="step-item">
                    <div className="step-num">2</div>
                    <div className="step-desc"><strong>영역 드래그</strong> — 추출할 필드 위치를 네모로 표시합니다</div>
                  </div>
                  <div className="step-item">
                    <div className="step-num">3</div>
                    <div className="step-desc"><strong>필드명 입력</strong> — 계약번호, 날짜, 금액 등 이름을 입력합니다</div>
                  </div>
                  <div className="step-item">
                    <div className="step-num">4</div>
                    <div className="step-desc"><strong>추출 실행</strong> — AI가 프롬프트를 생성하고 값을 추출합니다</div>
                  </div>
                </div>
              ) : (
                <>
                  <FieldList fields={fields} onRemove={handleFieldRemove} />
                  <button
                    className="btn-extract"
                    onClick={handleExtract}
                    disabled={loading || !file || fields.length === 0}
                  >
                    {loading ? (
                      <><div className="spinner" />분석 중...</>
                    ) : fields.length === 0 ? (
                      '영역을 먼저 선택하세요'
                    ) : (
                      `${fields.length}개 필드 추출하기 →`
                    )}
                  </button>
                  {error && (
                    <div className="error-box">
                      <span>⚠️</span>{error}
                    </div>
                  )}
                  <ResultTable
                    results={results}
                    promptUsed={promptUsed}
                    rawResponse={rawResponse}
                  />
                </>
              )}
            </div>
          </div>

        </div>
      </div>

      {/* ── Footer ── */}
      <footer className="app-footer">
        <span>© 2026 Hyundai Glovis. Internal POC — Not for Production Use.</span>
        <span>Powered by GPT-4o Vision</span>
      </footer>
    </div>
  );
}

export default App;
