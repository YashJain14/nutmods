# File Upload Implementation for Threads

## Overview

File upload functionality has been successfully implemented for threads in the ModConnect forum. Users can now attach files (PDF, DOCX, and images) when creating threads, with files stored in AWS S3.

## Features Implemented

### 1. File Upload Support
- **Supported file types**: PDF, DOCX, and images (JPEG, JPG, PNG, GIF, WebP)
- **Maximum total file size**: 80MB per thread
- **Multiple files**: Users can upload multiple files per thread

### 2. User Interface Updates

#### CreateThreadDialog Component
- Added file upload section with drag-and-drop UI
- Real-time file validation (type and size)
- Visual preview of selected files before upload
- File size display for each attachment
- Remove file functionality before submission
- Upload progress indicator

#### ThreadCard Component
- Displays attachment count with paperclip icon
- Shows preview of up to 3 attachments
- Displays filename and file type icon (image or document)
- "+X more" indicator for threads with more than 3 attachments

#### Thread Detail Pages
- Full attachments section with:
  - Image preview for image files
  - File icon for documents (PDF, DOCX)
  - Filename and file size display
  - Download button for each attachment
  - Responsive image display using Next.js Image component

### 3. Backend Implementation

#### S3 Configuration (`src/lib/s3.ts`)
- AWS S3 client setup
- File validation functions
- File upload to S3 with unique naming
- File deletion from S3 (for future cleanup)
- Helper functions for file size formatting

#### Upload API Route (`src/app/api/upload/route.ts`)
- Handles multipart form data uploads
- Validates file types and sizes
- Uploads files to S3
- Returns file URLs and metadata

#### Database Schema
The Thread model already includes an `attachments` array field:
```typescript
attachments: [{
  filename: String,
  fileUrl: String,
  fileType: String,
  fileSize: Number
}]
```

## Setup Instructions

### 1. AWS S3 Configuration

#### Create an S3 Bucket
1. Log in to AWS Console
2. Navigate to S3
3. Create a new bucket with these settings:
   - **Bucket name**: Choose a unique name (e.g., `modconnect-uploads`)
   - **Region**: us-east-1 (or your preferred region)
   - **Block Public Access**: Keep enabled initially
   - **Bucket Versioning**: Optional
   - **Encryption**: Enable (recommended)

#### Configure Bucket Policy
Add this bucket policy to allow public read access:
```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "PublicReadGetObject",
      "Effect": "Allow",
      "Principal": "*",
      "Action": "s3:GetObject",
      "Resource": "arn:aws:s3:::YOUR-BUCKET-NAME/*"
    }
  ]
}
```

#### Configure CORS
Add this CORS configuration:
```json
[
  {
    "AllowedHeaders": ["*"],
    "AllowedMethods": ["GET", "PUT", "POST", "DELETE"],
    "AllowedOrigins": ["*"],
    "ExposeHeaders": []
  }
]
```

#### Create IAM User
1. Navigate to IAM in AWS Console
2. Create a new user for programmatic access
3. Attach this policy:
```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "s3:PutObject",
        "s3:GetObject",
        "s3:DeleteObject"
      ],
      "Resource": "arn:aws:s3:::YOUR-BUCKET-NAME/*"
    }
  ]
}
```
4. Save the Access Key ID and Secret Access Key

### 2. Environment Variables

Add these variables to your `.env.local` file:

```env
# AWS S3 Configuration (for file uploads)
AWS_ACCESS_KEY_ID=your_access_key_id_here
AWS_SECRET_ACCESS_KEY=your_secret_access_key_here
AWS_REGION=us-east-1
AWS_S3_BUCKET_NAME=your_bucket_name_here
```

Replace the placeholder values with your actual AWS credentials.

### 3. Next.js Configuration

The `next.config.ts` file has been updated to allow images from S3:
```typescript
images: {
  remotePatterns: [
    {
      protocol: 'https',
      hostname: '*.s3.*.amazonaws.com',
    },
    {
      protocol: 'https',
      hostname: '*.amazonaws.com',
    },
  ],
}
```

