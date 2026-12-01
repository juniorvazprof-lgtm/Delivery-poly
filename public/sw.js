// Service worker mínimo: torna o app instalável; não faz cache de chamadas à IA.
self.addEventListener("install", (e) => self.skipWaiting());
self.addEventListener("activate", (e) => self.clients.claim());
self.addEventListener("fetch", () => {});
