import * as I from 'lucide-react';

// icon | màu | các đuôi
const TYPES = [
  [I.FileAudio, '#ec4899', 'mp3 wav ogg m4a flac aac wma amr mid midi opus'],
  [I.FileVideo, '#8b5cf6', 'mp4 mkv avi mov webm 3gp flv wmv m4v mpg mpeg ts'],
  [I.FileImage, '#ef4444', 'jpg jpeg png gif webp bmp svg heic tif tiff ico psd ai raw'],
  [I.FileText, '#2563eb', 'doc docx odt rtf'],
  [I.FileSpreadsheet, '#16a34a', 'xls xlsx xlsm csv tsv ods'],
  [I.Presentation, '#ea580c', 'ppt pptx odp'],
  [I.BookOpenText, '#dc2626', 'pdf epub mobi azw3 djvu chm'],
  [I.NotebookPen, '#d97706', 'note txt md log'],
  [I.FileArchive, '#a16207', 'zip rar 7z tar gz bz2 xz cab'],
  [I.Coffee, '#b45309', 'java class jar jad'],
  [I.Smartphone, '#0d9488', 'sis sisx apk xapk apks ipa deb'],
  [I.CircuitBoard, '#0891b2', 'ino hex bin elf gcode nc st plc awl scl'],
  [I.FileCode, '#7c3aed', 'c h cpp hpp cs py js jsx ts tsx php rb go rs kt swift lua vb asm sql'],
  [I.CodeXml, '#f97316', 'html htm css xml vue'],
  [I.Braces, '#ca8a04', 'json yml yaml toml ini cfg conf env mf'],
  [I.SquareTerminal, '#475569', 'sh bat cmd ps1'],
  [I.AppWindow, '#0284c7', 'exe msi dll app dmg appimage'],
  [I.Disc3, '#64748b', 'iso img vhd vmdk gba nes rom'],
  [I.Database, '#0369a1', 'db sqlite mdb accdb bak'],
  [I.Box, '#9333ea', 'stl obj 3mf step stp iges dwg dxf fbx blend'],
  [I.Type, '#334155', 'ttf otf woff woff2'],
  [I.FileKey, '#be123c', 'key pem crt cer p12 kdbx'],
  [I.Captions, '#0f766e', 'srt vtt ass sub']
];
const cache = {};
export function fileIcon(name) {
  const ext = name.includes('.') ? name.split('.').pop().toLowerCase() : '';
  return cache[ext] ||= function TypeIcon({ size }) {
    const [Icon, color] = TYPES.find(t => t[2].split(' ').includes(ext)) || [I.File, '#64748b'];
    return <em className="ficon" style={{ color }}><Icon style={{ color }} size={size} />{ext && <b style={{ background: color }}>{ext.slice(0, 5)}</b>}</em>;
  };
}
