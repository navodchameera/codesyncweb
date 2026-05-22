import React, { useRef, useEffect, useState, useCallback } from 'react';
import { Tool, Stroke, Point } from '../types.ts';

interface CanvasProps {
  tool: Tool;
  color: string;
  strokes: Stroke[];
  onNewStroke: (s: Stroke) => void;
  onErase: (p: Point) => void;
  onLaserUpdate: (pts: Point[]) => void;
  remoteLasers: Record<string, Point[]>;
}

export default function Canvas({ tool, color, strokes, onNewStroke, onErase, onLaserUpdate, remoteLasers }: CanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const drawCanvasRef = useRef<HTMLCanvasElement>(null);
  const laserCanvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const activePtsRef = useRef<Point[]>([]);
  const [currentPts, setCurrentPts] = useState<Point[]>([]);
  const laserTimer = useRef<number | null>(null);

  const redraw = useCallback(() => {
    const dc = drawCanvasRef.current;
    if (!dc) return;
    const ctx = dc.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, dc.width, dc.height);
    strokes.forEach((s) => {
      drawStroke(ctx, s.pts, s.color, 2.5);
    });

    if (isDrawing && tool === 'draw' && activePtsRef.current.length > 1) {
      drawStroke(ctx, activePtsRef.current, color, 2.5);
    }
  }, [strokes, isDrawing, tool, color]);

  const drawRemoteLasers = useCallback(() => {
    const lc = laserCanvasRef.current;
    if (!lc) return;
    const ctx = lc.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, lc.width, lc.height);
    
    // Draw local active laser if any
    if (tool === 'laser' && currentPts.length > 1) {
      drawLaserStroke(ctx, currentPts, 1);
    }

    // Draw remote lasers
    Object.values(remoteLasers).forEach(pts => {
      if (pts.length > 1) drawLaserStroke(ctx, pts, 1);
    });
  }, [remoteLasers, currentPts, tool]);

  const resize = useCallback(() => {
    const cont = containerRef.current;
    const dc = drawCanvasRef.current;
    const lc = laserCanvasRef.current;
    if (!cont || !dc || !lc) return;

    const { width, height } = cont.getBoundingClientRect();
    dc.width = lc.width = width;
    dc.height = lc.height = height;
    redraw();
    drawRemoteLasers();
  }, [redraw, drawRemoteLasers]);

  useEffect(() => {
    resize();
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, [resize]);

  useEffect(() => {
    redraw();
  }, [redraw]);

  useEffect(() => {
    drawRemoteLasers();
  }, [drawRemoteLasers]);

  const drawStroke = (ctx: CanvasRenderingContext2D, pts: Point[], strokeColor: string, lw: number) => {
    if (pts.length < 2) return;
    ctx.beginPath();
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = lw;
    ctx.lineCap = ctx.lineJoin = 'round';
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) {
      ctx.lineTo(pts[i].x, pts[i].y);
    }
    ctx.stroke();
  };

  const drawLaserStroke = (ctx: CanvasRenderingContext2D, pts: Point[], alpha: number) => {
    if (pts.length < 2) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.shadowColor = '#FF2D2D';
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.strokeStyle = '#FF2D2D';
    ctx.lineWidth = 2.5;
    ctx.lineCap = ctx.lineJoin = 'round';
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.stroke();
    ctx.restore();
  };

  const getPt = (e: React.MouseEvent | MouseEvent): Point => {
    const dc = drawCanvasRef.current;
    if (!dc) return { x: 0, y: 0 };
    const r = dc.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    if (tool === 'text') return;
    const p = getPt(e);
    setIsDrawing(true);
    activePtsRef.current = [p];
    setCurrentPts([p]);

    if (tool === 'erase') {
      onErase(p);
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDrawing) return;
    const p = getPt(e);

    if (tool === 'draw') {
      const lastPt = activePtsRef.current[activePtsRef.current.length - 1];
      activePtsRef.current.push(p);
      const ctx = drawCanvasRef.current?.getContext('2d');
      if (ctx && lastPt) {
        drawStroke(ctx, [lastPt, p], color, 2.5);
      }
    } else if (tool === 'erase') {
      onErase(p);
    } else if (tool === 'laser') {
      const nextPts = [...currentPts, p];
      setCurrentPts(nextPts);
      onLaserUpdate(nextPts);
    }
  };

  const handleMouseUp = () => {
    if (!isDrawing) return;
    const finalPts = [...activePtsRef.current];
    setIsDrawing(false);

    if (tool === 'draw' && finalPts.length > 1) {
      onNewStroke({ pts: finalPts, color });
    } else if (tool === 'laser') {
      onLaserUpdate([]);
      fadeLaser(currentPts);
    }
    activePtsRef.current = [];
    setCurrentPts([]);
  };

  const renderLaser = (pts: Point[], alpha: number) => {
    const lc = laserCanvasRef.current;
    if (!lc || pts.length < 2) return;
    const ctx = lc.getContext('2d');
    if (!ctx) return;

    // Use shared drawing func but clean first if local rendering during move
    ctx.clearRect(0, 0, lc.width, lc.height);
    drawLaserStroke(ctx, pts, alpha);
  };

  const fadeLaser = (pts: Point[]) => {
    const DUR = 600;
    const start = performance.now();
    const frame = (now: number) => {
      const t = Math.min((now - start) / DUR, 1);
      renderLaser(pts, 1 - t);
      if (t < 1) {
        laserTimer.current = requestAnimationFrame(frame);
      } else {
        const lc = laserCanvasRef.current;
        if (lc) lc.getContext('2d')?.clearRect(0, 0, lc.width, lc.height);
        laserTimer.current = null;
      }
    };
    laserTimer.current = requestAnimationFrame(frame);
  };

  const canInteract = tool !== 'text';

  return (
    <div 
      ref={containerRef}
      className={`absolute inset-0 z-50 ${canInteract ? 'pointer-events-auto' : 'pointer-events-none'}`}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      style={{ cursor: tool === 'draw' || tool === 'laser' ? 'crosshair' : tool === 'erase' ? 'cell' : 'default' }}
    >
      <canvas ref={drawCanvasRef} className="absolute inset-0 pointer-events-none" />
      <canvas ref={laserCanvasRef} className="absolute inset-0 pointer-events-none" />
    </div>
  );
}
