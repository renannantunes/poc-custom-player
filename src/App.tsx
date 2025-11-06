import MuxCustomPlayer from './MuxCustomPlayer';
import VimeoCustomPlayer from './VimeoCustomPlayer';

function App() {
  // Você DEVE usar um ID de vídeo do Vimeo válido que você hospeda.
  // IMPORTANTE: Teste com um vídeo em que você pode configurar 'controls=0'.
  const VIMEO_VIDEO_ID = 1084537; // Substitua pelo seu ID de vídeo real

  return (
    <div className="App">
      <h1>Player de Vídeo Customizado</h1>
      {/* <VimeoCustomPlayer videoId={VIMEO_VIDEO_ID} width="800px" /> */}
      <MuxCustomPlayer/>
    </div>
  );
}

export default App;
