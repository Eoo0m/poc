import { useRef, useState } from 'react';
import './Uploader.css';

interface Props {
  onFileSelect: (file: File, previewUrl: string) => void;
}

export function Uploader({ onFileSelect }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const handleFile = (file: File) => {
    const url = URL.createObjectURL(file);
    onFileSelect(file, url);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  };

  return (
    <div
      className={`uploader ${dragging ? 'dragging' : ''}`}
      onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      onClick={() => inputRef.current?.click()}
    >
      <input
        ref={inputRef}
        type="file"
        accept=".pdf,.png,.jpg,.jpeg"
        onChange={handleChange}
        style={{ display: 'none' }}
      />
      <div className="uploader-content">
        <span className="uploader-icon">📂</span>
        <p>문서를 드래그하거나 클릭하여 업로드</p>
        <small>클릭하거나 파일을 여기에 끌어다 놓으세요</small>
        <div className="uploader-formats">
          <span className="format-tag">PDF</span>
          <span className="format-tag">PNG</span>
          <span className="format-tag">JPG</span>
          <span className="format-tag">JPEG</span>
        </div>
      </div>
    </div>
  );
}
