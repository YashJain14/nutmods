import { S3 } from "@aws-sdk/client-s3";
import { Upload } from "@aws-sdk/lib-storage";

// Hardcoded configuration for Singapore region
const AWS_REGION = "ap-southeast-1";
const BUCKET_NAME = "ntu-swe";
const MAX_FILE_SIZE = 80 * 1024 * 1024; // 80MB in bytes

// Initialize S3 client with explicit region to override AWS CLI config
const s3Client = new S3({
  region: AWS_REGION,
});

// Allowed file types
const ALLOWED_FILE_TYPES = {
  // Images
  "image/jpeg": { ext: ".jpg", category: "image" },
  "image/jpg": { ext: ".jpg", category: "image" },
  "image/png": { ext: ".png", category: "image" },
  "image/gif": { ext: ".gif", category: "image" },
  "image/webp": { ext: ".webp", category: "image" },
  // Documents
  "application/pdf": { ext: ".pdf", category: "document" },
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": { ext: ".docx", category: "document" },
};

/**
 * Validate file type and size
 */
export function validateFile(file: File, currentTotalSize: number = 0): { valid: boolean; error?: string } {
  // Check file type
  if (!ALLOWED_FILE_TYPES[file.type as keyof typeof ALLOWED_FILE_TYPES]) {
    return {
      valid: false,
      error: `File type ${file.type} is not allowed. Only PDF, DOCX, and images are permitted.`,
    };
  }

  // Check individual file size (80MB max)
  if (file.size > MAX_FILE_SIZE) {
    return {
      valid: false,
      error: `File ${file.name} exceeds the maximum size of 80MB.`,
    };
  }

  // Check total size including current file
  if (currentTotalSize + file.size > MAX_FILE_SIZE) {
    return {
      valid: false,
      error: `Total file size exceeds the maximum of 80MB.`,
    };
  }

  return { valid: true };
}

/**
 * Generate a unique file key for S3
 */
function generateFileKey(fileName: string, userId: string): string {
  const timestamp = Date.now();
  const randomString = Math.random().toString(36).substring(2, 15);
  const sanitizedFileName = fileName.replace(/[^a-zA-Z0-9.-]/g, "_");
  return `threads/${userId}/${timestamp}-${randomString}-${sanitizedFileName}`;
}

/**
 * Upload a file to S3
 */
export async function uploadFileToS3(
  file: Buffer,
  fileName: string,
  fileType: string,
  userId: string
): Promise<{ success: boolean; fileUrl?: string; error?: string }> {
  try {
    const fileKey = generateFileKey(fileName, userId);

    const params = {
      Bucket: BUCKET_NAME,
      Key: fileKey,
      Body: file,
      ContentType: fileType,
      CacheControl: "max-age=31536000",
    };

    // Use Upload from @aws-sdk/lib-storage for better handling
    await new Upload({
      client: s3Client,
      params,
    }).done();

    // Construct the file URL using the configured region
    const encodedKey = fileKey.split("/").map(encodeURIComponent).join("/");
    const fileUrl = `https://${BUCKET_NAME}.s3.${AWS_REGION}.amazonaws.com/${encodedKey}`;

    console.log("Successfully uploaded to S3:", fileUrl);
    return { success: true, fileUrl };
  } catch (error: any) {
    console.error("Error uploading file to S3:", error);
    return { success: false, error: error.message || "Failed to upload file" };
  }
}

/**
 * Delete a file from S3
 */
export async function deleteFileFromS3(fileUrl: string): Promise<{ success: boolean; error?: string }> {
  try {
    // Extract the key from the URL
    const urlParts = fileUrl.split(".amazonaws.com/");
    if (urlParts.length !== 2) {
      return { success: false, error: "Invalid S3 URL" };
    }
    const fileKey = decodeURIComponent(urlParts[1]);

    await s3Client.deleteObject({
      Bucket: BUCKET_NAME,
      Key: fileKey,
    });

    return { success: true };
  } catch (error: any) {
    console.error("Error deleting file from S3:", error);
    return { success: false, error: error.message || "Failed to delete file" };
  }
}

/**
 * Get file category from file type
 */
export function getFileCategory(fileType: string): "image" | "document" | "unknown" {
  const fileInfo = ALLOWED_FILE_TYPES[fileType as keyof typeof ALLOWED_FILE_TYPES];
  return (fileInfo?.category as "image" | "document") || "unknown";
}

/**
 * Format file size for display
 */
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return "0 Bytes";
  const k = 1024;
  const sizes = ["Bytes", "KB", "MB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return Math.round(bytes / Math.pow(k, i) * 100) / 100 + " " + sizes[i];
}
