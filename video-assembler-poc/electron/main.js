const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const { spawn } = require('child_process');

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 900,
    height: 700,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
    },
  });

  if (process.env.NODE_ENV === 'development') {
    mainWindow.loadURL('http://localhost:5173');
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }
}

app.whenReady().then(createWindow);

ipcMain.handle('select-output-folder', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openDirectory'],
  });
  if (result.canceled || result.filePaths.length === 0) {
    return null;
  }
  return result.filePaths[0];
});

ipcMain.handle('assemble-videos', async (event, { files, transitionType, transitionDuration, outputFolder }) => {
  if (files.length !== 2) {
    throw new Error('Exactly 2 video files are required.');
  }

  const [file1, file2] = files;
  const outputPath = path.join(outputFolder, 'output.mp4');

  function getDuration(filePath) {
    return new Promise((resolve, reject) => {
      const args = [
        '-v', 'quiet',
        '-show_entries', 'format=duration',
        '-of', 'default=noprint_wrappers=1:nokey=1',
        filePath,
      ];
      const proc = spawn('ffprobe', args);
      let out = '';
      proc.stdout.on('data', (data) => (out += data.toString()));
      proc.on('close', (code) => {
        if (code !== 0) reject(new Error(`ffprobe failed with code ${code}`));
        else resolve(parseFloat(out.trim()));
      });
    });
  }

  try {
    const dur1 = await getDuration(file1);
    const dur2 = await getDuration(file2);
    const offset = dur1 - transitionDuration;

    const filterComplex = `[0:v][1:v]${transitionType}=transition=fade:duration=${transitionDuration}:offset=${offset}[outv]; [0:a][1:a]acrossfade=d=${transitionDuration}[outa]`;

    const ffmpegArgs = [
      '-i', file1,
      '-i', file2,
      '-filter_complex', filterComplex,
      '-map', '[outv]',
      '-map', '[outa]',
      '-c:v', 'libx264',
      '-preset', 'fast',
      '-c:a', 'aac',
      '-progress', 'pipe:1',
      '-y',
      outputPath,
    ];

    const ffmpeg = spawn('ffmpeg', ffmpegArgs);

    let progressLine = '';
    const totalDuration = dur1 + dur2 - transitionDuration;

    return await new Promise((resolve, reject) => {
      ffmpeg.stdout.on('data', (data) => {
        progressLine += data.toString();
        const lines = progressLine.split('\n');
        progressLine = lines.pop() || '';

        for (const line of lines) {
          if (line.startsWith('out_time_ms=')) {
            const timeMs = parseInt(line.split('=')[1], 10);
            const currentTime = timeMs / 1_000_000;
            const progress = Math.min(1, currentTime / totalDuration);
            event.sender.send('ffmpeg-progress', { progress });
          }
        }
      });

      ffmpeg.stderr.on('data', (data) => {
        // Optionally log FFmpeg errors/warnings
      });

      ffmpeg.on('close', (code) => {
        if (code === 0) {
          resolve({ outputPath });
        } else {
          reject(new Error(`FFmpeg exited with code ${code}`));
        }
      });
    });
  } catch (err) {
    throw err;
  }
});
