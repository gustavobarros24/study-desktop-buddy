import { useEffect, useEffectEvent, useState } from 'react';

const carriesFiles = (event: DragEvent): boolean =>
  event.dataTransfer?.types.includes('Files') ?? false;

export function useFileDrop(onFile: (file: File) => void): boolean {
  const [dropping, setDropping] = useState(false);
  const accept = useEffectEvent(onFile);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    document.addEventListener(
      'dragenter',
      (event) => {
        if (carriesFiles(event)) setDropping(true);
      },
      { signal },
    );
    document.addEventListener(
      'dragleave',
      (event) => {
        if (!event.relatedTarget) setDropping(false);
      },
      { signal },
    );
    document.addEventListener(
      'dragover',
      (event) => {
        event.preventDefault();
        if (event.dataTransfer) {
          event.dataTransfer.dropEffect = carriesFiles(event) ? 'copy' : 'none';
        }
      },
      { signal },
    );
    document.addEventListener(
      'drop',
      (event) => {
        event.preventDefault();
        setDropping(false);
        const file = event.dataTransfer?.files[0];
        if (file) accept(file);
      },
      { signal },
    );
    return () => controller.abort();
  }, []);

  return dropping;
}
