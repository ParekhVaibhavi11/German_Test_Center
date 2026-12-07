import { useState, useEffect } from 'react';
import { enterFullscreen, exitFullscreen, isDocumentFullscreen } from '../../../utils/fullscreen';

export function useFullscreenWarning() {
  const [isExited, setIsExited] = useState(false);

  useEffect(() => {
    const handleFullscreenChange = () => {
      if (isDocumentFullscreen()) {
        setIsExited(false);
      } else {
        setIsExited(true);
        enterFullscreen();
      }
    };

    enterFullscreen();
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
    document.addEventListener('MSFullscreenChange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
      document.removeEventListener('MSFullscreenChange', handleFullscreenChange);
      exitFullscreen();
    };
  }, []);

  return isExited;
}
