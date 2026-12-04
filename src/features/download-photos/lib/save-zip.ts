import { saveBlob } from '../../../shared/lib/download'

export function saveZip(blob: Blob, productId: number): void {
  saveBlob(blob, `wildberries-${productId}-photos.zip`)
}
