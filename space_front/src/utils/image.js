// Rasmni brauzerda kichraytirib, base64 (data URL) qiladi — serverga ~100KB atrofida boradi.
export const compressImage = (file, maxSize = 640, quality = 0.82) =>
  new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) {
      reject(new Error('Faqat rasm fayl tanlang'))
      return
    }
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Rasmni o‘qib bo‘lmadi'))
    reader.onload = () => {
      const img = new Image()
      img.onerror = () => reject(new Error('Rasm formati noto‘g‘ri'))
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height))
        const canvas = document.createElement('canvas')
        canvas.width = Math.round(img.width * scale)
        canvas.height = Math.round(img.height * scale)
        const ctx = canvas.getContext('2d')
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(0, 0, canvas.width, canvas.height)
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
        resolve(canvas.toDataURL('image/jpeg', quality))
      }
      img.src = reader.result
    }
    reader.readAsDataURL(file)
  })
