// ---------------------------------------------------------------------------
// convertImageToBase64
// Reads a local File into a Base64 string for direct Firestore storage.
// Enforces max 500KB and jpeg/png/webp types.
// ---------------------------------------------------------------------------
export function convertImageToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    // 1. Validate File Size (Max 500KB)
    if (file.size > 500 * 1024) {
      reject(new Error('Image too large. Max 500KB.'));
      return;
    }

    // 2. Validate File Type
    const validTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      reject(new Error('Invalid image type. Only JPG, PNG, and WEBP are allowed.'));
      return;
    }

    // 3. Convert via FileReader
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to convert image to Base64.'));
      }
    };
    reader.onerror = () => reject(new Error('File reading error.'));
    reader.readAsDataURL(file);
  });
}
