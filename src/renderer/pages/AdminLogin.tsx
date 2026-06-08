import React, { useState, useEffect, useId, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  isAdminInitialized,
  initializeAdminPassword,
  verifyAdminPassword,
} from '../../services/firebase/auth';
import { applyAnimation } from '../../utils/animation';
import schoolCrest from '../assets/school-crest.png';

type Mode = 'loading' | 'setup' | 'login';

export default function AdminLogin() {
  const navigate = useNavigate();

  const [mode, setMode] = useState<Mode>('loading');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const passwordFieldId = useId();
  const confirmFieldId = useId();
  const errorRef = useRef<HTMLParagraphElement>(null);

  // On mount: determine whether admin has been set up
  useEffect(() => {
    isAdminInitialized()
      .then((initialized) => setMode(initialized ? 'login' : 'setup'))
      .catch(() => setMode('login')); // default to login on error
  }, []);

  // Clear error whenever user edits an input
  useEffect(() => {
    if (error) setError('');
  }, [password, confirmPassword]);

  // Shake animation trigger
  useEffect(() => {
    if (error && errorRef.current) {
      applyAnimation(errorRef.current, 'shake-animation');
    }
  }, [error]);

  // ---------------------------------------------------------------------------
  // Handlers
  // ---------------------------------------------------------------------------

  const handleSetup = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');

    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await initializeAdminPassword(password);
      await window.electronAPI.storeToken('authenticated');
      navigate('/admin/dashboard');
    } catch {
      setError('Failed to save password. Check your connection.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const match = await verifyAdminPassword(password);
      if (match) {
        await window.electronAPI.storeToken('authenticated');
        navigate('/admin/dashboard');
      } else {
        setError('Incorrect password. Please try again.');
      }
    } catch {
      setError('Unable to connect. Check your internet connection.');
    } finally {
      setSubmitting(false);
    }
  };

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------

  if (mode === 'loading') {
    return (
      <div className="min-h-screen bg-[var(--color-cream)] flex items-center justify-center font-sans">
        <div className="flex flex-col items-center gap-4">
          <div className="w-8 h-8 border-2 border-[var(--color-navy)] border-t-transparent animate-spin" />
          <p className="text-[var(--color-navy)] text-[10px] uppercase tracking-[0.2em] font-sans">
            Initializing…
          </p>
        </div>
      </div>
    );
  }

  const isSetup = mode === 'setup';

  return (
    <div className="min-h-screen bg-[var(--color-cream)] flex flex-col font-sans text-[var(--color-navy)] border-[16px] border-[#4A0E4E]">
      
      {/* Top Strip */}
      <div className="h-1 w-full bg-[var(--color-saffron)] shrink-0 z-50"></div>
      
      {/* Main Container */}
      <main className="flex-grow flex items-center justify-center p-4 relative">
        {/* Center Card with entrance animation */}
        <div className="w-full max-w-[560px] bg-white border border-[var(--color-border-key)] border-t-[5px] border-t-[var(--color-saffron)] flex flex-col anim-slide-up-fade">
          
          {/* Card Top */}
          <div className="pt-8 pb-6 px-8 flex flex-col items-center">
            {/* Government Emblem */}
            <div className="w-20 h-20 rounded-full flex items-center justify-center mb-6 overflow-hidden bg-white border-4 border-[#D4C9B0]">
              <img src={schoolCrest} alt="Emblem" className="w-full h-full object-cover" />
            </div>
            
            <h1 className="text-[11px] uppercase tracking-widest text-gray-500 font-bold mb-2 text-center font-sans">
              ELECTION MANAGEMENT SYSTEM
            </h1>
            <p className="text-[10px] text-gray-500 text-center mb-6 font-mono">
              EVM Desktop v1.0
            </p>
            <div className="w-full border-b border-[var(--color-border-key)]"></div>
          </div>

          {/* Card Body */}
          <div className="px-8 pb-8 flex flex-col items-center w-full">
            <h2 className="font-serif text-2xl text-[var(--color-navy)] text-center font-bold mb-2">
              {isSetup ? 'Establish Credentials' : 'Administrator Login'}
            </h2>
            <p className="text-sm text-gray-500 text-center mb-8">
              {isSetup 
                ? 'Create your administrator password to initialize the system.'
                : 'Enter your administrator password to continue.'}
            </p>

            <form onSubmit={isSetup ? handleSetup : handleLogin} className="w-full flex flex-col space-y-6" noValidate>
              
              {/* PASSWORD FIELD */}
              <div className="w-full flex flex-col">
                <label 
                  htmlFor={passwordFieldId} 
                  className="text-[10px] uppercase font-bold text-gray-500 mb-2 tracking-wider font-sans"
                >
                  {isSetup ? 'NEW PASSWORD' : 'PASSWORD'}
                </label>
                <div className="relative w-full">
                  <input 
                    id={passwordFieldId}
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={submitting}
                    className={`w-full h-12 px-4 border-2 bg-white text-[var(--color-navy)] focus:outline-none focus:ring-0 ${
                      error ? 'border-red-600 focus:border-red-600' : 'border-gray-300 focus:border-[var(--color-navy)]'
                    }`}
                    placeholder="Enter password"
                  />
                  <button 
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-[var(--color-navy)] transition-colors"
                  >
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      {showPassword ? (
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                      ) : (
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      )}
                      {!showPassword && (
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                      )}
                    </svg>
                  </button>
                </div>
              </div>

              {/* CONFIRM PASSWORD FIELD (SETUP ONLY) */}
              {isSetup && (
                <div className="w-full flex flex-col">
                  <label 
                    htmlFor={confirmFieldId} 
                    className="text-[10px] uppercase font-bold text-gray-500 mb-2 tracking-wider font-sans"
                  >
                    CONFIRM PASSWORD
                  </label>
                  <div className="relative w-full">
                    <input 
                      id={confirmFieldId}
                      type={showConfirm ? "text" : "password"}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      disabled={submitting}
                      className={`w-full h-12 px-4 border-2 bg-white text-[var(--color-navy)] focus:outline-none focus:ring-0 ${
                        error ? 'border-red-600 focus:border-red-600' : 'border-gray-300 focus:border-[var(--color-navy)]'
                      }`}
                      placeholder="Confirm password"
                    />
                    <button 
                      type="button"
                      onClick={() => setShowConfirm(!showConfirm)}
                      className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-[var(--color-navy)] transition-colors"
                    >
                      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        {showConfirm ? (
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                        ) : (
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                        )}
                        {!showConfirm && (
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                        )}
                      </svg>
                    </button>
                  </div>
                </div>
              )}

              {/* ERROR MESSAGE with Shake Animation */}
              {error && (
                <p ref={errorRef} className="text-red-600 text-xs mt-2 flex items-center font-bold">
                  <svg className="w-4 h-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  {error}
                </p>
              )}

              {/* SUBMIT BUTTON with Spinner */}
              <button 
                type="submit"
                disabled={submitting}
                className="w-full h-14 bg-[var(--color-navy)] hover:bg-[#252542] text-white font-bold uppercase tracking-widest transition-colors text-sm font-sans disabled:opacity-50 flex items-center justify-center gap-3"
              >
                {submitting ? (
                  <>
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full" style={{ animation: 'borderSpin 0.8s linear infinite' }} />
                    <span>VERIFYING...</span>
                  </>
                ) : (
                  isSetup ? 'SET PASSWORD' : 'LOGIN'
                )}
              </button>
            </form>
          </div>

          {/* Card Bottom */}
          <div className="px-8 pb-6 w-full flex flex-col items-center">
            <div className="w-full border-b border-[var(--color-border-key)] mb-4"></div>
            <p className="text-[10px] text-gray-500 italic text-center font-mono">This system is for authorised personnel only.</p>
            <p className="text-[10px] text-gray-500 italic text-center font-mono">Unauthorised access is strictly prohibited.</p>
          </div>
        </div>
      </main>

      {/* Footer Area */}
      <div className="w-full bg-[var(--color-navy)] py-4 z-40 relative flex justify-center">
        <p className="text-[10px] text-[var(--color-saffron)] tracking-[0.2em] font-mono text-center uppercase font-bold">
            EVM DESKTOP &nbsp;|&nbsp; SECURE VOTING SYSTEM
        </p>
      </div>

      {/* Bottom Strip */}
      <div className="h-1 w-full bg-[var(--color-india-green)] shrink-0 z-50"></div>
    </div>
  );
}
