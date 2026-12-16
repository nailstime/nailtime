export const defaultShareImage = '/images/nail-time-og.jpg'

export function shareImage(url?: string | null) {
  const image = url?.trim()
  if (!image || /^(?:https?:\/\/(?:www\.)?nailtimebytt\.com)?\/images\/og_image\.jpg$/.test(image)) {
    return { url: defaultShareImage, width: 1200, height: 630, alt: 'Nail Time & Spa — ร้านทำเล็บ ดอนหัวฬอ ชลบุรี' }
  }
  return { url: image }
}
