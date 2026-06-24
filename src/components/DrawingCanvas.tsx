import React, { useRef, useState, useEffect } from 'react';
import { 
  Undo2, Redo2, Paintbrush, Highlighter, Eraser, PaintBucket, 
  Square, Circle, Type, Palette, Plus, Eye, EyeOff, Save, Download, 
  Layers, Play, SquarePlay, RefreshCw, ZoomIn, ZoomOut, Move, Grid, 
  Trash2, Maximize2, Minimize2, Check, Sparkles, SlidersHorizontal, Info, ChevronDown
} from 'lucide-react';
import { CanvasLayer, DrawingAction, DrawingPoint } from '../types';

interface DrawingCanvasProps {
  onSave?: (thumbnail: string, actions: DrawingAction[]) => void;
  onActionsChange?: (actions: DrawingAction[]) => void;
  externalActions?: DrawingAction[];
  isLocked?: boolean;
}

const PRESET_COLORS = [
  '#000000', '#ffffff', '#7f7f7f', '#c3c3c3', '#880015', '#b5e61d', 
  '#ed1c24', '#ffaec9', '#ff7f27', '#ffc90e', '#fff200', '#efe4b0', 
  '#22b14c', '#b97a57', '#00a2e8', '#99d9ea', '#3f48cc', '#7092be', 
  '#a349a4', '#c8bfe7'
];

