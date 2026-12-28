const ready=(window as Window & {hubStorageReady?:Promise<void>}).hubStorageReady;
Promise.resolve(ready).then(()=>import('./main'));
