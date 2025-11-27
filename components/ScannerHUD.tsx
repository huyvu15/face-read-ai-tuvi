import React, { useEffect, useRef } from 'react';
import { ScanState, FaceData, BiometricAnalysis } from '../types';

interface ScannerHUDProps {
  scanState: ScanState;
  faceData: FaceData | null;
  analysisData: BiometricAnalysis | null;
  videoWidth: number;
  videoHeight: number;
  gatheringStatus?: string;
}

const ScannerHUD: React.FC<ScannerHUDProps> = ({ 
  scanState, 
  faceData, 
  analysisData, 
  videoWidth, 
  videoHeight,
  gatheringStatus = ""
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  // Use refs to hold latest data for the animation loop
  const dataRef = useRef({
    scanState,
    faceData,
    analysisData,
    videoWidth,
    videoHeight,
    gatheringStatus
  });

  useEffect(() => {
    dataRef.current = { scanState, faceData, analysisData, videoWidth, videoHeight, gatheringStatus };
  }, [scanState, faceData, analysisData, videoWidth, videoHeight, gatheringStatus]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let rotationAngle = 0;
    let scanLineY = 0; // For scanline effect

    const render = () => {
      const { scanState, faceData, analysisData, videoWidth, videoHeight, gatheringStatus } = dataRef.current;
      const time = Date.now() * 0.002;
      
      if (canvas.width !== window.innerWidth || canvas.height !== window.innerHeight) {
          canvas.width = window.innerWidth;
          canvas.height = window.innerHeight;
      }

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Coordinate Calculator for Object-Cover Video with Mirroring
      const getScreenCoord = (normalizedX: number, normalizedY: number) => {
          if (videoWidth === 0 || videoHeight === 0) return { x: 0, y: 0 };

          const screenW = canvas.width;
          const screenH = canvas.height;
          const scale = Math.max(screenW / videoWidth, screenH / videoHeight);
          const displayedW = videoWidth * scale;
          const displayedH = videoHeight * scale;
          const offsetX = (screenW - displayedW) / 2;
          const offsetY = (screenH - displayedH) / 2;

          // Flip X for Mirror Effect
          const finalX = (1 - normalizedX); 
          
          return {
              x: (finalX * displayedW) + offsetX,
              y: (normalizedY * displayedH) + offsetY
          };
      };

      const connect = (idx1: number, idx2: number, color: string, width: number = 1.5) => {
        if (!faceData || !faceData.landmarks[idx1] || !faceData.landmarks[idx2]) return;
        const p1 = faceData.landmarks[idx1];
        const p2 = faceData.landmarks[idx2];
        const s1 = getScreenCoord(p1.x, p1.y);
        const s2 = getScreenCoord(p2.x, p2.y);
        ctx.beginPath();
        ctx.moveTo(s1.x, s1.y);
        ctx.lineTo(s2.x, s2.y);
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.stroke();
      };

      // === DRAW SEARCHING STATE ===
      if (!faceData || scanState === ScanState.SEARCHING || scanState === ScanState.LOADING_MODEL) {
          const cx = canvas.width / 2;
          const cy = canvas.height / 2;
          
          if (scanState === ScanState.SEARCHING) {
              const radius = 100;
              ctx.beginPath();
              ctx.strokeStyle = 'rgba(6, 182, 212, 0.3)';
              ctx.lineWidth = 1;
              ctx.setLineDash([10, 10]);
              ctx.arc(cx, cy, radius, 0, Math.PI * 2);
              ctx.stroke();
              ctx.setLineDash([]);
              
              ctx.beginPath();
              ctx.strokeStyle = '#06b6d4';
              ctx.lineWidth = 2;
              ctx.arc(cx, cy, radius + 10, time, time + 1.2);
              ctx.stroke();
              
              const scanH = Math.sin(time * 2) * radius;
              ctx.beginPath();
              ctx.moveTo(cx - radius, cy + scanH);
              ctx.lineTo(cx + radius, cy + scanH);
              ctx.strokeStyle = 'rgba(6, 182, 212, 0.8)';
              ctx.lineWidth = 2;
              ctx.stroke();
          }
          animationFrameId = requestAnimationFrame(render);
          return;
      }

      // === DRAW MESH ===
      const isAnalyzing = scanState === ScanState.SCANNING;
      // During GATHERING, turn mesh to yellow/orange to indicate busy
      const isGathering = scanState === ScanState.GATHERING || scanState === ScanState.LOCKED;
      
      let mainColor = '#06b6d4';
      let meshColor = 'rgba(6, 182, 212, 0.3)';

      if (isAnalyzing) {
          mainColor = '#f472b6';
          meshColor = 'rgba(244, 114, 182, 0.4)';
      } else if (isGathering) {
          mainColor = '#facc15'; // Yellow
          meshColor = 'rgba(250, 204, 21, 0.3)';
      }

      // Contour
      connect(10, 338, mainColor, 2); connect(338, 297, mainColor, 2); connect(297, 332, mainColor, 2); 
      connect(332, 284, mainColor, 2); connect(284, 251, mainColor, 2); connect(251, 389, mainColor, 2); 
      connect(389, 356, mainColor, 2); connect(356, 454, mainColor, 2); connect(454, 323, mainColor, 2); 
      connect(323, 361, mainColor, 2); connect(361, 288, mainColor, 2); connect(288, 397, mainColor, 2); 
      connect(397, 365, mainColor, 2); connect(365, 379, mainColor, 2); connect(379, 378, mainColor, 2); 
      connect(378, 400, mainColor, 2); connect(400, 377, mainColor, 2); connect(377, 152, mainColor, 2); 
      connect(152, 148, mainColor, 2); connect(148, 176, mainColor, 2); connect(176, 149, mainColor, 2); 
      connect(149, 150, mainColor, 2); connect(150, 136, mainColor, 2); connect(136, 172, mainColor, 2); 
      connect(172, 58, mainColor, 2); connect(58, 132, mainColor, 2); connect(132, 93, mainColor, 2); 
      connect(93, 234, mainColor, 2); connect(234, 127, mainColor, 2); connect(127, 162, mainColor, 2); 
      connect(162, 21, mainColor, 2); connect(21, 54, mainColor, 2); connect(54, 103, mainColor, 2); 
      connect(103, 67, mainColor, 2); connect(67, 109, mainColor, 2); connect(109, 10, mainColor, 2);

      // Features
      connect(70, 63, meshColor); connect(63, 105, meshColor); connect(105, 66, meshColor);
      connect(336, 296, meshColor); connect(296, 334, meshColor); connect(334, 293, meshColor);
      connect(168, 6, meshColor); connect(6, 197, meshColor); connect(197, 195, meshColor); connect(195, 5, meshColor);
      connect(61, 146, mainColor); connect(146, 91, mainColor); connect(91, 181, mainColor); connect(181, 84, mainColor); 
      connect(84, 17, mainColor); connect(17, 314, mainColor); connect(314, 405, mainColor); connect(405, 321, mainColor);
      connect(321, 375, mainColor); connect(375, 291, mainColor);
      connect(226, 130, meshColor); connect(446, 359, meshColor);

      [1, 4, 168, 197, 152, 61, 291, 199].forEach(idx => {
          if(!faceData.landmarks[idx]) return;
          const p = faceData.landmarks[idx];
          const s = getScreenCoord(p.x, p.y);
          ctx.fillStyle = isGathering ? "#facc15" : (isAnalyzing ? "#fff" : "#a5f3fc");
          ctx.fillRect(s.x - 2, s.y - 2, 4, 4);
      });

      // === BOUNDING BOX ===
      const landmarks = faceData.landmarks;
      const xs = landmarks.map(l => l.x);
      const ys = landmarks.map(l => l.y);
      const rawMinX = Math.min(...xs);
      const rawMaxX = Math.max(...xs);
      const rawMinY = Math.min(...ys);
      const rawMaxY = Math.max(...ys);

      const screenTopLeft = getScreenCoord(rawMaxX, rawMinY);
      const screenBottomRight = getScreenCoord(rawMinX, rawMaxY);
      const boxX = screenTopLeft.x;
      const boxY = screenTopLeft.y;
      const boxW = screenBottomRight.x - screenTopLeft.x;
      const boxH = screenBottomRight.y - screenTopLeft.y;

      // Draw Corners
      ctx.strokeStyle = mainColor;
      ctx.lineWidth = 2;
      const cornerLen = 20;
      ctx.beginPath(); ctx.moveTo(boxX, boxY + cornerLen); ctx.lineTo(boxX, boxY); ctx.lineTo(boxX + cornerLen, boxY); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(boxX + boxW - cornerLen, boxY); ctx.lineTo(boxX + boxW, boxY); ctx.lineTo(boxX + boxW, boxY + cornerLen); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(boxX + boxW, boxY + boxH - cornerLen); ctx.lineTo(boxX + boxW, boxY + boxH); ctx.lineTo(boxX + boxW - cornerLen, boxY + boxH); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(boxX + cornerLen, boxY + boxH); ctx.lineTo(boxX, boxY + boxH); ctx.lineTo(boxX, boxY + boxH - cornerLen); ctx.stroke();

      // === DRAW GATHERING STATUS & SPECIAL EFFECTS ===
      if (isGathering && gatheringStatus) {
         // Update rotation
         rotationAngle += 0.05;
         const cx = boxX + boxW/2;
         const cy = boxY + boxH/2;
         const r = Math.max(boxW, boxH) * 0.7;
         
         // Text status
         ctx.font = `bold 16px 'Orbitron', sans-serif`;
         ctx.fillStyle = "#facc15";
         ctx.textAlign = "center";
         ctx.fillText(gatheringStatus, cx, boxY - 30);
         
         // SPECIAL EFFECTS BASED ON PHASE
         if (gatheringStatus.includes("TỶ LỆ VÀNG")) {
             // Golden Ratio Effect: Fibonacci-like rectangle/spiral
             ctx.beginPath();
             ctx.strokeStyle = "rgba(250, 204, 21, 0.8)";
             ctx.lineWidth = 1;
             ctx.rect(boxX, boxY, boxW, boxH);
             // Draw vertical golden ratio division
             const gr = 0.618;
             ctx.moveTo(boxX + boxW * gr, boxY);
             ctx.lineTo(boxX + boxW * gr, boxY + boxH);
             // Draw horizontal
             ctx.moveTo(boxX, boxY + boxH * gr);
             ctx.lineTo(boxX + boxW, boxY + boxH * gr);
             ctx.stroke();
             
             // Text
             ctx.font = "10px monospace";
             ctx.fillText("PHI: 1.618... DETECTED", cx, boxY + boxH + 20);

         } else if (gatheringStatus.includes("KHÍ SẮC")) {
             // Aura Effect: Multi-layered glowing circle
             const pulse = Math.sin(Date.now() * 0.01) * 5;
             ctx.beginPath();
             ctx.arc(cx, cy, r + 10 + pulse, 0, Math.PI * 2);
             ctx.strokeStyle = `rgba(0, 255, 255, 0.5)`;
             ctx.lineWidth = 2;
             ctx.stroke();
             
             ctx.beginPath();
             ctx.arc(cx, cy, r + 25 - pulse, 0, Math.PI * 2);
             ctx.strokeStyle = `rgba(255, 0, 255, 0.5)`;
             ctx.lineWidth = 2;
             ctx.stroke();

         } else {
            // Default Loading Circle
            ctx.beginPath();
            ctx.arc(cx, cy, r, rotationAngle, rotationAngle + Math.PI);
            ctx.strokeStyle = "rgba(250, 204, 21, 0.6)";
            ctx.lineWidth = 2;
            ctx.stroke();

            ctx.beginPath();
            ctx.arc(cx, cy, r + 10, -rotationAngle, -rotationAngle + Math.PI/2);
            ctx.strokeStyle = "rgba(250, 204, 21, 0.4)";
            ctx.stroke();
         }
         
         // Vertical Scanline (Laser)
         scanLineY = (scanLineY + 5) % boxH;
         ctx.beginPath();
         ctx.moveTo(boxX - 10, boxY + scanLineY);
         ctx.lineTo(boxX + boxW + 10, boxY + scanLineY);
         ctx.strokeStyle = "rgba(0, 255, 0, 0.6)";
         ctx.lineWidth = 2;
         ctx.shadowBlur = 10;
         ctx.shadowColor = "#0f0";
         ctx.stroke();
         ctx.shadowBlur = 0;
         
         ctx.font = `12px 'Rajdhani', sans-serif`;
         ctx.fillStyle = "#fff";
         ctx.textAlign = "center";
         ctx.fillText("VUI LÒNG GIỮ YÊN", cx, boxY - 15);
         ctx.textAlign = "left";
      }

      // === DRAW AR RESULTS ===
      if (scanState === ScanState.COMPLETE && analysisData) {
          const fontSize = Math.max(14, canvas.width / 70);
          const lineHeight = fontSize * 1.4;
          const padding = 12;
          
          let uiX = boxX + boxW + 20;
          let uiY = boxY;
          if (uiX + 220 > canvas.width) uiX = boxX - 220; 
          uiY = Math.max(20, Math.min(canvas.height - 300, uiY));

          // Archetype
          ctx.font = `bold ${fontSize}px 'Orbitron', sans-serif`;
          ctx.fillStyle = "#facc15"; 
          ctx.textAlign = "center";
          ctx.shadowColor = "rgba(0,0,0,0.8)";
          ctx.shadowBlur = 4;
          ctx.fillText(`[ ${analysisData.archetype.toUpperCase()} ]`, boxX + boxW/2, boxY - 15);
          ctx.textAlign = "left"; 
          ctx.shadowBlur = 0;

          // Stats Box
          ctx.fillStyle = "rgba(5, 10, 20, 0.9)";
          ctx.strokeStyle = "#06b6d4";
          ctx.lineWidth = 1;
          
          const verticalSpacing = 60; 
          const statsBoxH = verticalSpacing * 2 + 20;
          const statsBoxW = 200;
          
          ctx.fillRect(uiX, uiY, statsBoxW, statsBoxH);
          ctx.strokeRect(uiX, uiY, statsBoxW, statsBoxH);

          // Link line
          ctx.beginPath();
          ctx.moveTo(uiX > boxX ? uiX : uiX + statsBoxW, uiY + 20);
          ctx.lineTo(uiX > boxX ? boxX + boxW : boxX, boxY + 20);
          ctx.strokeStyle = "rgba(6, 182, 212, 0.5)";
          ctx.stroke();

          const drawStat = (label: string, value: string, color: string, x: number, y: number) => {
             // Use Inter/Arial for labels to ensure Vietnamese readability if needed, though labels are usually simple
             ctx.font = `bold ${fontSize * 0.8}px 'Inter', sans-serif`;
             ctx.fillStyle = "#94a3b8"; 
             ctx.fillText(label, x, y);
             // Keep Orbitron for numbers
             ctx.font = `bold ${fontSize * 1.3}px 'Orbitron', sans-serif`;
             ctx.fillStyle = color; 
             ctx.fillText(value, x, y + lineHeight);
          };

          drawStat("TUỔI DỰ ĐOÁN", analysisData.estimatedAge.toString() + " TUỔI", "#06b6d4", uiX + padding, uiY + 25);
          drawStat("CHỈ SỐ HẤP DẪN", analysisData.beautyScore + "/100", "#f472b6", uiX + padding, uiY + 25 + verticalSpacing);

          // Quote Box (Bottom)
          const quoteY = boxY + boxH + 40;
          // Use Inter for Quote to handle Vietnamese accents properly
          ctx.font = `italic ${fontSize}px 'Inter', sans-serif`;
          
          // Wrap Text Logic
          const maxQw = Math.min(400, canvas.width - 40);
          const words = analysisData.lifeQuote.split(' ');
          let lines = [];
          let currentLine = words[0];

          for (let i = 1; i < words.length; i++) {
              let width = ctx.measureText(currentLine + " " + words[i]).width;
              if (width < maxQw) {
                  currentLine += " " + words[i];
              } else {
                  lines.push(currentLine);
                  currentLine = words[i];
              }
          }
          lines.push(currentLine);

          const qBoxW = maxQw + 40;
          const qBoxH = (lines.length * lineHeight) + 30;
          
          let qBoxX = boxX + boxW/2 - qBoxW/2;
          qBoxX = Math.max(10, Math.min(canvas.width - qBoxW - 10, qBoxX));

          ctx.fillStyle = "rgba(0, 0, 0, 0.85)";
          ctx.strokeStyle = "#ffffff";
          ctx.fillRect(qBoxX, quoteY, qBoxW, qBoxH);
          ctx.strokeRect(qBoxX, quoteY, qBoxW, qBoxH);

          ctx.fillStyle = "#ffffff";
          ctx.textAlign = "center";
          
          lines.forEach((line, index) => {
             ctx.fillText(line, qBoxX + qBoxW/2, quoteY + 25 + (index * lineHeight));
          });
          
          ctx.textAlign = "left";
      }

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, [faceData, scanState, analysisData, videoWidth, videoHeight, gatheringStatus]);

  return <canvas ref={canvasRef} className="absolute inset-0 z-20 pointer-events-none" />;
};

export default ScannerHUD;