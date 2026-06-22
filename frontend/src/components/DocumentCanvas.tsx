import { useEffect, useRef, useState, useCallback } from 'react';
import type { FieldSpec, BBox } from '../types';
import './DocumentCanvas.css';

interface DrawState {
  startX: number;
  startY: number;
  currentX: number;
  currentY: number;
  drawing: boolean;
}

interface Props {
  imageUrl: string;
  fields: FieldSpec[];
  onBBoxComplete: (spec: Omit<FieldSpec, 'id'> & { id: string }) => void;
  onFieldRemove: (id: string) => void;
}

const COLORS = [
  '#004181', '#0079c1', '#005bae', '#0096d6', '#002d5a',
  '#00b4d8', '#0062a3', '#006eb8', '#003d70', '#0091c2',
];

export function DocumentCanvas({ imageUrl, fields, onBBoxComplete }: Props) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const [drawState, setDrawState] = useState<DrawState | null>(null);
  const [pendingBBox, setPendingBBox] = useState<BBox | null>(null);
  const [fieldNameInput, setFieldNameInput] = useState('');

  const getCanvasCoords = (e: React.MouseEvent): { x: number; y: number } => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) / rect.width,
      y: (e.clientY - rect.top) / rect.height,
    };
  };

  const drawBoxes = useCallback(() => {
    const canvas = canvasRef.current;
    const img = imgRef.current;
    if (!canvas || !img) return;

    const ctx = canvas.getContext('2d')!;
    const W = canvas.width;
    const H = canvas.height;
    ctx.clearRect(0, 0, W, H);

    fields.forEach((field, i) => {
      const color = field.color || COLORS[i % COLORS.length];
      const { x, y, w, h } = field.bbox;

      // Fill
      ctx.fillStyle = color + '28';
      ctx.fillRect(x * W, y * H, w * W, h * H);

      // Border
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.strokeRect(x * W, y * H, w * W, h * H);

      // Label pill background
      const label = field.field_name;
      ctx.font = 'bold 12px Inter, sans-serif';
      const textW = ctx.measureText(label).width;
      const pillX = x * W + 4;
      const pillY = y * H - 6;
      const pillH = 18;
      const pillPad = 6;

      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.roundRect(pillX - pillPad / 2, pillY - pillH + 4, textW + pillPad, pillH, 4);
      ctx.fill();

      ctx.fillStyle = '#fff';
      ctx.fillText(label, pillX, Math.max(pillY, 14));
    });

    // In-progress box
    if (drawState?.drawing) {
      const x = Math.min(drawState.startX, drawState.currentX);
      const y = Math.min(drawState.startY, drawState.currentY);
      const w = Math.abs(drawState.currentX - drawState.startX);
      const h = Math.abs(drawState.currentY - drawState.startY);

      ctx.fillStyle = 'rgba(99,102,241,0.08)';
      ctx.fillRect(x * W, y * H, w * W, h * H);
      ctx.strokeStyle = '#004181';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 3]);
      ctx.strokeRect(x * W, y * H, w * W, h * H);
      ctx.setLineDash([]);
    }
  }, [fields, drawState]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const img = imgRef.current;
    if (!canvas || !img) return;

    const syncSize = () => {
      canvas.width = img.naturalWidth || img.clientWidth;
      canvas.height = img.naturalHeight || img.clientHeight;
      drawBoxes();
    };

    if (img.complete) syncSize();
    else img.addEventListener('load', syncSize);
    return () => img.removeEventListener('load', syncSize);
  }, [imageUrl, drawBoxes]);

  useEffect(() => { drawBoxes(); }, [drawBoxes]);

  const handleMouseDown = (e: React.MouseEvent) => {
    if (pendingBBox) return;
    const { x, y } = getCanvasCoords(e);
    setDrawState({ startX: x, startY: y, currentX: x, currentY: y, drawing: true });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!drawState?.drawing) return;
    const { x, y } = getCanvasCoords(e);
    setDrawState(prev => prev ? { ...prev, currentX: x, currentY: y } : null);
  };

  const handleMouseUp = (e: React.MouseEvent) => {
    if (!drawState?.drawing) return;
    const { x, y } = getCanvasCoords(e);
    const bx = Math.min(drawState.startX, x);
    const by = Math.min(drawState.startY, y);
    const bw = Math.abs(x - drawState.startX);
    const bh = Math.abs(y - drawState.startY);

    if (bw < 0.01 || bh < 0.01) { setDrawState(null); return; }
    setPendingBBox({ x: bx, y: by, w: bw, h: bh });
    setDrawState(null);
    setFieldNameInput('');
  };

  const handleConfirmField = () => {
    if (!pendingBBox || !fieldNameInput.trim()) return;
    const color = COLORS[fields.length % COLORS.length];
    onBBoxComplete({ id: crypto.randomUUID(), field_name: fieldNameInput.trim(), bbox: pendingBBox, color });
    setPendingBBox(null);
    setFieldNameInput('');
  };

  const handleCancelField = () => { setPendingBBox(null); setFieldNameInput(''); };

  return (
    <div className="canvas-outer">
      <div className="canvas-wrapper" ref={wrapperRef}>
        <img ref={imgRef} src={imageUrl} alt="Document" className="doc-image" draggable={false} />
        <canvas
          ref={canvasRef}
          className="overlay-canvas"
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
        />
      </div>

      {pendingBBox && (
        <>
          <div className="popup-backdrop" onClick={handleCancelField} />
          <div className="field-input-popup">
            <p className="popup-title">필드명 입력</p>
            <p className="popup-sub">이 영역에서 추출할 데이터의 이름을 입력하세요</p>
            <input
              autoFocus
              value={fieldNameInput}
              onChange={e => setFieldNameInput(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') handleConfirmField(); if (e.key === 'Escape') handleCancelField(); }}
              placeholder="예: 계약번호, 날짜, 총금액..."
            />
            <div className="popup-buttons">
              <button onClick={handleCancelField} className="btn-cancel">취소</button>
              <button onClick={handleConfirmField} disabled={!fieldNameInput.trim()} className="btn-confirm">추가하기</button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
