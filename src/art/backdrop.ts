// Inline the small worker so the drawing can run on static hosting. Older
// browsers and sites that disallow blob workers use the local Canvas path.
export async function backdrop(ratio: number, signal: AbortSignal) {
  if (!ratio || typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined') return
  try {
    const { default: Mesh } = await import('./MeshWorker?worker&inline')
    if (signal.aborted) return
    const worker = new Mesh()
    return await new Promise<ImageBitmap | undefined>((resolve) => {
      const abort = () => finish()
      const timer = setTimeout(abort, 2000)
      function finish(image?: ImageBitmap) {
        clearTimeout(timer)
        signal.removeEventListener('abort', abort)
        worker.terminate()
        resolve(image)
      }
      worker.onerror = (e) => {
        e.preventDefault()
        abort()
      }
      worker.onmessageerror = abort
      worker.onmessage = (event: MessageEvent<ImageBitmap>) => finish(event.data)
      signal.addEventListener('abort', abort, { once: true })
      worker.postMessage(ratio)
    })
  } catch {
    return undefined
  }
}
