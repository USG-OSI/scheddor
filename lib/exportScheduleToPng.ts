import { toPng } from "html-to-image"

export async function exportScheduleToPng(element: HTMLElement, filename: string) {
  // Wait for fonts for crisp text rendering
  // @ts-ignore
  if ((document as any).fonts?.ready) {
    await (document as any).fonts.ready
  }

  const dataUrl = await toPng(element, {
    cacheBust: true,
    pixelRatio: 2,
    backgroundColor: "#020617", // match app dark background
  })

  const link = document.createElement("a")
  link.download = filename
  link.href = dataUrl
  link.click()
}


