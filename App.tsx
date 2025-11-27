import React, { useRef, useState, useEffect } from 'react';
import { BiometricAnalysis, ScanState, FaceData } from './types';
import { analyzeFace } from './services/geminiService';
import ScannerHUD from './components/ScannerHUD';
import PhysiognomyPanel from './components/PhysiognomyPanel';
import CyberLoading from './components/CyberLoading';
import { FilesetResolver, FaceLandmarker } from "@mediapipe/tasks-vision";

const App: React.FC = () => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  const [scanState, setScanState] = useState<ScanState>(ScanState.LOADING_MODEL);
  // Ref to track scanState in async closures (callbacks, timeouts, RAF)
  const scanStateRef = useRef<ScanState>(ScanState.LOADING_MODEL);

  const [faceData, setFaceData] = useState<FaceData | null>(null);
  const [result, setResult] = useState<BiometricAnalysis | null>(null);
  const [streamError, setStreamError] = useState<string | null>(null);
  const [videoSize, setVideoSize] = useState<{width: number, height: number}>({ width: 0, height: 0 });
  const [modelLoaded, setModelLoaded] = useState(false);
  const [gatheringStatus, setGatheringStatus] = useState<string>("");
  const [showPanel, setShowPanel] = useState(false);
  const [scanMeta, setScanMeta] = useState<{ recordId: string; s3Url: string } | null>(null);
  
  const faceLandmarkerRef = useRef<FaceLandmarker | null>(null);
  const isScannedRef = useRef<boolean>(false);
  const lockTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const requestRef = useRef<number | null>(null);

  // Sync ref with state
  useEffect(() => {
    scanStateRef.current = scanState;
  }, [scanState]);

  // Initialize MediaPipe
  useEffect(() => {
    const loadModel = async () => {
      try {
        console.log("Loading MediaPipe Vision Tasks...");
        const filesetResolver = await FilesetResolver.forVisionTasks(
          "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.0/wasm"
        );
        
        faceLandmarkerRef.current = await FaceLandmarker.createFromOptions(filesetResolver, {
          baseOptions: {
            modelAssetPath: `https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task`,
            delegate: "GPU"
          },
          outputFaceBlendshapes: false,
          runningMode: "VIDEO",
          numFaces: 1,
          minFaceDetectionConfidence: 0.5,
          minTrackingConfidence: 0.5
        });
        
        console.log("FaceLandmarker loaded successfully.");
        setModelLoaded(true);
        setScanState(ScanState.SEARCHING);
      } catch (err) {
        console.error("Failed to load FaceLandmarker:", err);
        setStreamError("Hệ thống AI chưa sẵn sàng. Vui lòng tải lại trang.");
      }
    };
    loadModel();
  }, []);

  // Initialize Camera (only after model is loaded)
  useEffect(() => {
    if (!modelLoaded) return;

    const startCamera = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ 
          video: { 
            facingMode: "user",
            width: { ideal: 1280 },
            height: { ideal: 720 }
          } 
        });
        
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } catch (err) {
        setStreamError("Không thể kết nối máy ảnh. Vui lòng kiểm tra quyền truy cập.");
        console.error(err);
      }
    };

    startCamera();

    return () => {
       if (requestRef.current) cancelAnimationFrame(requestRef.current);
       if (videoRef.current && videoRef.current.srcObject) {
         const stream = videoRef.current.srcObject as MediaStream;
         stream.getTracks().forEach(track => track.stop());
       }
       if (lockTimerRef.current) clearTimeout(lockTimerRef.current);
    };
  }, [modelLoaded]);

  const handleVideoLoaded = () => {
    if (videoRef.current) {
        console.log("Video metadata loaded:", videoRef.current.videoWidth, videoRef.current.videoHeight);
        setVideoSize({
            width: videoRef.current.videoWidth,
            height: videoRef.current.videoHeight
        });
        videoRef.current.play().catch(e => console.error("Play error:", e));
        startPredictionLoop();
    }
  };

  const startPredictionLoop = () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);

      const predict = async () => {
          const video = videoRef.current;
          const landmarker = faceLandmarkerRef.current;

          if (video && landmarker && !video.paused && !video.ended) {
              if (video.videoWidth > 0 && video.videoHeight > 0) {
                  try {
                      // Use performance.now() for accurate timing
                      const startTime = performance.now();
                      const result = landmarker.detectForVideo(video, startTime);

                      if (result.faceLandmarks.length > 0) {
                          const landmarks = result.faceLandmarks[0];
                          
                          // Calculate bounding box
                          const xs = landmarks.map(l => l.x);
                          const ys = landmarks.map(l => l.y);
                          const minX = Math.min(...xs);
                          const maxX = Math.max(...xs);
                          const minY = Math.min(...ys);
                          const maxY = Math.max(...ys);

                          setFaceData({
                              landmarks: landmarks,
                              boundingBox: {
                                  x: minX,
                                  y: minY,
                                  width: maxX - minX,
                                  height: maxY - minY
                              }
                          });

                          // AUTO TRIGGER LOGIC
                          if (!isScannedRef.current) {
                              // Use ref to avoid stale closure issues
                              if (scanStateRef.current === ScanState.SEARCHING) {
                                  setScanState(ScanState.LOCKED);
                                  // Wait a moment before starting data gathering
                                  if (!lockTimerRef.current) {
                                      lockTimerRef.current = setTimeout(() => {
                                          startGatheringSequence();
                                      }, 800); // Reduced lock time slightly
                                  }
                              }
                          }
                      } else {
                          // Lost face
                          setFaceData(null);
                          if (!isScannedRef.current && (scanStateRef.current === ScanState.LOCKED || scanStateRef.current === ScanState.GATHERING)) {
                              // If we lose face during gathering, reset (or pause)
                              setScanState(ScanState.SEARCHING);
                              setGatheringStatus("");
                              if (lockTimerRef.current) {
                                  clearTimeout(lockTimerRef.current);
                                  lockTimerRef.current = null;
                              }
                          }
                      }
                  } catch (e) {
                      console.warn("Prediction error:", e);
                  }
              }
          }
          requestRef.current = requestAnimationFrame(predict);
      };
      requestRef.current = requestAnimationFrame(predict);
  };

  const startGatheringSequence = () => {
      if (isScannedRef.current) return;
      
      setScanState(ScanState.GATHERING);
      
      // Step 1: Bone Structure (Detailed Scan)
      // Increased time to 2.5s
      setGatheringStatus("QUÉT CẤU TRÚC XƯƠNG...");
      
      setTimeout(() => {
          // Check ref instead of state to ensure we have the latest value and avoid TS errors about non-overlapping types
          if (!isScannedRef.current && scanStateRef.current !== ScanState.SEARCHING) {
              // Step 2: Golden Ratio (Geometry Check)
              // Increased time to 2.5s
              setGatheringStatus("PHÂN TÍCH TỶ LỆ VÀNG...");
              
              setTimeout(() => {
                  if (!isScannedRef.current && scanStateRef.current !== ScanState.SEARCHING) {
                      // Step 3: Aura/Skin (Energy Check)
                      // Increased time to 2.5s
                      setGatheringStatus("ĐO LƯỜNG KHÍ SẮC...");

                      setTimeout(() => {
                          if (!isScannedRef.current && scanStateRef.current !== ScanState.SEARCHING) {
                               // Step 4: Sync (Finalizing)
                               // Increased time to 2s
                              setGatheringStatus("ĐỒNG BỘ HÓA NGŨ QUAN...");
                              
                              setTimeout(() => {
                                  if (!isScannedRef.current && scanStateRef.current !== ScanState.SEARCHING) {
                                      handleAutoScan();
                                  }
                              }, 2000); // Final check before upload
                          }
                      }, 2500); // Wait for Aura
                  }
              }, 2500); // Wait for Golden Ratio
          }
      }, 2500); // Wait for Bone Structure
  };

  const handleAutoScan = async () => {
    if (isScannedRef.current) return;
    isScannedRef.current = true;
    if (lockTimerRef.current) clearTimeout(lockTimerRef.current);
    
    // Capture immediately before showing loading screen
    await captureAndProcess();
  };

  const captureAndProcess = async () => {
    if (!videoRef.current || !canvasRef.current) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');

    if (!ctx) return;

    setScanState(ScanState.SCANNING); // Show VR Loading Screen

    // Capture frame at video resolution
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const base64Image = canvas.toDataURL('image/jpeg', 0.85);

    try {
      const scanResponse = await analyzeFace(base64Image);
      
      // Artificial delay if API is too fast, to show off the loading animation
      setTimeout(() => {
          setResult(scanResponse.analysis);
          setScanMeta({ recordId: scanResponse.recordId, s3Url: scanResponse.s3Url });
          setScanState(ScanState.COMPLETE);
          setShowPanel(true); // Auto show panel
      }, 2500);
      
    } catch (error) {
      console.error(error);
      setScanState(ScanState.ERROR);
      setTimeout(() => {
          isScannedRef.current = false;
          setResult(null);
          setScanMeta(null);
          setScanState(ScanState.SEARCHING);
      }, 3000);
    }
  };

  const forceReset = () => {
    if (lockTimerRef.current) clearTimeout(lockTimerRef.current);
    lockTimerRef.current = null;
    isScannedRef.current = false;
    setResult(null);
    setScanMeta(null);
    setGatheringStatus("");
    setScanState(ScanState.SEARCHING);
    setShowPanel(false);
  };

  return (
    <div className="relative w-full h-screen bg-black overflow-hidden flex flex-col items-center justify-center">
      {/* Header Author Credit - LOWER Z-INDEX (40) TO BE BEHIND PANEL (70) */}
      <a 
        href="https://www.facebook.com/messages/t/6617413475047179" 
        target="_blank" 
        rel="noopener noreferrer"
        className="absolute top-0 left-0 w-full z-40 flex flex-col items-center justify-start pt-2 pb-6 bg-gradient-to-b from-black/90 to-transparent cursor-pointer group hover:opacity-90 transition-all"
      >
        <div className="flex flex-col items-center bg-cyan-950/40 backdrop-blur-md border border-cyan-500/30 rounded-full px-6 py-1.5 hover:bg-cyan-900/60 hover:border-cyan-400 transition-all shadow-[0_0_10px_rgba(6,182,212,0.2)]">
            <div className="flex items-center gap-2">
                <span className="text-cyan-400 font-tech text-xs md:text-sm tracking-widest uppercase font-bold drop-shadow-[0_0_5px_rgba(6,182,212,0.8)]">
                CREATED BY BÁCH DYON ĐẸP TRAI
                </span>
            </div>
            <span className="text-[10px] md:text-xs text-cyan-100/80 font-sans mt-0.5 group-hover:text-white group-hover:underline decoration-cyan-400 underline-offset-2 transition-all">
            Tham gia cộng đồng để học AI và tự động hóa công việc ➔
            </span>
        </div>
      </a>

      {/* Background & Video Layer */}
      <div className="absolute inset-0 flex items-center justify-center overflow-hidden bg-black">
        {streamError ? (
          <div className="text-cyan-400 font-tech p-6 border border-cyan-500 bg-cyan-950/90 z-50 text-center max-w-md mx-4 shadow-[0_0_20px_rgba(6,182,212,0.4)] rounded-sm">
            <h2 className="text-xl font-bold mb-3 text-yellow-400 uppercase tracking-widest">⚠️ TÍN HIỆU GIÁN ĐOẠN</h2>
            <p className="mb-4 font-sans text-sm">{streamError}</p>
            <button onClick={() => window.location.reload()} className="bg-cyan-800 hover:bg-cyan-600 text-white px-4 py-2 rounded text-sm font-bold">
              THỬ LẠI
            </button>
          </div>
        ) : (
          <video 
            ref={videoRef}
            playsInline 
            muted 
            onLoadedMetadata={handleVideoLoaded}
            // MIRROR EFFECT
            className="w-full h-full object-cover opacity-80 grayscale-[20%] contrast-110 transform scale-x-[-1]"
          />
        )}
      </div>

      {/* Hidden Canvas for Capture */}
      <canvas ref={canvasRef} className="hidden" />

      {/* Scan Lines Overlay */}
      <div className="absolute inset-0 scanline z-10 pointer-events-none"></div>

      {/* Dynamic AR HUD Layer */}
      <ScannerHUD 
        scanState={scanState} 
        faceData={faceData}
        analysisData={result}
        videoWidth={videoSize.width}
        videoHeight={videoSize.height}
        gatheringStatus={gatheringStatus}
      />

      {/* VR Loading Screen (Overlay) */}
      {scanState === ScanState.SCANNING && <CyberLoading />}

      {/* Right Sidebar / Bottom Sheet: Physiognomy Panel */}
      <PhysiognomyPanel 
        isVisible={showPanel} 
        data={result}
        onClose={() => setShowPanel(false)}
      />

      {/* Overlay Status Text */}
      <div className="absolute bottom-10 z-30 w-full flex justify-center px-4 pointer-events-none">
        {scanState === ScanState.LOADING_MODEL && (
             <div className="text-cyan-500 font-tech text-lg animate-pulse bg-black/80 px-4 py-2 border border-cyan-900 rounded">
                KHỞI ĐỘNG NEURAL NET...
             </div>
        )}
        {scanState === ScanState.SEARCHING && !faceData && (
             <div className="text-cyan-800 font-tech text-sm animate-pulse bg-black/50 px-2 py-1">
                ĐANG TÌM MỤC TIÊU...
             </div>
        )}
        {scanState === ScanState.COMPLETE && (
            <div className="pointer-events-auto mr-0 transition-all duration-500 flex gap-4">
                <button onClick={forceReset} className="bg-cyan-950/90 border border-cyan-500 text-cyan-400 px-8 py-3 font-tech hover:bg-cyan-500 hover:text-black transition-all shadow-[0_0_15px_rgba(6,182,212,0.3)] rounded-sm uppercase tracking-widest">
                    QUÉT LẠI
                </button>
            </div>
        )}
      </div>
      
      {/* Toggle Button for Physiognomy Panel (True Toggle - Always Visible when Complete) */}
      {scanState === ScanState.COMPLETE && (
          <button 
            onClick={() => setShowPanel(!showPanel)} 
            // Higher Z-index (80) to stay on top of the panel (70)
            // Adjusted top position for Mobile (top-24) vs Desktop (top-6)
            className={`absolute top-24 right-4 md:top-6 md:right-6 z-[80] bg-black/60 border border-cyan-500/50 text-cyan-400 p-3 rounded-full hover:bg-cyan-500/20 hover:border-cyan-400 hover:scale-105 transition-all backdrop-blur-sm shadow-[0_0_15px_rgba(6,182,212,0.3)]`}
          >
              {showPanel ? (
                // Close Icon (X)
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-6 h-6 text-red-400">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              ) : (
                // Menu/Eye Icon
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
                </svg>
              )}
          </button>
      )}

      {/* Debug/Stats */}
      <div className="absolute top-16 md:top-4 left-4 z-40 text-[10px] text-cyan-700 font-tech tracking-widest pointer-events-none opacity-50">
        CAM: {videoSize.width}x{videoSize.height} | STATUS: {scanState}
        {scanMeta && (
          <div className="mt-1 text-[9px]">
            LOG #{scanMeta.recordId.slice(0, 8)}
          </div>
        )}
      </div>
    </div>
  );
};

export default App;