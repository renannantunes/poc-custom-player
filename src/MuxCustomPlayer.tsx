import React, { useRef, useEffect, useState, useCallback } from 'react';
import MuxPlayer from '@mux/mux-player-react';
import './MuxCustomPlayer.css';

// Tipagem para a Ref
type MuxPlayerRef = React.ElementRef<typeof MuxPlayer>;

const MUX_TEST_PLAYBACK_ID = "Ojz11wN2KWh7mz2Mgc2nvatL9KwYHP3M";

interface MuxPlayerProps {
    playbackId?: string; 
    width?: string;
}

const HIDE_TIMEOUT_MS = 3000;

const buttonStyle: React.CSSProperties = {
    color: 'white',
    border: 'none',
    padding: '10px 15px',
    borderRadius: '6px',
    cursor: 'pointer',
    backgroundColor: '#007bff',
    fontWeight: 'bold',
    minWidth: '150px',
    transition: 'background-color 0.2s',
    zIndex: 10,
};

const MuxCustomPlayer: React.FC<MuxPlayerProps> = ({ 
    playbackId = MUX_TEST_PLAYBACK_ID, 
    width = '640px' 
}) => {
    
    const wrapperRef = useRef<HTMLDivElement>(null); 
    const muxPlayerRef = useRef<MuxPlayerRef>(null); 
    
    const timeoutRef = useRef<NodeJS.Timeout | null>(null);
    
    const [isPlaying, setIsPlaying] = useState<boolean>(false);
    const [currentTime, setCurrentTime] = useState<number>(0);
    const [duration, setDuration] = useState<number>(0);
    const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
    const [showControls, setShowControls] = useState<boolean>(true);

    // =========================================================================
    // Lógica de Estado e Fullscreen (SEM MUDANÇAS)
    // =========================================================================

    useEffect(() => {
        const handleFullscreenChange = () => {
            const isElementFullscreen = document.fullscreenElement === wrapperRef.current;
            setIsFullscreen(isElementFullscreen);
        };

        document.addEventListener('fullscreenchange', handleFullscreenChange);
        return () => {
            document.removeEventListener('fullscreenchange', handleFullscreenChange);
        };
    }, []);

    const resetHideTimer = useCallback(() => {
        if (!isFullscreen || !isPlaying) return; 
        if (timeoutRef.current) {
            clearTimeout(timeoutRef.current);
        }
        if (!showControls) {
            setShowControls(true);
        }
        timeoutRef.current = setTimeout(() => {
            setShowControls(false);
        }, HIDE_TIMEOUT_MS);
    }, [isFullscreen, isPlaying, showControls]);
    
    const handleInteraction = useCallback(() => {
        if (isFullscreen) {
             resetHideTimer();
        }
    }, [isFullscreen, resetHideTimer]);

    useEffect(() => {
        if (!isFullscreen) {
            setShowControls(true);
            if (timeoutRef.current) clearTimeout(timeoutRef.current);
        } else if (!isPlaying) {
            setShowControls(true);
            if (timeoutRef.current) clearTimeout(timeoutRef.current);
        } else {
            resetHideTimer();
        }
        
        return () => {
            if (timeoutRef.current) clearTimeout(timeoutRef.current);
        };
    }, [isFullscreen, isPlaying, resetHideTimer]);

    // =========================================================================
    // Listeners e Controles (SEM MUDANÇAS na lógica)
    // =========================================================================
    
    const handleTimeUpdate = useCallback(() => {
        if (muxPlayerRef.current) {
            setCurrentTime(muxPlayerRef.current.currentTime);
        }
    }, []);

    const handlePlaying = useCallback(() => setIsPlaying(true), []);
    const handlePaused = useCallback(() => setIsPlaying(false), []);

    useEffect(() => {
        const playerElement = muxPlayerRef.current;
        if (!playerElement) return;

        const handleDurationChange = () => {
            if (playerElement.duration && isFinite(playerElement.duration)) {
                setDuration(playerElement.duration);
            }
        };

        playerElement.addEventListener('durationchange', handleDurationChange);
        playerElement.addEventListener('timeupdate', handleTimeUpdate);
        playerElement.addEventListener('playing', handlePlaying);
        playerElement.addEventListener('pause', handlePaused);

        return () => {
            playerElement.removeEventListener('durationchange', handleDurationChange);
            playerElement.removeEventListener('timeupdate', handleTimeUpdate);
            playerElement.removeEventListener('playing', handlePlaying);
            playerElement.removeEventListener('pause', handlePaused);
        };
    }, [handleTimeUpdate, handlePlaying, handlePaused]);

    const togglePlayPause = useCallback(() => {
        const player = muxPlayerRef.current;
        if (!player) return;
        if (isPlaying) {
            player.pause();
        } else {
            player.play(); 
        }
    }, [isPlaying]);

    const seekBackward = useCallback(() => {
        const player = muxPlayerRef.current;
        if (!player) return;
        const newTime = Math.max(0, currentTime - 10);
        player.currentTime = newTime; 
    }, [currentTime]);

    const toggleFullscreen = useCallback(() => {
        if (!wrapperRef.current) return;
        if (document.fullscreenElement) {
            document.exitFullscreen();
        } else {
            wrapperRef.current.requestFullscreen().catch((err) => {
                 console.error(`Erro ao tentar entrar em fullscreen: ${err.message}`);
            });
        }
    }, []);

    // =========================================================================
    // Renderização
    // =========================================================================

    const wrapperStyle: React.CSSProperties = {
        maxWidth: isFullscreen ? '100vw' : width,
        height: isFullscreen ? '100vh' : 'auto',
        margin: '0 auto',
        border: isFullscreen ? 'none' : '1px solid #ccc',
        transition: 'all 0.3s',
        position: 'relative', 
        backgroundColor: 'black',
        overflow: 'hidden', 
    };

    const controlsVisibilityStyle: React.CSSProperties = {
        opacity: showControls ? 1 : 0, 
        pointerEvents: isFullscreen && !showControls ? 'none' : 'auto', 
        transition: 'opacity 0.3s ease-in-out',
        position: 'absolute', 
        bottom: 0,
        left: 0,
        right: 0,
        width: '100%',
        background: 'rgba(34, 34, 34, 0.8)',
        padding: '10px', 
        display: 'flex', 
        alignItems: 'center', 
        gap: '15px', 
        justifyContent: 'center',
        zIndex: 99999, 
    };

    return (
        <div 
            ref={wrapperRef} 
            style={wrapperStyle}
            onMouseMove={handleInteraction}
            onTouchStart={handleInteraction}
        >
            {/* 5.1. Componente Mux Player */}
            <MuxPlayer 
                ref={muxPlayerRef} 
                // customDomain='stream.autorize.me'
                playbackId={playbackId}
                defaultHiddenCaptions
                nohotkeys // Mantemos isso para evitar que a barra de espaço nativa funcione
                style={{ 
                    width: '100%',
                    height: isFullscreen ? '100%' : 'auto',
                    aspectRatio: isFullscreen ? 'auto' : '16 / 9',
                }}
            />

            {/* 5.2. BARRA DE CONTROLES PERSONALIZADA (SEM MUDANÇAS) */}
            <div style={controlsVisibilityStyle}>
                
                {/* Botão 1: Voltar 10s */}
                <button 
                    onClick={seekBackward}
                    disabled={!muxPlayerRef.current || currentTime < 1 || duration === 0}
                    title="Voltar 10 segundos"
                    style={buttonStyle}
                >
                    ⏪ Voltar 10s
                </button>

                {/* Botão 2: Play/Pause */}
                <button 
                    onClick={togglePlayPause}
                    disabled={!muxPlayerRef.current}
                    title={isPlaying ? 'Pausar a reprodução' : 'Iniciar/Continuar reprodução'}
                    style={{ ...buttonStyle, background: isPlaying ? '#ffc107' : '#28a745' }}
                >
                    {isPlaying ? '⏸️ Pausar' : '▶️ Tocar'}
                </button>

                {/* Botão 3: Tela Cheia */}
                <button 
                    onClick={toggleFullscreen}
                    disabled={!muxPlayerRef.current}
                    title={isFullscreen ? 'Sair da Tela Cheia' : 'Entrar em Tela Cheia'}
                    style={buttonStyle}
                >
                    {isFullscreen ? 'Sair da Tela Cheia 🗕' : 'Tela Cheia 🗖'}
                </button>
            </div>
            
            {!muxPlayerRef.current && (
                <p style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', color: 'white' }}>
                    Carregando Mux Player...
                </p>
            )}
            
            {!isFullscreen && (
                <p style={{ marginTop: '10px', fontSize: '12px', color: '#999', textAlign: 'center' }}>
                    *Controles customizados Mux Player (POC).
                </p>
            )}
        </div>
    );
};

export default MuxCustomPlayer;