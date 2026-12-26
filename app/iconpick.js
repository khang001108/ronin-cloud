'use client';
import { useState } from 'react';
import * as I from 'lucide-react';

const NAMES = 'HardDrive Database Cloud Server Folder FolderHeart Archive Box Briefcase House Building2 Factory Car Plane Camera Image Film Music Headphones Gamepad2 BookOpen GraduationCap FileText Code Cpu CircuitBoard Bot Wrench Cog Smartphone Laptop Monitor Heart Star Flame Zap Crown Gem Gift Rocket Shield Lock Key Wallet ShoppingCart Coffee Utensils Dumbbell Bike Globe Map Sun Moon Leaf Flower2 PawPrint Cat Dog Fish Users User Baby Smile Ghost Skull Anchor Bell Bookmark Flag Target Trophy Palette Brush Scissors Lightbulb'.split(' ');
const EMOJI = '📁 💾 ☁️ 🎮 🎵 🎬 📷 🖼️ 📚 💼 🏠 🏭 🚗 ✈️ 🤖 🔧 ⚙️ 📱 💻 ❤️ ⭐ 🔥 ⚡ 👑 💎 🎁 🚀 🛡️ 🔒 🔑 💰 🛒 ☕ 🍜 🏋️ 🌍 🌙 🌸 🍀 🐱 🐶 🐉 👨‍👩‍👧 👶 😎 👻 ⚔️ 🥷 🎯 🏆'.split(' ');
const COLORS = ['#e11d48', '#ff6a13', '#f2b705', '#16a35a', '#0ea5e9', '#2f6bff', '#8250df', '#64748b'];

export default function IconPick({ onPick, onClose }) {
  const [color, setColor] = useState(COLORS[0]);
  const pick = e => onPick('data:image/svg+xml,' + encodeURIComponent(e.currentTarget.querySelector('svg').outerHTML.replace(/currentColor/g, color)));
  return <div className="modal" onClick={onClose}><div className="pools" onClick={e => e.stopPropagation()}>
    <div className="swatches">{COLORS.map(c => <button key={c} aria-label={c} style={{ background: c }} onClick={() => setColor(c)}>{c === color && <I.Check size={14} style={{ color: '#fff' }} />}</button>)}</div>
    <div className="icons">{NAMES.filter(n => I[n]).map(n => { const C = I[n]; return <button key={n} title={n} onClick={pick}><C size={24} style={{ color }} /></button>; })}
      {EMOJI.map(e => <button key={e} onClick={() => onPick(e)}><span className="emo">{e}</span></button>)}</div>
  </div></div>;
}
