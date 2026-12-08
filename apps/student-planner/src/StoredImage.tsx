import { useEffect, useState } from 'react';
import { Image, type ImageProps } from 'react-native';
import { resolveUri } from './webblob';

/** Ảnh có thể là đường dẫn thường hoặc "idb:..." (ảnh lưu trong trình duyệt) */
export function StoredImage({ uri, ...props }: { uri: string } & Omit<ImageProps, 'source'>) {
  const [src, setSrc] = useState<string | undefined>(uri.startsWith('idb:') ? undefined : uri);
  useEffect(() => {
    let alive = true;
    if (!uri.startsWith('idb:')) { setSrc(uri); return; }
    resolveUri(uri).then((u) => alive && setSrc(u)).catch(() => alive && setSrc(undefined));
    return () => { alive = false; };
  }, [uri]);
  return <Image {...props} source={src ? { uri: src } : undefined} />;
}
