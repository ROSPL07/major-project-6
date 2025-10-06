import { createWorker } from 'tesseract.js';

/**
 * Run OCR on an image file using Tesseract.js
 * @param {File} file - The image file to process
 * @returns {Promise<{text: string}>} - The extracted text
 */
export const ocrImage = async (file) => {
  try {
    // Create a worker for OCR processing
    const worker = await createWorker('eng');
    
    // Convert file to data URL for Tesseract
    const imageUrl = URL.createObjectURL(file);
    
    // Recognize text in the image
    const { data } = await worker.recognize(imageUrl);
    
    // Clean up resources
    URL.revokeObjectURL(imageUrl);
    await worker.terminate();
    
    return { text: data.text };
  } catch (error) {
    console.error('OCR image processing error:', error);
    throw new Error('Failed to process image. Please try again.');
  }
};

/**
 * Placeholder for PDF processing
 * @param {File} file - The PDF file to process
 * @returns {Promise<{text: string}>} - A message that PDF processing is not available
 */
export const ocrPdf = async (file) => {
  return { text: "PDF processing is currently unavailable. Please upload an image file instead." };
};