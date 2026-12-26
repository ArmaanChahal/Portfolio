import { defaultCamera } from './geometry'
import { distribution } from './renderer'

// Rasterize only the fixed starting camera here. Pointer input and labels
// remain on the page, composited over this transparent bitmap.
self.onmessage = (event: MessageEvent<number>) => {
  const ratio = event.data
  const surface = new OffscreenCanvas(Math.round(760 * ratio), Math.round(510 * ratio))
  const context = surface.getContext('2d')!
  context.scale(ratio, ratio)
  distribution(context, defaultCamera)
  const image = surface.transferToImageBitmap()
  self.postMessage(image, { transfer: [image] })
}
