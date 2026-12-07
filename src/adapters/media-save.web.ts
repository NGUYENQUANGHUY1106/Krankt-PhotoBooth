export async function saveImage(bytes: Uint8Array, filename: string, mime: string) {
  const blob = new Blob([Uint8Array.from(bytes)], { type: mime });
  const uri = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = uri;
  link.download = filename;
  document.body.appendChild(link);
  try {
    link.click();
  } finally {
    link.remove();
    // Some browsers consume the Blob URL after the click task returns.
    setTimeout(() => URL.revokeObjectURL(uri), 1000);
  }
}
