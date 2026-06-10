import { useEffect, useRef } from 'react';

export default function VoteSuccessOverlay() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let startTime = Date.now();

    // Resize canvas
    const resizeCanvas = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    // Particle system
    const colors = ['#FF6200', '#138808', '#1A1A2E', '#FFFFFF', '#FFD700'];
    const particles: any[] = [];
    for (let i = 0; i < 80; i++) {
      particles.push({
        x: Math.random() * canvas.width,
        y: canvas.height + Math.random() * 20,
        size: Math.random() * 8 + 6, // 6px to 14px
        speedY: -(Math.random() * 5 + 3), // -3 to -8
        speedX: (Math.random() * 4 - 2), // -2 to 2
        opacity: 1,
        color: colors[Math.floor(Math.random() * colors.length)],
        shape: Math.random() > 0.5 ? 'square' : 'circle',
        rotation: Math.random() * Math.PI * 2,
        rotationSpeed: (Math.random() - 0.5) * 0.2
      });
    }

    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const elapsed = Date.now() - startTime;
      if (elapsed > 4000) {
        return; // stop after 4s
      }

      particles.forEach((p) => {
        // Update
        p.x += p.speedX;
        p.y += p.speedY;
        p.rotation += p.rotationSpeed;
        
        // Fade out slightly towards the end
        if (elapsed > 3000) {
          p.opacity = Math.max(0, 1 - (elapsed - 3000) / 1000);
        }

        // Draw
        ctx.save();
        ctx.globalAlpha = p.opacity;
        ctx.fillStyle = p.color;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);

        if (p.shape === 'square') {
          ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, p.size / 2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      });

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', resizeCanvas);
    };
  }, []);

  return (
    <>
      <style>{`
        @keyframes successScaleIn {
          from { transform: scale(0.5); }
          to { transform: scale(1.0); }
        }
        @keyframes successSlideUpFade {
          from { transform: translateY(20px); opacity: 0; }
          to { transform: translateY(0); opacity: 1; }
        }
        @keyframes successFadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes successShrinkWidth {
          from { width: 100%; }
          to { width: 0%; }
        }
      `}</style>

      <div style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100vw',
        height: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 9999,
        background: 'rgba(245, 240, 232, 0.97)'
      }}>
        <canvas 
          ref={canvasRef}
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            pointerEvents: 'none',
            zIndex: 1
          }}
        />

        <div style={{ zIndex: 2, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          {/* Top Section */}
          <div style={{
            width: '120px',
            height: '120px',
            backgroundColor: 'white',
            border: '3px solid #138808',
            borderRadius: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            animation: 'successScaleIn 0.3s ease-out forwards'
          }}>
            <svg width="60" height="60" viewBox="0 0 24 24" fill="none" stroke="#138808" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="20 6 9 17 4 12"></polyline>
            </svg>
          </div>

          {/* Middle Section */}
          <div style={{ marginTop: '32px' }}>
            <h1 style={{
              fontFamily: '"Noto Serif", serif',
              fontWeight: 'bold',
              fontSize: '52px',
              color: '#1A1A2E',
              letterSpacing: '4px',
              textTransform: 'uppercase',
              margin: 0,
              opacity: 0,
              animation: 'successSlideUpFade 0.4s ease-out 0.2s forwards'
            }}>
              VOTE RECORDED
            </h1>
          </div>

          {/* Bottom Section */}
          <div style={{
            marginTop: '16px',
            backgroundColor: '#1A1A2E',
            padding: '12px 40px',
            borderRadius: 0,
            opacity: 0,
            animation: 'successFadeIn 0.3s ease-out 0.4s forwards'
          }}>
            <p style={{
              fontFamily: '"Noto Sans", sans-serif',
              fontWeight: 'bold',
              fontSize: '13px',
              color: '#FF6200',
              letterSpacing: '3px',
              textTransform: 'uppercase',
              margin: 0
            }}>
              THANK YOU FOR PARTICIPATING
            </p>
          </div>

          {/* Countdown Bar */}
          <div style={{
            marginTop: '32px',
            width: '100%',
            maxWidth: '300px',
            backgroundColor: '#D4C9B0',
            height: '4px',
            borderRadius: 0,
            position: 'relative',
            overflow: 'hidden'
          }}>
            <div style={{
              position: 'absolute',
              top: 0,
              left: 0,
              height: '100%',
              backgroundColor: '#138808',
              borderRadius: 0,
              width: '100%',
              animation: 'successShrinkWidth 4s linear forwards'
            }} />
          </div>

          {/* Bottom Text */}
          <div style={{ marginTop: '8px' }}>
            <p style={{
              fontFamily: '"Noto Sans", sans-serif',
              fontSize: '11px',
              color: '#6B7280',
              letterSpacing: '1px',
              textTransform: 'uppercase',
              margin: 0
            }}>
              Screen will reset automatically
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