export default function DrawingCanvas({ 
  onSave, 
  onActionsChange, 
  externalActions = [], 
  isLocked = false 
}: DrawingCanvasProps) {
  // Canvas scale & dimension
  const canvasWidth = 1000;
  const canvasHeight = 600;

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Tools & Styling
  const [tool, setTool] = useState<'pencil' | 'brush' | 'marker' | 'highlighter' | 'eraser' | 'bucket' | 'shape' | 'text'>('pencil');
  const [color, setColor] = useState('#000000');
  const [size, setSize] = useState(6);
  const [opacity, setOpacity] = useState(1);
  const [shapeType, setShapeType] = useState<'rectangle' | 'circle' | 'line' | 'triangle'>('rectangle');
  const [textInput, setTextInput] = useState('Scribble!');
  
  // Custom Color State
  const [customColor, setCustomColor] = useState('#4f46e5');

  // Layers State
  const [layers, setLayers] = useState<CanvasLayer[]>([
    { id: 'l_base', name: 'Layer 1', visible: true, opacity: 1 }
  ]);
  const [activeLayerId, setActiveLayerId] = useState<string>('l_base');

  // Multi-step Undo / Redo / Replay
  const [actions, setActions] = useState<DrawingAction[]>([]);
  const [redoStack, setRedoStack] = useState<DrawingAction[]>([]);
  
  // Zooming & Panning logic
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState({ x: 0, y: 0 });

  // Grid / Template support
  const [gridMode, setGridMode] = useState<'none' | 'light-grid' | 'graph' | 'dots'>('none');

  // Drawing state flags
  const [isDrawing, setIsDrawing] = useState(false);
  const [currentPoints, setCurrentPoints] = useState<DrawingPoint[]>([]);
  const [startPoint, setStartPoint] = useState<DrawingPoint | null>(null);

  // Fullscreen mode state
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Color picker collapsed dropdown state
  const [showColorPickerDropdown, setShowColorPickerDropdown] = useState(false);
  const [showBrushSizeDropdown, setShowBrushSizeDropdown] = useState(false);
  const [showOpacityDropdown, setShowOpacityDropdown] = useState(false);
  const [showBgDropdown, setShowBgDropdown] = useState(false);

  // Replay status state
  const [isReplaying, setIsReplaying] = useState(false);
  const [replaySpeed, setReplaySpeed] = useState<number>(30); // actions/sec

  // Fetch or update outer hooks
  useEffect(() => {
    if (externalActions && externalActions.length > 0) {
      setActions(externalActions);
    }
  }, [externalActions]);

  // Update canvas anytime layers, actions, zoom, pan, or templates change
  useEffect(() => {
    redrawCanvas();
    if (onActionsChange) {
      onActionsChange(actions);
    }
  }, [actions, layers, zoom, pan, gridMode, activeLayerId]);

  // Redraw complete canvas stack
  const redrawCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear visible space
    ctx.clearRect(0, 0, canvasWidth, canvasHeight);

    // Apply Background templates
    drawBackgroundTemplate(ctx);

    // Draw layers from bottom to top
    // For local simplification, we render all actions sorted, respecting layer properties
    layers.forEach(layer => {
      if (!layer.visible) return;
      ctx.save();
      ctx.globalAlpha = layer.opacity;

      const layerActions = actions.filter(act => act.layerId === layer.id);
      layerActions.forEach(action => {
        drawActionOnContext(ctx, action);
      });

      ctx.restore();
    });
  };

  // Background patterns generator
  const drawBackgroundTemplate = (ctx: CanvasRenderingContext2D) => {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);

    if (gridMode === 'none') return;

    ctx.save();
    ctx.strokeStyle = '#e5e7eb';
    ctx.lineWidth = 0.5;

    if (gridMode === 'light-grid') {
      const step = 25;
      for (let x = 0; x < canvasWidth; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, canvasHeight);
        ctx.stroke();
      }
      for (let y = 0; y < canvasHeight; y += step) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(canvasWidth, y);
        ctx.stroke();
      }
    } else if (gridMode === 'graph') {
      const step = 40;
      ctx.strokeStyle = '#d1d5db';
      ctx.lineWidth = 0.8;
      for (let x = 0; x < canvasWidth; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, canvasHeight);
        ctx.stroke();
      }
      for (let y = 0; y < canvasHeight; y += step) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(canvasWidth, y);
        ctx.stroke();
      }
    } else if (gridMode === 'dots') {
      ctx.fillStyle = '#9ca3af';
      const step = 20;
      for (let x = 10; x < canvasWidth; x += step) {
        for (let y = 10; y < canvasHeight; y += step) {
          ctx.beginPath();
          ctx.arc(x, y, 1, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    ctx.restore();
  };

  // Execute drawing of single action on a given 2D context
  const drawActionOnContext = (ctx: CanvasRenderingContext2D, action: DrawingAction) => {
    ctx.save();
    ctx.strokeStyle = action.color;
    ctx.fillStyle = action.color;
    ctx.lineWidth = action.size;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    
    // Set custom opacity
    if (action.tool === 'highlighter') {
      ctx.globalAlpha = action.opacity * 0.45; // Highlighter has soft touch
    } else {
      ctx.globalAlpha = action.opacity;
    }

    if (action.tool === 'pencil' || action.tool === 'brush' || action.tool === 'marker' || action.tool === 'highlighter' || action.tool === 'eraser') {
      if (action.tool === 'eraser') {
        ctx.strokeStyle = '#ffffff'; // Erase with background color color
      }
      if (action.points.length > 0) {
        ctx.beginPath();
        ctx.moveTo(action.points[0].x, action.points[0].y);
        for (let i = 1; i < action.points.length; i++) {
          ctx.lineTo(action.points[i].x, action.points[i].y);
        }
        ctx.stroke();
      }
    } else if (action.tool === 'shape' && action.shapeType) {
      if (action.points.length >= 2) {
        const start = action.points[0];
        const end = action.points[action.points.length - 1];
        const w = end.x - start.x;
        const h = end.y - start.y;

        ctx.beginPath();
        if (action.shapeType === 'rectangle') {
          ctx.strokeRect(start.x, start.y, w, h);
        } else if (action.shapeType === 'circle') {
          const r = Math.sqrt(w * w + h * h);
          ctx.arc(start.x, start.y, r, 0, Math.PI * 2);
          ctx.stroke();
        } else if (action.shapeType === 'line') {
          ctx.moveTo(start.x, start.y);
          ctx.lineTo(end.x, end.y);
          ctx.stroke();
        } else if (action.shapeType === 'triangle') {
          ctx.moveTo(start.x + w / 2, start.y);
          ctx.lineTo(end.x, end.y);
          ctx.lineTo(start.x, end.y);
          ctx.closePath();
          ctx.stroke();
        }
      }
    } else if (action.tool === 'text' && action.text && action.textPosition) {
      ctx.font = `${action.size * 3}px Inter, sans-serif`;
      ctx.fillText(action.text, action.textPosition.x, action.textPosition.y);
    } else if (action.tool === 'bucket') {
      // Buckets are complex bitmap operators. For vector replay / sync we do a fill pattern. 
      // If we are drawing bucket offline, we execute a simulated full-screen fill.
      // Or we can perform raw flood fill (implemented separately below).
    }

    ctx.restore();
  };

  // Coordinate Conversion (Screen with Pan/Zoom -> 800x600 absolute Canvas coordinates)
  const getCanvasCoords = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>): { x: number; y: number } => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };

    const rect = canvas.getBoundingClientRect();
    let clientX = 0;
    let clientY = 0;

    if ('touches' in e) {
      if (e.touches && e.touches.length > 0) {
        clientX = e.touches[0].clientX;
        clientY = e.touches[0].clientY;
      } else if (e.changedTouches && e.changedTouches.length > 0) {
        clientX = e.changedTouches[0].clientX;
        clientY = e.changedTouches[0].clientY;
      }
    } else {
      clientX = e.clientX;
      clientY = e.clientY;
    }

    // Offset within the visual DOM bounding rect of canvas
    const xOnCanvasScreen = clientX - rect.left;
    const yOnCanvasScreen = clientY - rect.top;

    // Convert to canonical 800x600 coordinate taking care of CSS size AND current Zoom + Pan
    const cssScaleX = canvasWidth / rect.width;
    const cssScaleY = canvasHeight / rect.height;

    // First reverse the CSS scaling
    const canvasX = xOnCanvasScreen * cssScaleX;
    const canvasY = yOnCanvasScreen * cssScaleY;

    // Then account for local zoom and pan: (val - pan) / zoom
    const finalX = (canvasX - pan.x) / zoom;
    const finalY = (canvasY - pan.y) / zoom;

    return { x: Math.round(finalX), y: Math.round(finalY) };
  };

  // Flood Fill bucket implementation
  const floodFill = (startX: number, startY: number, fillColor: string) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const imgData = ctx.getImageData(0, 0, canvasWidth, canvasHeight);
    const data = imgData.data;

    const startIdx = (startY * canvasWidth + startX) * 4;
    const targetR = data[startIdx];
    const targetG = data[startIdx + 1];
    const targetB = data[startIdx + 2];
    const targetA = data[startIdx + 3];

    // Color conversion
    const hexToRgb = (hex: string) => {
      const match = hex.replace('#', '').match(/.{1,2}/g);
      return match ? {
        r: parseInt(match[0], 16),
        g: parseInt(match[1], 16),
        b: parseInt(match[2], 16)
      } : { r: 0, g: 0, b: 0 };
    };

    const fillRGB = hexToRgb(fillColor);

    if (
      Math.abs(targetR - fillRGB.r) < 10 &&
      Math.abs(targetG - fillRGB.g) < 10 &&
      Math.abs(targetB - fillRGB.b) < 10
    ) {
      return; // Already color-matched
    }

    const queue: [number, number][] = [[startX, startY]];
    const visited = new Uint8Array(canvasWidth * canvasHeight);

    while (queue.length > 0) {
      const [currX, currY] = queue.shift()!;
      if (currX < 0 || currX >= canvasWidth || currY < 0 || currY >= canvasHeight) continue;

      const idx = currY * canvasWidth + currX;
      if (visited[idx]) continue;
      visited[idx] = 1;

      const pixelIdx = idx * 4;
      const r = data[pixelIdx];
      const g = data[pixelIdx + 1];
      const b = data[pixelIdx + 2];
      const a = data[pixelIdx + 3];

      // Match check with simple tolerance
      if (
        Math.abs(r - targetR) < 30 &&
        Math.abs(g - targetG) < 30 &&
        Math.abs(b - targetB) < 30 &&
        Math.abs(a - targetA) < 30
      ) {
        data[pixelIdx] = fillRGB.r;
        data[pixelIdx + 1] = fillRGB.g;
        data[pixelIdx + 2] = fillRGB.b;
        data[pixelIdx + 3] = 255;

        queue.push([currX + 1, currY]);
        queue.push([currX - 1, currY]);
        queue.push([currX, currY + 1]);
        queue.push([currX, currY - 1]);
      }
    }

    ctx.putImageData(imgData, 0, 0);

    // Save layer state URL or action
    const bucketAction: DrawingAction = {
      id: 'act_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
      tool: 'bucket',
      color: fillColor,
      size: 1,
      opacity: 1,
      points: [{ x: startX, y: startY }],
      layerId: activeLayerId,
      timestamp: Date.now()
    };

    setActions(prev => [...prev, bucketAction]);
    setRedoStack([]);
  };

  // Drawing event triggers
  const handleStart = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (isLocked || isReplaying) return;

    if (isPanning) return; // ignore drawing when in pan state

    const coords = getCanvasCoords(e);

    if (tool === 'bucket') {
      floodFill(coords.x, coords.y, color);
      return;
    }

    setIsDrawing(true);
    const newPt: DrawingPoint = { x: coords.x, y: coords.y, pressure: 1 };
    setCurrentPoints([newPt]);
    setStartPoint(newPt);

    // If text tool, prompt or draw directly
    if (tool === 'text') {
      const textAction: DrawingAction = {
        id: 'act_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
        tool: 'text',
        color,
        size,
        opacity,
        points: [newPt],
        text: textInput,
        textPosition: { x: coords.x, y: coords.y },
        layerId: activeLayerId,
        timestamp: Date.now()
      };
      setActions(prev => [...prev, textAction]);
      setRedoStack([]);
      setIsDrawing(false);
    }
  };

  const handleMove = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing || isLocked || isReplaying || tool === 'text' || tool === 'bucket') return;

    const coords = getCanvasCoords(e);
    const newPt: DrawingPoint = { x: coords.x, y: coords.y };

    setCurrentPoints(prev => [...prev, newPt]);

    // Live intermediate rendering helper using direct 2D line overlays
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Trigger full redraw of historical state
    redrawCanvas();

    // Overlay current active stroke being drawn
    ctx.save();
    // Translate standard coordinate transforms if Zoom/Pan is applied currently
    ctx.translate(pan.x, pan.y);
    ctx.scale(zoom, zoom);

    ctx.strokeStyle = tool === 'eraser' ? '#ffffff' : color;
    ctx.fillStyle = color;
    ctx.lineWidth = size;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.globalAlpha = tool === 'highlighter' ? opacity * 0.45 : opacity;

    if (tool === 'pencil' || tool === 'brush' || tool === 'marker' || tool === 'highlighter' || tool === 'eraser') {
      ctx.beginPath();
      if (currentPoints.length > 0) {
        ctx.moveTo(currentPoints[0].x, currentPoints[0].y);
        for (let i = 1; i < currentPoints.length; i++) {
          ctx.lineTo(currentPoints[i].x, currentPoints[i].y);
        }
        ctx.lineTo(newPt.x, newPt.y);
      }
      ctx.stroke();
    } else if (tool === 'shape' && startPoint) {
      const w = newPt.x - startPoint.x;
      const h = newPt.y - startPoint.y;

      ctx.beginPath();
      if (shapeType === 'rectangle') {
        ctx.strokeRect(startPoint.x, startPoint.y, w, h);
      } else if (shapeType === 'circle') {
        const r = Math.sqrt(w * w + h * h);
        ctx.arc(startPoint.x, startPoint.y, r, 0, Math.PI * 2);
        ctx.stroke();
      } else if (shapeType === 'line') {
        ctx.moveTo(startPoint.x, startPoint.y);
        ctx.lineTo(newPt.x, newPt.y);
        ctx.stroke();
      } else if (shapeType === 'triangle') {
        ctx.moveTo(startPoint.x + w / 2, startPoint.y);
        ctx.lineTo(newPt.x, newPt.y);
        ctx.lineTo(startPoint.x, newPt.y);
        ctx.closePath();
        ctx.stroke();
      }
    }
    ctx.restore();
  };

  const handleEnd = () => {
    if (!isDrawing) return;
    setIsDrawing(false);

    if (currentPoints.length === 0) return;

    const action: DrawingAction = {
      id: 'act_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
      tool,
      color: tool === 'eraser' ? '#ffffff' : color,
      size,
      opacity,
      points: currentPoints,
      shapeType: tool === 'shape' ? shapeType : undefined,
      layerId: activeLayerId,
      timestamp: Date.now()
    };

    setActions(prev => [...prev, action]);
    setRedoStack([]);
    setCurrentPoints([]);
    setStartPoint(null);
  };

  // Undo / Redo Click actions
  const handleUndo = () => {
    if (actions.length === 0) return;
    const last = actions[actions.length - 1];
    setActions(prev => prev.slice(0, -1));
    setRedoStack(prev => [...prev, last]);
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setRedoStack(prev => prev.slice(0, -1));
    setActions(prev => [...prev, next]);
  };

  const handleClear = () => {
    if (window.confirm("Clear all actions on current canvas?")) {
      setActions([]);
      setRedoStack([]);
      setPan({ x: 0, y: 0 });
      setZoom(1);
    }
  };

  // Real-time animation drawing replay!
  const startDrawingReplay = async () => {
    if (actions.length === 0 || isReplaying) return;
    setIsReplaying(true);

    const originalActions = [...actions];
    setActions([]); // clear

    let index = 0;
    const intervalTime = 1000 / replaySpeed;

    const timer = setInterval(() => {
      if (index >= originalActions.length) {
        clearInterval(timer);
        setIsReplaying(false);
        setActions(originalActions); // restore complete details
        return;
      }

      const nextAction = originalActions[index];
      // Quick incremental drawing step
      setActions(prev => [...prev, nextAction]);
      index++;
    }, intervalTime);
  };

  // Layers controls
  const addLayer = () => {
    const id = 'layer_' + Date.now();
    const newL: CanvasLayer = {
      id,
      name: `Layer ${layers.length + 1}`,
      visible: true,
      opacity: 1
    };
    setLayers(prev => [...prev, newL]);
    setActiveLayerId(id);
  };

  const removeLayer = (id: string) => {
    if (layers.length <= 1) return;
    if (window.confirm("Delete layer? All strokes on this layer will be removed.")) {
      setLayers(prev => prev.filter(l => l.id !== id));
      setActions(prev => prev.filter(act => act.layerId !== id));
      if (activeLayerId === id) {
        const remaining = layers.filter(l => l.id !== id);
        setActiveLayerId(remaining[remaining.length - 1].id);
      }
    }
  };

  const toggleLayerVisibility = (id: string) => {
    setLayers(prev => prev.map(l => l.id === id ? { ...l, visible: !l.visible } : l));
  };

  const setLayerOpacityVal = (id: string, value: number) => {
    setLayers(prev => prev.map(l => l.id === id ? { ...l, opacity: value } : l));
  };

  // Save to PNG download helper
  const downloadPNG = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    // Create secondary temporary canvas to print watermark or merge clean
    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = canvasWidth;
    tempCanvas.height = canvasHeight;
    const tempCtx = tempCanvas.getContext('2d');
    if (!tempCtx) return;

    // Fill clean white background
    tempCtx.fillStyle = '#ffffff';
    tempCtx.fillRect(0, 0, canvasWidth, canvasHeight);

    // Draw active layer items
    layers.forEach(layer => {
      if (!layer.visible) return;
      tempCtx.save();
      tempCtx.globalAlpha = layer.opacity;
      const layerActions = actions.filter(act => act.layerId === layer.id);
      layerActions.forEach(action => {
        drawActionOnContext(tempCtx, action);
      });
      tempCtx.restore();
    });

    // Generate download anchor link
    const dataUrl = tempCanvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.download = `scribble_${Date.now()}.png`;
    link.href = dataUrl;
    link.click();
  };

  // Trigger custom state callback
  const triggerSaveCallback = () => {
    const canvas = canvasRef.current;
    if (!canvas || !onSave) return;
    
    const thumbnail = canvas.toDataURL('image/png', 0.8);
    onSave(thumbnail, actions);
  };

  // Fullscreen trigger
  const toggleFullscreenForm = () => {
    if (!containerRef.current) return;
    
    if (!isFullscreen) {
      if (containerRef.current.requestFullscreen) {
        containerRef.current.requestFullscreen();
      }
      setIsFullscreen(true);
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
      }
      setIsFullscreen(false);
    }
  };

  // Panning trigger
  const handlePanStart = (e: React.MouseEvent<HTMLDivElement> | React.TouchEvent<HTMLDivElement>) => {
    if (!isPanning) return;
    let clientX = 0;
    let clientY = 0;

    if ('touches' in e) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = e.clientX;
      clientY = e.clientY;
    }

    setPanStart({ x: clientX - pan.x, y: clientY - pan.y });
    setIsPanning(true);
  };

  const handlePanMove = (e: React.MouseEvent<HTMLDivElement> | React.TouchEvent<HTMLDivElement>) => {
    if (!isPanning || !panStart) return;
    let clientX = 0;
    let clientY = 0;

    if ('touches' in e) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = e.clientX;
      clientY = e.clientY;
    }

    setPan({
      x: clientX - panStart.x,
      y: clientY - panStart.y
    });
  };

  const handlePanEnd = () => {
    // Keep internal pan coordinates bounding values to make sure canvas doesn't disappear completely
    const bounds = 400;
    setPan(prev => ({
      x: Math.max(-bounds * zoom, Math.min(bounds * zoom, prev.x)),
      y: Math.max(-bounds * zoom, Math.min(bounds * zoom, prev.y))
    }));
  };

  return (
    <div 
      id="drawing-canvas-pane-root"
      ref={containerRef}
      className={`flex flex-col h-full bg-[#fbfbfb] dark:bg-slate-950 border-[3px] border-slate-900 dark:border-slate-800 rounded-3xl overflow-hidden shadow-[8px_8px_0px_rgba(0,0,0,0.15)] dark:shadow-none transition-all ${
        isFullscreen ? 'fixed inset-0 z-50 rounded-none' : 'relative min-h-[580px]'
      }`}
    >
      {/* 1. Header canvas Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 p-3 bg-amber-50/60 dark:bg-slate-900 border-b-[3px] border-slate-900 dark:border-slate-850 z-10 font-bricolage">
        {/* Draw Tools Cluster */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            id="tool-pencil"
            title="Pencil (fine line)"
            onClick={() => { setTool('pencil'); setSize(4); }}
            className={`p-2 rounded-xl border-2 transition-all active:scale-95 ${
              tool === 'pencil' 
                ? 'bg-amber-400 text-slate-950 border-slate-900 dark:border-white shadow-[2px_2px_0px_rgba(0,0,0,1)] scale-105' 
                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-900 dark:hover:border-slate-400 hover:shadow-[2px_2px_0px_rgba(0,0,0,0.85)]'
            }`}
          >
            <Paintbrush className="w-5 h-5 stroke-[2.5]" />
          </button>
          <button
            id="tool-bucket"
            title="Flood Fill Bucket"
            onClick={() => setTool('bucket')}
            className={`p-2 rounded-xl border-2 transition-all active:scale-95 ${
              tool === 'bucket' 
                ? 'bg-amber-400 text-slate-950 border-slate-900 dark:border-white shadow-[2px_2px_0px_rgba(0,0,0,1)] scale-105' 
                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-900 dark:hover:border-slate-400 hover:shadow-[2px_2px_0px_rgba(0,0,0,0.85)]'
            }`}
          >
            <PaintBucket className="w-5 h-5" />
          </button>
          <button
            id="tool-eraser"
            title="Clean Eraser"
            onClick={() => setTool('eraser')}
            className={`p-2 rounded-xl border-2 transition-all active:scale-95 ${
              tool === 'eraser' 
                ? 'bg-amber-400 text-slate-950 border-slate-900 dark:border-white shadow-[2px_2px_0px_rgba(0,0,0,1)] scale-105' 
                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-900 dark:hover:border-slate-400 hover:shadow-[2px_2px_0px_rgba(0,0,0,0.85)]'
            }`}
          >
            <Eraser className="w-5 h-5" />
          </button>
        </div>

        {/* Undo/Redo/Clearing Cluster */}
        <div className="flex items-center gap-1.5">
          <button
            id="undo-btn"
            disabled={actions.length === 0}
            onClick={handleUndo}
            title="Undo"
            className="p-2 border-2 border-slate-200 dark:border-slate-800 hover:border-slate-900 dark:hover:border-white rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-35 transition-all active:scale-95 hover:shadow-[2px_2px_0px_rgba(0,0,0,0.15)]"
          >
            <Undo2 className="w-5 h-5" />
          </button>
          <button
            id="redo-btn"
            disabled={redoStack.length === 0}
            onClick={handleRedo}
            title="Redo"
            className="p-2 border-2 border-slate-200 dark:border-slate-800 hover:border-slate-900 dark:hover:border-white rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-35 transition-all active:scale-95 hover:shadow-[2px_2px_0px_rgba(0,0,0,0.15)]"
          >
            <Redo2 className="w-5 h-5" />
          </button>
          <button
            id="clear-btn"
            onClick={handleClear}
            title="Reset Workspace"
            className="p-2 border-2 border-red-200 dark:border-red-955 hover:border-red-500 rounded-xl text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 transition-all active:scale-95 hover:shadow-[2px_2px_0px_rgba(239,68,68,0.15)]"
          >
            <Trash2 className="w-5 h-5" />
          </button>


        </div>
      </div>

      {/* 2. Style, Sizing, Colors, Layers Panel */}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3 p-3 bg-amber-50/30 dark:bg-slate-950/40 border-b-[3px] border-slate-900 dark:border-slate-850 z-10 font-sans">
        {/* Colors Selector */}
        <div className="relative">
          {/* The active color button */}
          <div className="flex items-center gap-2">
            <button
              id="active-color-toggle-btn"
              type="button"
              onClick={() => {
                setShowColorPickerDropdown(!showColorPickerDropdown);
                setShowBrushSizeDropdown(false);
                setShowOpacityDropdown(false);
                setShowBgDropdown(false);
              }}
              className="flex items-center gap-1.5 px-2.5 py-1.5 bg-white dark:bg-slate-900 border-2 border-slate-900 rounded-xl transition-all active:scale-95 shadow-[3px_3px_0px_rgba(0,0,0,1)] hover:shadow-[1px_1px_0px_rgba(0,0,0,1)] hover:translate-x-[1px] hover:translate-y-[1px]"
            >
              <span 
                className="w-4.5 h-4.5 rounded-full border border-slate-900 shadow-sm block"
                style={{ backgroundColor: color }}
              />
              <ChevronDown className={`w-3.5 h-3.5 text-slate-500 transition-transform ${showColorPickerDropdown ? 'rotate-180' : ''}`} />
            </button>
          </div>

          {/* Collapsed absolute popover menu containing all the colors */}
          {showColorPickerDropdown && (
            <>
              {/* Click outside backdrop */}
              <div 
                className="fixed inset-0 z-40" 
                onClick={() => setShowColorPickerDropdown(false)} 
              />
              
              {/* The actual grid container */}
              <div className="absolute top-11 left-0 z-50 p-3 bg-white dark:bg-slate-900 border-[3px] border-slate-900 dark:border-slate-800 rounded-2xl shadow-[6px_6px_0px_rgba(0,0,0,0.15)] flex flex-col gap-2.5 min-w-[260px]">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 flex justify-between items-center font-mono">
                  <span>Palette Colors</span>
                  <button 
                    onClick={() => setShowColorPickerDropdown(false)} 
                    className="text-slate-400 hover:text-slate-600 font-extrabold text-xs"
                  >
                    ✕
                  </button>
                </div>
                
                <div className="grid grid-cols-5 gap-1.5">
                  {PRESET_COLORS.map(c => (
                    <button
                      key={c}
                      id={`preset-${c.replace('#', '')}`}
                      onClick={() => {
                        setColor(c);
                        setShowColorPickerDropdown(false);
                      }}
                      style={{ backgroundColor: c }}
                      className={`w-7.5 h-7.5 rounded-xl border-2 transition-all hover:scale-110 active:scale-95 ${
                        color.toLowerCase() === c.toLowerCase() 
                          ? 'border-slate-950 dark:border-white ring-2 ring-amber-400 scale-105 shadow-[2px_2px_0px_rgba(0,0,0,1)]' 
                          : 'border-slate-200 dark:border-slate-800 hover:border-slate-900'
                      }`}
                      title={c}
                    />
                  ))}
                </div>

                {/* Dynamic custom color wheel */}
                <div className="border-t border-slate-200 dark:border-slate-800 pt-2.5 flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-slate-500 font-mono uppercase">Custom Color:</span>
                  <div className="flex items-center gap-1.5">
                    <input
                      id="color-wheel"
                      type="color"
                      value={color}
                      onChange={(e) => {
                        setColor(e.target.value);
                        setCustomColor(e.target.value);
                      }}
                      className="w-8 h-6 rounded-lg cursor-pointer border-2 border-slate-900 dark:border-slate-750 p-0 overflow-hidden"
                    />
                    <span className="text-[10px] font-bold font-mono text-slate-600 dark:text-slate-300 uppercase">{color}</span>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Brush Size Dropdown */}
        <div className="relative">
          <button
            id="brush-size-toggle-btn"
            type="button"
            onClick={() => {
              setShowBrushSizeDropdown(!showBrushSizeDropdown);
              setShowOpacityDropdown(false);
              setShowColorPickerDropdown(false);
              setShowBgDropdown(false);
            }}
            className="flex items-center gap-1.5 px-2.5 py-1.5 bg-white dark:bg-slate-900 border-2 border-slate-900 rounded-xl transition-all active:scale-95 shadow-[3px_3px_0px_rgba(0,0,0,1)] hover:shadow-[1px_1px_0px_rgba(0,0,0,1)] hover:translate-x-[1px] hover:translate-y-[1px]"
          >
            <span className="text-xs font-bold font-mono text-slate-800 dark:text-slate-200">
              {size}px
            </span>
            <ChevronDown className={`w-3.5 h-3.5 text-slate-500 transition-transform ${showBrushSizeDropdown ? 'rotate-180' : ''}`} />
          </button>

          {showBrushSizeDropdown && (
            <>
              <div 
                className="fixed inset-0 z-40" 
                onClick={() => setShowBrushSizeDropdown(false)} 
              />
              <div className="absolute top-11 left-0 z-50 p-3 bg-white dark:bg-slate-900 border-[3px] border-slate-900 dark:border-slate-800 rounded-2xl shadow-[6px_6px_0px_rgba(0,0,0,0.15)] flex flex-col gap-2 min-w-[200px]">
                <div className="flex justify-between items-center text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 font-mono">
                  <span>Brush Size</span>
                  <span className="text-slate-700 dark:text-slate-300">{size}px</span>
                </div>
                <input
                  id="brush-size-slider"
                  type="range"
                  min="1"
                  max="50"
                  value={size}
                  onChange={(e) => setSize(parseInt(e.target.value))}
                  className="w-full h-1.5 bg-slate-200 dark:bg-slate-800 rounded-lg appearance-none cursor-pointer accent-amber-500 my-2"
                />
                <div className="flex justify-end">
                  <button
                    onClick={() => setShowBrushSizeDropdown(false)}
                    className="px-2 py-1 text-[10px] font-bold bg-amber-400 hover:bg-amber-500 text-slate-950 border border-slate-900 rounded-lg transition-all"
                  >
                    Done
                  </button>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Opacity Dropdown */}
        <div className="relative">
          <button
            id="brush-opacity-toggle-btn"
            type="button"
            onClick={() => {
              setShowOpacityDropdown(!showOpacityDropdown);
              setShowBrushSizeDropdown(false);
              setShowColorPickerDropdown(false);
              setShowBgDropdown(false);
            }}
            className="flex items-center gap-1.5 px-2.5 py-1.5 bg-white dark:bg-slate-900 border-2 border-slate-900 rounded-xl transition-all active:scale-95 shadow-[3px_3px_0px_rgba(0,0,0,1)] hover:shadow-[1px_1px_0px_rgba(0,0,0,1)] hover:translate-x-[1px] hover:translate-y-[1px]"
          >
            <span className="text-xs font-bold font-mono text-slate-800 dark:text-slate-200">
              {Math.round(opacity * 100)}%
            </span>
            <ChevronDown className={`w-3.5 h-3.5 text-slate-500 transition-transform ${showOpacityDropdown ? 'rotate-180' : ''}`} />
          </button>

          {showOpacityDropdown && (
            <>
              <div 
                className="fixed inset-0 z-40" 
                onClick={() => setShowOpacityDropdown(false)} 
              />
              <div className="absolute top-11 left-0 z-50 p-3 bg-white dark:bg-slate-900 border-[3px] border-slate-900 dark:border-slate-800 rounded-2xl shadow-[6px_6px_0px_rgba(0,0,0,0.15)] flex flex-col gap-2 min-w-[200px]">
                <div className="flex justify-between items-center text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 font-mono">
                  <span>Opacity</span>
                  <span className="text-slate-700 dark:text-slate-300">{Math.round(opacity * 100)}%</span>
                </div>
                <input
                  id="brush-opacity-slider"
                  type="range"
                  min="10"
                  max="100"
                  value={opacity * 100}
                  onChange={(e) => setOpacity(parseInt(e.target.value) / 100)}
                  className="w-full h-1.5 bg-slate-200 dark:bg-slate-800 rounded-lg appearance-none cursor-pointer accent-amber-500 my-2"
                />
                <div className="flex justify-end">
                  <button
                    onClick={() => setShowOpacityDropdown(false)}
                    className="px-2 py-1 text-[10px] font-bold bg-amber-400 hover:bg-amber-500 text-slate-950 border border-slate-900 rounded-lg transition-all"
                  >
                    Done
                  </button>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Canvas helpers: template grid */}
        <div className="relative">
          <button
            id="bg-dropdown-toggle-btn"
            type="button"
            onClick={() => {
              setShowBgDropdown(!showBgDropdown);
              setShowBrushSizeDropdown(false);
              setShowOpacityDropdown(false);
              setShowColorPickerDropdown(false);
            }}
            className="flex items-center gap-1.5 px-2.5 py-1.5 bg-white dark:bg-slate-900 border-2 border-slate-900 rounded-xl transition-all active:scale-95 shadow-[3px_3px_0px_rgba(0,0,0,1)] hover:shadow-[1px_1px_0px_rgba(0,0,0,1)] hover:translate-x-[1px] hover:translate-y-[1px]"
          >
            <span className="text-xs font-bold font-mono text-slate-800 dark:text-slate-200 uppercase">
              {gridMode === 'none' ? 'Plain' : gridMode === 'light-grid' ? 'Grid' : gridMode === 'graph' ? 'Graph' : 'Dots'}
            </span>
            <ChevronDown className={`w-3.5 h-3.5 text-slate-500 transition-transform ${showBgDropdown ? 'rotate-180' : ''}`} />
          </button>

          {showBgDropdown && (
            <>
              <div 
                className="fixed inset-0 z-40" 
                onClick={() => setShowBgDropdown(false)} 
              />
              <div className="absolute top-11 left-0 z-50 p-3 bg-white dark:bg-slate-900 border-[3px] border-slate-900 dark:border-slate-800 rounded-2xl shadow-[6px_6px_0px_rgba(0,0,0,0.15)] flex flex-col gap-2 min-w-[200px]">
                <div className="flex justify-between items-center text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 font-mono">
                  <span>Select Background</span>
                </div>
                
                <div className="flex flex-col gap-1.5 mt-1">
                  {(['none', 'light-grid', 'graph', 'dots'] as const).map(mode => (
                    <button
                      key={mode}
                      id={`bg-mode-${mode}`}
                      onClick={() => {
                        setGridMode(mode);
                        setShowBgDropdown(false);
                      }}
                      className={`w-full text-left py-1.5 px-2.5 rounded-lg text-xs font-bold border transition-colors ${
                        gridMode === mode 
                          ? 'bg-amber-400 text-slate-950 border-slate-900 shadow-[2px_2px_0px_rgba(0,0,0,1)]' 
                          : 'bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-850 hover:border-slate-900 hover:bg-slate-50'
                      }`}
                    >
                      {mode === 'none' ? 'Plain Canvas' : mode === 'light-grid' ? 'Grid Pattern' : mode === 'graph' ? 'Graph Rules' : 'Dotted Sheet'}
                    </button>
                  ))}
                </div>

                <div className="flex justify-end mt-1">
                  <button
                    onClick={() => setShowBgDropdown(false)}
                    className="px-2 py-1 text-[10px] font-bold bg-amber-400 hover:bg-amber-500 text-slate-950 border border-slate-900 rounded-lg transition-all"
                  >
                    Close
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* 3. Interactive drawing canvas stage and layers list sidebar */}
      <div className="flex flex-1 flex-col lg:flex-row relative overflow-hidden">
        
        {/* Canvas Workspace Viewport */}
        <div 
          id="canvas-viewport"
          className={`flex-1 relative overflow-auto flex items-center justify-center p-4 bg-[#fbf6ef] dark:bg-[#0c1524] cursor-${isPanning ? 'grab active:grabbing' : 'default'}`}
          onMouseDown={handlePanStart}
          onMouseMove={handlePanMove}
          onMouseUp={handlePanEnd}
          onMouseLeave={handlePanEnd}
          onTouchStart={handlePanStart}
          onTouchMove={handlePanMove}
          onTouchEnd={handlePanEnd}
        >
          {/* Top-right overlay buttons inside canvas area */}
          <div className="absolute top-3 right-3 z-20 flex items-center gap-1.5">
            <button
              id="fullscreen-mode-toggle"
              onClick={toggleFullscreenForm}
              title={isFullscreen ? 'Exit Full' : 'Fullscreen'}
              className="flex items-center justify-center p-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-900 dark:border-slate-800 text-slate-800 dark:text-slate-300 hover:bg-slate-100 transition-all active:scale-95 shadow-[1.5px_1.5px_0px_rgba(0,0,0,1)] hover:shadow-[0.5px_0.5px_0px_rgba(0,0,0,1)] hover:translate-x-[0.5px] hover:translate-y-[0.5px]"
            >
              {isFullscreen ? <Minimize2 className="w-3.5 h-3.5 stroke-[2]" /> : <Maximize2 className="w-3.5 h-3.5 stroke-[2]" />}
            </button>
            <button
              id="download-png-btn"
              onClick={downloadPNG}
              title="Download PNG"
              className="flex items-center justify-center p-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-900 dark:border-slate-800 text-slate-800 dark:text-slate-300 hover:bg-slate-100 transition-all active:scale-95 shadow-[1.5px_1.5px_0px_rgba(0,0,0,1)] hover:shadow-[0.5px_0.5px_0px_rgba(0,0,0,1)] hover:translate-x-[0.5px] hover:translate-y-[0.5px]"
            >
              <Download className="w-3.5 h-3.5 stroke-[2]" />
            </button>
          </div>

          {/* Outer container supporting matrix scales */}
          <div 
            id="scaled-canvas-frame"
            className="relative bg-white border-[8px] border-amber-900 dark:border-amber-950 rounded-xl shadow-[8px_8px_0px_rgba(0,0,0,0.35)] overflow-hidden transition-shadow"
            style={{ 
              width: `${canvasWidth}px`, 
              height: `${canvasHeight}px`,
              transform: !isPanning ? `translate(${pan.x}px, ${pan.y}px) scale(${zoom})` : 'none',
              transformOrigin: 'center center'
            }}
          >
            <canvas
              id="raw-paint-canvas"
              ref={canvasRef}
              width={canvasWidth}
              height={canvasHeight}
              onMouseDown={handleStart}
              onMouseMove={handleMove}
              onMouseUp={handleEnd}
              onMouseLeave={handleEnd}
              onTouchStart={handleStart}
              onTouchMove={handleMove}
              onTouchEnd={handleEnd}
              className="absolute top-0 left-0 w-full h-full block bg-transparent"
              style={{ touchAction: 'none' }}
            />
          </div>
        </div>

      </div>
    </div>
  );
}
