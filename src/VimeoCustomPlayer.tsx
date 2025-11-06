import React, { useRef, useEffect, useState, useCallback } from 'react';
import Player from '@vimeo/player';

// Tipos e variáveis de tempo
interface VimeoPlayerProps {
  videoId: number;
  width?: string;
  height?: string;
}

const HIDE_TIMEOUT_MS = 3000; // Tempo para esconder os controles (3 segundos)

// Estilo de base para os botões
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

const VimeoCustomPlayer: React.FC<VimeoPlayerProps> = ({
  videoId,
  width = '640px',
  height = '360px',
}) => {
  // NOVO: Ref para o contêiner principal que será o elemento em Fullscreen
  const wrapperRef = useRef<HTMLDivElement>(null);
  // Ref para a div que o Vimeo Player usará para o iframe
  const playerDivRef = useRef<HTMLDivElement>(null);

  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  const [vimeoPlayer, setVimeoPlayer] = useState<Player | null>(null);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [showControls, setShowControls] = useState<boolean>(true);

  // =========================================================================
  // 1. Lógica da Native Fullscreen API (Monitorar o navegador)
  // =========================================================================
  useEffect(() => {
    // Função para atualizar o estado quando o navegador entra/sai de fullscreen
    const handleFullscreenChange = () => {
      // Verifica se o elemento que está em fullscreen é o nosso wrapper
      const isElementFullscreen =
        document.fullscreenElement === wrapperRef.current;
      setIsFullscreen(isElementFullscreen);
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);

    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, []);

  // =========================================================================
  // 2. Lógica de Visibilidade dos Controles
  // =========================================================================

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
  // 3. Inicialização do Player
  // =========================================================================
  useEffect(() => {
    if (!playerDivRef.current || !videoId) return;

    // Opções Cruciais:
    // - controls: 0 (Oculta controles nativos)
    // - ui: false (Outra forma de garantir que a interface nativa não apareça)
    // - allowfullscreen: false (Diz ao Vimeo para NÃO controlar o fullscreen, nós faremos isso)
    const options = {
      id: videoId,
      width: playerDivRef.current.clientWidth,
      controls: 0,
      ui: false, // Oculta mais elementos da UI do player
      responsive: true,
      allowfullscreen: false, // DESABILITA o controle nativo de fullscreen
    };

    const player = new Player(playerDivRef.current, options);
    setVimeoPlayer(player);

    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);
    const onTimeUpdate = (data: { seconds: number }) =>
      setCurrentTime(data.seconds);

    player
      .ready()
      .then(() => {
        player.on('play', onPlay);
        player.on('pause', onPause);
        player.on('timeupdate', onTimeUpdate);

        // Não ouvimos 'fullscreenchange' do Vimeo, usamos o do navegador.
      })
      .catch((error) => {
        console.error('Erro ao inicializar o Vimeo Player:', error);
      });

    return () => {
      if (player) {
        player.off('play', onPlay);
        player.off('pause', onPause);
        player.off('timeupdate', onTimeUpdate);
        player.destroy().catch(() => {});
      }
    };
  }, [videoId]);

  // =========================================================================
  // 4. Funções de Controle Personalizadas
  // =========================================================================

  const togglePlayPause = useCallback(() => {
    if (!vimeoPlayer) return;
    if (isPlaying) {
      vimeoPlayer.pause();
    } else {
      vimeoPlayer.play();
    }
  }, [vimeoPlayer, isPlaying]);

  const seekBackward = useCallback(() => {
    if (!vimeoPlayer) return;
    const newTime = Math.max(0, currentTime - 10);
    vimeoPlayer.setCurrentTime(newTime);
  }, [vimeoPlayer, currentTime]);

  // Funções usando a API nativa do navegador
  const toggleFullscreen = useCallback(() => {
    if (!wrapperRef.current) return;

    if (document.fullscreenElement) {
      // Sair do fullscreen
      document.exitFullscreen();
    } else {
      // Entrar em fullscreen
      wrapperRef.current.requestFullscreen().catch((err) => {
        console.error(`Erro ao tentar entrar em fullscreen: ${err.message}`);
      });
    }
  }, []);

  // =========================================================================
  // 5. Renderização
  // =========================================================================

  // Estilos Condicionais para o Contêiner Principal
  const wrapperStyle: React.CSSProperties = {
    maxWidth: isFullscreen ? '100vw' : width,
    height: isFullscreen ? '100vh' : 'auto',
    margin: '0 auto',
    border: isFullscreen ? 'none' : '1px solid #ccc',
    transition: 'all 0.3s',
    position: 'relative', // Essencial para posicionamento absoluto dos botões
    backgroundColor: 'black', // Fundo preto em fullscreen
    // Ocultamos a barra de rolagem e definimos o tamanho se o navegador não fizer isso corretamente
    overflow: 'hidden',
  };

  // Estilo dos Controles
  const controlsVisibilityStyle: React.CSSProperties = {
    opacity: showControls ? 1 : 0,
    pointerEvents: isFullscreen && !showControls ? 'none' : 'auto',
    transition: 'opacity 0.3s ease-in-out',

    // Posicionamento ABSOLUTO dentro do wrapper
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    width: '100%',

    // Estilo da barra
    background: 'rgba(34, 34, 34, 0.8)',
    padding: '10px',
    display: 'flex',
    alignItems: 'center',
    gap: '15px',
    justifyContent: 'center',
    zIndex: 99999, // Alto z-index para garantir que fique acima do iframe
  };

  return (
    <div
      ref={wrapperRef} // Contêiner que será levado para o fullscreen
      style={wrapperStyle}
      // Eventos de interação aqui, pois este é o elemento que preenche a tela
      onMouseMove={handleInteraction}
      onTouchStart={handleInteraction}
    >
      {/* 5.1. Contêiner do Vídeo */}
      <div
        ref={playerDivRef} // Div onde o Vimeo Player será inserido
        style={{
          position: 'relative',
          width: '100%',
          height: isFullscreen ? '100%' : 'auto', // Ocupa 100% da altura do wrapper
          paddingBottom: isFullscreen
            ? '0'
            : `${(parseInt(height) / parseInt(width)) * 100}%`, // Mantém proporção fora do fullscreen
        }}
      />

      {/* 5.2. BARRA DE CONTROLES PERSONALIZADA (Irmão do player, filho do wrapper) */}
      <div style={controlsVisibilityStyle}>
        {/* Botões aqui... */}
        <button
          onClick={seekBackward}
          disabled={!vimeoPlayer || currentTime < 1}
          title="Voltar 10 segundos"
          style={buttonStyle}
        >
          ⏪ Voltar 10s
        </button>

        <button
          onClick={togglePlayPause}
          disabled={!vimeoPlayer}
          title={
            isPlaying ? 'Pausar a reprodução' : 'Iniciar/Continuar reprodução'
          }
          style={{
            ...buttonStyle,
            background: isPlaying ? '#ffc107' : '#28a745',
          }}
        >
          {isPlaying ? '⏸️ Pausar' : '▶️ Tocar'}
        </button>

        <button
          onClick={toggleFullscreen}
          disabled={!vimeoPlayer}
          title={isFullscreen ? 'Sair da Tela Cheia' : 'Entrar em Tela Cheia'}
          style={buttonStyle}
        >
          {isFullscreen ? 'Sair da Tela Cheia 🗕' : 'Tela Cheia 🗖'}
        </button>
      </div>

      {/* Mensagem de aviso fora do wrapper fullscreen */}
      {!isFullscreen && (
        <p
          style={{
            marginTop: '10px',
            fontSize: '12px',
            color: '#999',
            textAlign: 'center',
          }}
        >
          *A customização total (sem controles nativos) requer um vídeo com
          permissão de incorporação adequada no Vimeo.
        </p>
      )}
    </div>
  );
};

export default VimeoCustomPlayer;
