import { useEffect } from 'react';

/**
 * Closes an open `.portal-menu-wrap` dropdown when clicking outside it or pressing Escape.
 */
export function useOutsideMenuClose(isOpen, onClose) {
  useEffect(() => {
    if (!isOpen) return undefined;

    const handleMouseDown = (event) => {
      if (!event.target?.closest?.('.portal-menu-wrap')) {
        onClose();
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);
}
