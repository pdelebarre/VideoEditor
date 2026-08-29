import React, { useState, useEffect } from 'react';

type VideoFile = {
  path: string;
  name: string;
};

type ProgressData = {
  progress: number; // 0..1
};

declare global {
  interface Window {
    api: {
      selectOutputFolder: () => Promise<string | null>;
      assembleVideos: (payload: {
        files: string[];
        transitionType: string;
        transitionDuration: number;
        outputFolder: string;
      }) => Promise<{ outputPath: string }>;
      onFfmpegProgress: (cb: (data: ProgressData) => void) => void;
    };
  }
}

export default function App() {
  const [files, setFiles] = useState<VideoFile[]>([]);
  const [transitionType, setTransitionType] = useState('xfade');
  const [transitionDuration, setTransitionDuration] = useState(1.0);
  const [outputFolder, setOutputFolder] = useState<string | null>(null);
  const [isAssembling, setIsAssembling] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [outputPath, setOutputPath] = useState<string | null>(null);

  useEffect(() => {
    window.api.onFfmpegProgress((data) => {
      setProgress(data.progress);
    });
  }, []);

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    const dropped = Array.from(e.dataTransfer.files).filter((f) =>
      f.type.startsWith('video/')
    );
    if (dropped.length === 0) return;

    const mapped: VideoFile[] = dropped.map((f) => ({
      path: (f as any).path,
      name: f.name,
    }));

    const next = [...files, ...mapped].slice(0, 2);
    setFiles(next);
    setError(null);
    setOutputPath(null);
    setProgress(0);
  }

  function handleDragOver(e: React.DragEvent) {
    e.preventDefault();
  }

  async function handleSelectOutputFolder() {
    const folder = await window.api.selectOutputFolder();
    if (folder) {
      setOutputFolder(folder);
      setError(null);
      setOutputPath(null);
      setProgress(0);
    }
  }

  async function handleAssemble() {
    if (files.length !== 2) {
      setError('Please drop exactly 2 video files.');
      return;
    }
    if (!outputFolder) {
      setError('Please select an output folder.');
      return;
    }

    setIsAssembling(true);
    setError(null);
    setProgress(0);
    setOutputPath(null);

    try {
      const result = await window.api.assembleVideos({
        files: files.map((f) => f.path),
        transitionType,
        transitionDuration,
        outputFolder,
      });
      setOutputPath(result.outputPath);
    } catch (err: any) {
      setError(err?.message || 'Failed to assemble videos.');
    } finally {
      setIsAssembling(false);
    }
  }

  function handleOpenOutput() {
    if (!outputPath) return;
    const { shell } = require('electron');
    shell.openPath(outputPath);
  }

  return (
    <div className="container">
      <h1>Video Assembler PoC</h1>

      <div
        className={`dropzone ${files.length > 0 ? 'has-files' : ''}`}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
      >
        <p>Drop 2 video files here</p>
        <div className="file-list">
          {files.map((f, i) => (
            <div key={f.path} className="file-chip">
              {i + 1}. {f.name}
            </div>
          ))}
        </div>
      </div>

      <div className="controls">
        <div className="control">
          <label>Transition type</label>
          <select
            value={transitionType}
            onChange={(e) => setTransitionType(e.target.value)}
          >
            <option value="xfade">Crossfade (xfade)</option>
            <option value="fade">Fade</option>
          </select>
        </div>

        <div className="control">
          <label>Transition duration (s)</label>
          <input
            type="number"
            step="0.1"
            min="0.2"
            max="5"
            value={transitionDuration}
            onChange={(e) => setTransitionDuration(parseFloat(e.target.value))}
          />
        </div>

        <div className="control" style={{ gridColumn: '1 / -1' }}>
          <label>Output folder</label>
          <div style={{ display: 'flex', gap: 8 }}>
            <input
              style={{ flex: 1 }}
              value={outputFolder || ''}
              placeholder="Not selected"
              readOnly
            />
            <button onClick={handleSelectOutputFolder}>Choose…</button>
          </div>
        </div>
      </div>

      <button
        onClick={handleAssemble}
        disabled={isAssembling || files.length !== 2 || !outputFolder}
      >
        {isAssembling ? 'Assembling…' : 'Assemble'}
      </button>

      {isAssembling && (
        <div className="output-section">
          <div>Progress</div>
          <div className="progress-bar">
            <div
              className="progress-fill"
              style={{ width: `${Math.round(progress * 100)}%` }}
            />
          </div>
        </div>
      )}

      {outputPath && (
        <div className="output-section">
          <div>Done! Output:</div>
          <div style={{ marginTop: 4, wordBreak: 'break-all' }}>{outputPath}</div>
          <button onClick={handleOpenOutput} style={{ marginTop: 8 }}>
            Open in player
          </button>
        </div>
      )}

      {error && <div className="error">{error}</div>}
    </div>
  );
}
