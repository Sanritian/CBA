/**
 * 悬浮音乐播放器歌单：替换成自己的音频即可。
 * 音频文件放在 public/audio/ 下，src 写站内绝对路径或完整 URL。
 */
export interface Track {
  title: string;
  artist: string;
  src: string;
}

export const TRACKS: Track[] = [
  { title: 'Grid Drift', artist: 'CBA', src: '/audio/grid-drift.mp3' },
  { title: 'Quiet Margin', artist: 'CBA', src: '/audio/quiet-margin.mp3' },
];
