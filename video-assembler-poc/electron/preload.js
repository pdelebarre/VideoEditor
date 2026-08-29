const { ipcRenderer } = require('electron');

window.api = {
  selectOutputFolder: () => ipcRenderer.invoke('select-output-folder'),
  assembleVideos: (payload) => ipcRenderer.invoke('assemble-videos', payload),
  onFfmpegProgress: (cb) => {
    ipcRenderer.on('ffmpeg-progress', (event, data) => cb(data));
  },
};
