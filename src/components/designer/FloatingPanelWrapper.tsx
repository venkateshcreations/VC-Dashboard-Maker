import React, { useState } from 'react';
import { GripHorizontal, Pin, PictureInPicture2, X } from 'lucide-react';

interface FloatingPanelWrapperProps {
  title: string;
  floating: boolean;
  onSetFloating: (floating: boolean) => void;
  onClose: () => void;
  defaultPos: { x: number; y: number };
  widthClass: string;
  dockSide: 'left' | 'right';
  children: React.ReactNode;
}

export const FloatingPanelWrapper: React.FC<FloatingPanelWrapperProps> = ({
  title,
  floating,
  onSetFloating,
  onClose,
  defaultPos,
  widthClass,
  dockSide,
  children,
}) => {
  const [pos, setPos] = useState(defaultPos);

  const startDrag = (e: React.MouseEvent) => {
    if (e.button !== 0) return;
    e.preventDefault();
    const startX = e.clientX;
    const startY = e.clientY;
    const origX = floating ? pos.x : dockSide === 'left' ? 76 : Math.max(120, window.innerWidth - 300);
    const origY = floating ? pos.y : 90;
    let didUndock = floating;

    const onMove = (ev: MouseEvent) => {
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;
      if (!didUndock && (Math.abs(dx) > 18 || Math.abs(dy) > 18)) {
        didUndock = true;
        onSetFloating(true);
      }
      if (didUndock) {
        setPos({
          x: Math.max(8, Math.min(window.innerWidth - 240, origX + dx)),
          y: Math.max(56, Math.min(window.innerHeight - 120, origY + dy)),
        });
      }
    };

    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  if (floating) {
    return (
      <div
        style={{ left: pos.x, top: pos.y, maxHeight: 'calc(100vh - 96px)' }}
        className={`fixed z-40 ${widthClass} flex flex-col rounded-2xl border border-indigo-500/45 bg-slate-950/95 backdrop-blur-md shadow-2xl overflow-hidden`}
      >
        <div
          onMouseDown={startDrag}
          className="h-9 px-3 bg-slate-900/90 border-b border-slate-800 flex items-center justify-between gap-2 cursor-move select-none shrink-0"
          title="Drag panel anywhere"
        >
          <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-cyan-300">
            <GripHorizontal className="w-3.5 h-3.5 text-slate-400" />
            <span>{title}</span>
          </span>
          <div className="flex items-center gap-1" onMouseDown={(e) => e.stopPropagation()}>
            <button
              onClick={() => onSetFloating(false)}
              className="p-1 rounded hover:bg-slate-800 text-slate-300 hover:text-cyan-300"
              title="Dock panel back to sidebar"
            >
              <Pin className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={onClose}
              className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-rose-400"
              title="Hide panel"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
        <div className="flex-1 min-h-0 flex flex-col overflow-hidden">{children}</div>
      </div>
    );
  }

  return (
    <div
      className={`${widthClass} shrink-0 bg-slate-950 ${
        dockSide === 'left' ? 'border-r' : 'border-l'
      } border-slate-800/80 flex flex-col select-none`}
    >
      <div
        onMouseDown={startDrag}
        className="h-8 px-2.5 bg-slate-950 border-b border-slate-800/80 flex items-center justify-between gap-1 cursor-grab active:cursor-grabbing shrink-0"
        title="Drag out to float anywhere on canvas"
      >
        <span className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
          <GripHorizontal className="w-3 h-3 text-slate-500" />
          <span>{title}</span>
        </span>
        <button
          onClick={() => {
            setPos(defaultPos);
            onSetFloating(true);
          }}
          onMouseDown={(e) => e.stopPropagation()}
          className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-cyan-300 transition"
          title="Undock & Float Panel"
        >
          <PictureInPicture2 className="w-3.5 h-3.5" />
        </button>
      </div>
      <div className="flex-1 min-h-0 flex flex-col overflow-hidden">{children}</div>
    </div>
  );
};
