import type { MahalleSnapshot } from '../types';
import { reportSilent } from './reportError';

export type MahalleSseHandle = {
  close: () => void;
};

type Handlers = {
  onSnapshot: (snap: MahalleSnapshot) => void;
  onOpen?: () => void;
  onFail?: (err: unknown) => void;
};

/**
 * Minimal SSE istemcisi (React Native’de EventSource yok).
 * XMLHttpRequest onprogress ile `data:` bloklarını ayrıştırır.
 */
export function openMahalleSse(urls: string[], handlers: Handlers): MahalleSseHandle {
  let closed = false;
  let xhr: XMLHttpRequest | null = null;
  let urlIndex = 0;
  let parsedLength = 0;
  let buffer = '';
  let opened = false;

  const fail = (err: unknown) => {
    if (closed || opened) return;
    handlers.onFail?.(err);
  };

  const processBuffer = () => {
    let sep = buffer.indexOf('\n\n');
    while (sep >= 0) {
      const block = buffer.slice(0, sep);
      buffer = buffer.slice(sep + 2);
      const dataPayload = block
        .split('\n')
        .filter((line) => line.startsWith('data: '))
        .map((line) => line.slice(6))
        .join('\n');
      if (dataPayload) {
        try {
          const snap = JSON.parse(dataPayload) as MahalleSnapshot;
          if (snap && typeof snap.mahalleId === 'string') {
            handlers.onSnapshot(snap);
          }
        } catch (e) {
          reportSilent(e, { where: 'mahalleSse.parseData' });
        }
      }
      sep = buffer.indexOf('\n\n');
    }
  };

  const ingest = (fullText: string) => {
    if (fullText.length <= parsedLength) return;
    buffer += fullText.slice(parsedLength);
    parsedLength = fullText.length;
    processBuffer();
  };

  const tryNext = () => {
    if (closed || opened) return;
    if (urlIndex >= urls.length) {
      fail(new Error('SSE URL yok'));
      return;
    }
    const url = urls[urlIndex];
    urlIndex += 1;
    xhr = new XMLHttpRequest();
    xhr.open('GET', url);
    xhr.setRequestHeader('Accept', 'text/event-stream');
    let sawStream = false;

    xhr.onreadystatechange = () => {
      if (closed || !xhr) return;
      if (xhr.readyState >= 2 && xhr.status > 0 && xhr.status !== 200) {
        xhr.abort();
        xhr = null;
        tryNext();
        return;
      }
      if (xhr.readyState >= 2 && xhr.status === 200 && !opened) {
        opened = true;
        sawStream = true;
        handlers.onOpen?.();
      }
    };

    xhr.onprogress = () => {
      if (closed || !xhr) return;
      if (xhr.responseText) {
        ingest(xhr.responseText);
      }
    };

    xhr.onload = () => {
      if (closed) return;
      if (xhr?.responseText) ingest(xhr.responseText);
      if (!sawStream && !opened) tryNext();
    };

    xhr.onerror = () => {
      if (closed || opened) return;
      tryNext();
    };

    xhr.send();
  };

  tryNext();

  return {
    close: () => {
      closed = true;
      xhr?.abort();
      xhr = null;
    },
  };
}