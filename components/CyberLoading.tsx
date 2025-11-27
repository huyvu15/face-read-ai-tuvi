import React, { useEffect, useRef } from 'react';

const CyberLoading: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;

    // Set canvas size
    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', resize);
    resize();

    // Matrix characters (Binary + Katakana + Hex)
    const chars = "010101101001XYZ987456123TWFHKLXVNムタ二トソスシサコケクキカオエウイア";
    const charArray = chars.split('');
    const fontSize = 14;
    const columns = canvas.width / fontSize;
    const drops: number[] = [];

    // Initialize drops
    for (let i = 0; i < columns; i++) {
      drops[i] = 1;
    }

    const draw = () => {
      // Semi-transparent black to create trail effect
      ctx.fillStyle = 'rgba(0, 0, 0, 0.05)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.fillStyle = '#06b6d4'; // Cyan color
      ctx.font = `${fontSize}px monospace`;

      for (let i = 0; i < drops.length; i++) {
        const text = charArray[Math.floor(Math.random() * charArray.length)];
        // Randomly make some characters brighter/white
        if (Math.random() > 0.98) {
           ctx.fillStyle = '#fff';
        } else {
           ctx.fillStyle = '#06b6d4'; 
        }
        
        ctx.fillText(text, i * fontSize, drops[i] * fontSize);

        // Reset drop to top randomly after it crosses screen
        if (drops[i] * fontSize > canvas.height && Math.random() > 0.975) {
          drops[i] = 0;
        }
        drops[i]++;
      }
      animationFrameId = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      window.removeEventListener('resize', resize);
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-black overflow-hidden">
      {/* Matrix Rain Background */}
      <canvas 
        ref={canvasRef} 
        className="absolute inset-0 opacity-40"
      />

      <div className="relative flex flex-col items-center z-10 p-10 bg-black/60 backdrop-blur-sm border-y border-cyan-900/50 w-full max-w-3xl">
        {/* Rotating Rings with darker aesthetic */}
        <div className="relative w-48 h-48 mb-6">
          <div className="absolute inset-0 border-4 border-cyan-900/50 rounded-full animate-[spin_4s_linear_infinite]"></div>
          <div className="absolute inset-2 border-2 border-dashed border-cyan-500 rounded-full animate-[spin_8s_linear_infinite_reverse]"></div>
          <div className="absolute inset-10 border border-cyan-400/50 rounded-full animate-[pulse_1s_ease-in-out_infinite] shadow-[0_0_20px_rgba(6,182,212,0.3)]"></div>
          
          {/* Center Eye Icon */}
          <div className="absolute inset-0 flex items-center justify-center">
             <div className="w-4 h-4 bg-white rounded-full animate-ping"></div>
          </div>
        </div>

        {/* Text Status */}
        <div className="text-center font-tech space-y-4">
          <h2 className="text-4xl md:text-6xl text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-white to-cyan-400 font-black tracking-[0.2em] uppercase glitch-text drop-shadow-[0_0_10px_rgba(6,182,212,0.8)]" data-text="GIẢI MÃ THIÊN CƠ">
            GIẢI MÃ THIÊN CƠ
          </h2>
          
          <div className="flex flex-col items-center gap-1 text-xs md:text-sm text-cyan-500 font-mono mt-6 font-bold">
             <div className="flex flex-col items-center space-y-1">
                {/* Changed to positive/mystical message instead of WARNING */}
                <p className="typing-effect text-cyan-300 animate-[pulse_1.5s_ease-in-out_infinite]">
                  {'>>>'} ĐANG KẾT NỐI TẦN SỐ TÂM LINH...
                </p>
                <p className="opacity-80 text-cyan-600">
                  [ROOT@DESTINY:~]# READING_AURA_VIBRATIONS
                </p>
                <p className="opacity-70 text-cyan-700">
                   decoding_celestial_map... [OK]
                </p>
                <p className="opacity-60 text-xs text-cyan-800">
                   SYNCHRONIZING_FATE_VECTORS... 99.9%
                </p>
             </div>
          </div>
        </div>

        {/* Cyber Progress Bar */}
        <div className="w-full max-w-md h-1 bg-gray-900 mt-10 relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-cyan-500 to-transparent w-[50%] animate-[shimmer_1s_linear_infinite]"></div>
        </div>
      </div>
    </div>
  );
};

export default CyberLoading;