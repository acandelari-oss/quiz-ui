export function uploadFileKey(file: File): string {
  return JSON.stringify([file.name, file.size, file.lastModified, file.type])
}

export function appendUploadFiles(current: readonly File[] | null, incoming: ArrayLike<File>): File[] {
  const result = [...(current || [])]
  const seen = new Set(result.map(uploadFileKey))
  for (const file of Array.from(incoming)) {
    const key = uploadFileKey(file)
    if (!seen.has(key)) {
      result.push(file)
      seen.add(key)
    }
  }
  return result
}
