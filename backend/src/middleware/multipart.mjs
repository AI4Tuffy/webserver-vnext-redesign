const MAX_AVATAR_BYTES = 2 * 1024 * 1024

function detectImageExt(buffer) {
  if (buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    return { ext: '.png', contentType: 'image/png' }
  }
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { ext: '.jpg', contentType: 'image/jpeg' }
  }
  if (buffer.length >= 12 && buffer.subarray(0, 4).toString('ascii') === 'RIFF' && buffer.subarray(8, 12).toString('ascii') === 'WEBP') {
    return { ext: '.webp', contentType: 'image/webp' }
  }
  if (buffer.length >= 6 && (buffer.subarray(0, 6).toString('ascii') === 'GIF89a' || buffer.subarray(0, 6).toString('ascii') === 'GIF87a')) {
    return { ext: '.gif', contentType: 'image/gif' }
  }
  return null
}

/**
 * 轻量 multipart/form-data 单文件解析器，仅接受 PNG / JPEG / WebP / GIF（≤ 2MB）。
 */
export async function readUploadedImage(req) {
  const contentType = String(req.headers['content-type'] || '')
  const match = /boundary=(?:"([^"]+)"|([^;\s]+))/i.exec(contentType)
  if (!match) {
    throw Object.assign(new Error('请使用 multipart/form-data 上传图片文件。'), { status: 400 })
  }
  const boundary = Buffer.from(`--${match[1] || match[2]}`)

  const chunks = []
  let total = 0
  for await (const chunk of req) {
    total += chunk.length
    if (total > MAX_AVATAR_BYTES + 16_384) {
      throw Object.assign(new Error('图片文件超过 2MB 上限。'), { status: 413 })
    }
    chunks.push(chunk)
  }
  const body = Buffer.concat(chunks)

  let offset = body.indexOf(boundary)
  while (offset !== -1) {
    const partStart = offset + boundary.length
    if (body.subarray(partStart, partStart + 2).toString('ascii') === '--') break
    const nextBoundary = body.indexOf(boundary, partStart)
    if (nextBoundary === -1) break

    const headerEnd = body.indexOf(Buffer.from('\r\n\r\n'), partStart)
    if (headerEnd !== -1 && headerEnd < nextBoundary) {
      const headers = body.subarray(partStart, headerEnd).toString('utf8')
      if (/filename="/i.test(headers)) {
        // 去掉尾部 \r\n
        const fileData = body.subarray(headerEnd + 4, nextBoundary - 2)
        if (fileData.length === 0 || fileData.length > MAX_AVATAR_BYTES) {
          throw Object.assign(new Error('图片大小无效或超过 2MB 上限。'), { status: 400 })
        }
        const detected = detectImageExt(fileData)
        if (!detected) {
          throw Object.assign(new Error('仅支持 PNG、JPEG、WebP 或 GIF 图片。'), { status: 400 })
        }
        return { buffer: fileData, ...detected }
      }
    }
    offset = nextBoundary
  }

  throw Object.assign(new Error('未检测到上传的图片字段。'), { status: 400 })
}
