import React, { useRef, useEffect, useState } from 'react';

const CANVAS_WIDTH = 1200;
const CANVAS_HEIGHT = 600;

export default function CanvasGrid({
  plants, setPlants,
  selectedVegetable, vegetables,
  editingId, setEditingId,
  setToast,
  fieldSize
}) {
  const canvasRef = useRef();
  const [cursorCoords, setCursorCoords] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const pxPerCmBase = CANVAS_WIDTH / fieldSize.width;

  const backgroundColor = '#f1e3c6';
  const gridColor = '#d2b48c';

  const checkValidPlacement = (x, y, spread, ignoreIdx = null) => {
    if (
      x - spread/2 < 0 || y - spread/2 < 0 ||
      x + spread/2 > fieldSize.width || y + spread/2 > fieldSize.height
    ) return false;

    const overlaps = plants.some((p, idx) => {
      if (idx === ignoreIdx) return false;
      const dx = (p.x - x);
      const dy = (p.y - y);
      return Math.hypot(dx, dy) < (p.spread/2 + spread/2);
    });
    return !overlaps;
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    canvas.width = CANVAS_WIDTH;
    canvas.height = CANVAS_HEIGHT;

    const pxPerCm = pxPerCmBase * zoom;

    ctx.fillStyle = backgroundColor;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    for (let x = 0; x <= fieldSize.width; x += 10) {
      ctx.strokeStyle = gridColor;
      ctx.lineWidth = x % 100 === 0 ? 1.5 : 0.8;
      ctx.beginPath();
      ctx.moveTo(x * pxPerCm, 0);
      ctx.lineTo(x * pxPerCm, fieldSize.height * pxPerCm);
      ctx.stroke();
    }
    for (let y = 0; y <= fieldSize.height; y += 10) {
      ctx.strokeStyle = gridColor;
      ctx.lineWidth = y % 100 === 0 ? 1.5 : 0.8;
      ctx.beginPath();
      ctx.moveTo(0, y * pxPerCm);
      ctx.lineTo(fieldSize.width * pxPerCm, y * pxPerCm);
      ctx.stroke();
    }

    plants.forEach((p) => {
      ctx.fillStyle = 'rgba(0,150,0,0.2)';
      ctx.strokeStyle = 'green';
      ctx.beginPath();
      ctx.arc(p.x * pxPerCm, p.y * pxPerCm, p.spread/2 * pxPerCm, 0, Math.PI*2);
      ctx.fill();
      ctx.stroke();

      if (p.image) {
        const img = new Image();
        img.src = p.image;
        img.onload = () => {
          const size = 20 * zoom;
          ctx.drawImage(img, p.x * pxPerCm - size/2, p.y * pxPerCm - size/2, size, size);
        };
      } else {
        ctx.beginPath();
        ctx.arc(p.x * pxPerCm, p.y * pxPerCm, 3, 0, Math.PI*2);
        ctx.fillStyle = 'green';
        ctx.fill();
      }
    });

    if (selectedVegetable !== null && vegetables[selectedVegetable]) {
      const veg = vegetables[selectedVegetable];
      const valid = checkValidPlacement(cursorCoords.x, cursorCoords.y, veg.spread);
      ctx.strokeStyle = valid ? 'rgba(0,180,0,0.9)' : 'rgba(200,0,0,0.9)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.arc(cursorCoords.x * pxPerCm, cursorCoords.y * pxPerCm, veg.spread/2 * pxPerCm, 0, Math.PI*2);
      ctx.stroke();
      ctx.setLineDash([]);
    } else if (editingId !== null && plants[editingId]) {
      const plant = plants[editingId];
      const valid = checkValidPlacement(cursorCoords.x, cursorCoords.y, plant.spread, editingId);
      ctx.strokeStyle = valid ? 'rgba(0,180,0,0.9)' : 'rgba(200,0,0,0.9)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.arc(cursorCoords.x * pxPerCm, cursorCoords.y * pxPerCm, plant.spread/2 * pxPerCm, 0, Math.PI*2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.strokeStyle = '#333';
    ctx.lineWidth = 2;
    ctx.strokeRect(0, 0, fieldSize.width * pxPerCm, fieldSize.height * pxPerCm);
  }, [plants, cursorCoords, selectedVegetable, vegetables, editingId, fieldSize, zoom, pxPerCmBase]);

  const handleMouseMove = (e) => {
    const rect = canvasRef.current.getBoundingClientRect();
    let x = (e.clientX - rect.left) / (pxPerCmBase * zoom);
    let y = (e.clientY - rect.top) / (pxPerCmBase * zoom);

    x = Math.max(0, Math.min(fieldSize.width, x));
    y = Math.max(0, Math.min(fieldSize.height, y));
    setCursorCoords({ x, y });
  };

  const handleClick = () => {
    if (selectedVegetable !== null && vegetables[selectedVegetable]) {
      const veg = vegetables[selectedVegetable];
      if (!checkValidPlacement(cursorCoords.x, cursorCoords.y, veg.spread)) {
        setToast({ visible: true, message: "⚠️ Invalid placement!" });
        setTimeout(() => setToast({ visible: false, message: "" }), 2000);
        return;
      }
      setPlants(prev => [...prev, { ...veg, x: cursorCoords.x, y: cursorCoords.y }]);
    } else if (editingId !== null && plants[editingId]) {
      const plant = plants[editingId];
      if (!checkValidPlacement(cursorCoords.x, cursorCoords.y, plant.spread, editingId)) {
        setToast({ visible: true, message: "⚠️ Invalid move!" });
        setTimeout(() => setToast({ visible: false, message: "" }), 2000);
        return;
      }
      setPlants(prev => prev.map((p, idx) =>
        idx === editingId ? { ...p, x: cursorCoords.x, y: cursorCoords.y } : p
      ));
      setEditingId(null);
      setToast({ visible: true, message: "✅ Plant moved!" });
      setTimeout(() => setToast({ visible: false, message: "" }), 2000);
    }
  };

  return (
    <div style={{ position: 'relative', width: CANVAS_WIDTH, height: CANVAS_HEIGHT, margin: 'auto' }}>
      <canvas
        ref={canvasRef}
        onMouseMove={handleMouseMove}
        onClick={handleClick}
        style={{ cursor: 'crosshair', width: '100%', height: '100%' }}
      />
      <div style={{
        position: 'absolute', bottom: 12, right: 12,
        background: '#d2b48c',
        padding: '6px 8px',
        borderRadius: '8px',
        boxShadow: '0 2px 5px rgba(0,0,0,0.3)',
        display: 'flex',
        alignItems: 'center',
        gap: '6px'
      }}>
        <button
          onClick={() => setZoom(z => Math.max(0.5, z - 0.1))}
          style={{
            background: '#fff8ee',
            border: '1px solid #a67c52',
            borderRadius: '4px',
            padding: '2px 6px',
            cursor: 'pointer',
            fontSize: '1.2rem'
          }}
        >−</button>
        <span style={{ fontFamily: 'monospace', fontSize: '0.9rem' }}>
          {Math.round(zoom * 100)}%
        </span>
        <button
          onClick={() => setZoom(z => Math.min(2, z + 0.1))}
          style={{
            background: '#fff8ee',
            border: '1px solid #a67c52',
            borderRadius: '4px',
            padding: '2px 6px',
            cursor: 'pointer',
            fontSize: '1.2rem'
          }}
        >+</button>
      </div>
      <div style={{
        position: 'absolute',
        bottom: 12, left: 12,
        background: '#d2b48c',
        padding: '4px 8px',
        borderRadius: '6px',
        fontFamily: 'monospace',
        fontSize: '0.85rem',
        boxShadow: '0 2px 4px rgba(0,0,0,0.2)'
      }}>
        X:{cursorCoords.x.toFixed(1)}cm&nbsp; Y:{cursorCoords.y.toFixed(1)}cm
      </div>
    </div>
  );
}