## File Structure

### New Files Created
- `src/lib/s3.ts` - S3 configuration and utilities
- `src/app/api/upload/route.ts` - File upload API endpoint
- `.env.example` - Environment variables template

### Modified Files
- `src/components/forum/CreateThreadDialog.tsx` - Added file upload UI
- `src/components/forum/ThreadCard.tsx` - Added attachments preview
- `src/app/forum/courses/[courseCode]/page.tsx` - Updated thread creation handler
- `src/app/forum/professors/[professorId]/page.tsx` - Updated thread creation handler
- `src/app/forum/courses/[courseCode]/threads/[threadId]/page.tsx` - Added attachments display
- `src/app/forum/professors/[professorId]/threads/[threadId]/page.tsx` - Added attachments display
- `next.config.ts` - Added S3 image domain configuration

## Usage

### For Users

1. **Creating a Thread with Attachments**:
   - Click "Create Thread" button
   - Fill in title and content
   - Click the "Click to upload files" area
   - Select files (PDF, DOCX, or images)
   - Review selected files
   - Click "Create Thread" to upload and post

2. **Viewing Attachments**:
   - Thread cards show attachment count and preview
   - Click thread to see full attachments
   - Images are displayed inline
   - Documents show file icon
   - Click "Download" button to download any file

### For Developers

#### Uploading Files
```typescript
// Example: Upload files to S3
const formData = new FormData()
files.forEach(file => formData.append("files", file))

const response = await fetch("/api/upload", {
  method: "POST",
  body: formData
})

const { files: uploadedFiles } = await response.json()
```

#### Creating Thread with Attachments
```typescript
const threadData = {
  title: "Thread Title",
  content: "Thread content",
  type: "notes",
  tags: ["tag1"],
  attachments: uploadedFiles // Array of { filename, fileUrl, fileType, fileSize }
}

await fetch('/api/forum/threads', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(threadData)
})
```

## Security Considerations

1. **File Type Validation**: Only PDF, DOCX, and images are allowed
2. **File Size Limits**: 80MB total per thread
3. **S3 Access Control**: Files are stored in S3 with public read access
4. **Unique File Names**: Files are renamed with timestamp and random string to prevent collisions
5. **User Authentication**: File uploads require authentication via Clerk

## Future Enhancements

Potential improvements:
1. **Virus Scanning**: Integrate with AWS Lambda for virus scanning
2. **File Compression**: Compress images before upload
3. **Progress Bar**: Show upload progress for large files
4. **Drag & Drop**: Enhanced drag-and-drop interface
5. **File Cleanup**: Delete S3 files when threads are deleted
6. **Image Optimization**: Automatic image resizing and optimization
7. **Preview Generation**: Generate thumbnails for documents

## Troubleshooting

### Files Not Uploading
- Check AWS credentials in `.env.local`
- Verify S3 bucket name is correct
- Ensure bucket policy allows uploads
- Check CORS configuration

### Images Not Displaying
- Verify `next.config.ts` includes S3 domain
- Check S3 bucket policy allows public read
- Ensure file URLs are correct

### File Size Errors
- Total file size must not exceed 80MB
- Individual files can be up to 80MB

## Testing

To test the implementation:
1. Create a thread with various file types
2. Upload images and verify preview
3. Upload PDF/DOCX and verify download
4. Test file size limits
5. Test invalid file types
6. Verify thread card shows attachments
7. Verify thread detail page displays files correctly

## Dependencies

New packages installed:
- `@aws-sdk/client-s3` - AWS S3 SDK
- `@aws-sdk/s3-request-presigner` - S3 URL signing (for future use)

## Support

For issues or questions:
- Check AWS S3 documentation
- Review Next.js Image documentation
- Check the console for error messages
- Verify environment variables are set correctly
