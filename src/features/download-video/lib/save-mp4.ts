import { saveBlob } from '../../../shared/lib/download'

export function saveMp4(blob: Blob, productId: number, quality: string): void {
  saveBlob(blob, `wildberries-${productId}-${quality}.mp4`)
}
