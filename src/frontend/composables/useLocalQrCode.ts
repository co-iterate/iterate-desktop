import type { QRCodeToDataURLOptions } from 'qrcode'
import type { MaybeRefOrGetter } from 'vue'
import QRCode from 'qrcode'
import { ref, toValue, watch } from 'vue'

interface LocalQrCodeOptions {
  format?: 'png' | 'svg'
  width?: number
  margin?: number
  errorCorrectionLevel?: 'L' | 'M' | 'Q' | 'H'
}

export function useLocalQrCode(source: MaybeRefOrGetter<string>, options: LocalQrCodeOptions = {}) {
  const dataUrl = ref('')
  const error = ref<Error | null>(null)
  const isGenerating = ref(false)
  let generation = 0

  watch(
    () => toValue(source).trim(),
    async (value) => {
      const currentGeneration = ++generation
      error.value = null

      if (!value) {
        dataUrl.value = ''
        isGenerating.value = false
        return
      }

      isGenerating.value = true
      try {
        const renderOptions: QRCodeToDataURLOptions = {
          errorCorrectionLevel: options.errorCorrectionLevel ?? 'M',
          width: options.width ?? 320,
          margin: options.margin ?? 1,
          color: {
            dark: '#000000',
            light: '#ffffff',
          },
        }
        let nextDataUrl: string
        if (options.format === 'svg') {
          const svg = await QRCode.toString(value, { ...renderOptions, type: 'svg' })
          nextDataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
        }
        else {
          nextDataUrl = await QRCode.toDataURL(value, renderOptions)
        }

        if (currentGeneration === generation)
          dataUrl.value = nextDataUrl
      }
      catch (err) {
        if (currentGeneration === generation) {
          dataUrl.value = ''
          error.value = err instanceof Error ? err : new Error(String(err))
        }
      }
      finally {
        if (currentGeneration === generation)
          isGenerating.value = false
      }
    },
    { immediate: true },
  )

  return {
    dataUrl,
    error,
    isGenerating,
  }
}
