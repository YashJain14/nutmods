import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { uploadFileToS3, validateFile } from "@/lib/s3";

export async function POST(req: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const formData = await req.formData();
    const files = formData.getAll("files") as File[];

    if (!files || files.length === 0) {
      return NextResponse.json({ error: "No files provided" }, { status: 400 });
    }

    // Validate total size
    let totalSize = 0;
    for (const file of files) {
      totalSize += file.size;
    }

    const uploadedFiles: Array<{
      filename: string;
      fileUrl: string;
      fileType: string;
      fileSize: number;
    }> = [];

    // Upload each file
    for (const file of files) {
      // Validate file
      const validation = validateFile(file, totalSize - file.size);
      if (!validation.valid) {
        return NextResponse.json({ error: validation.error }, { status: 400 });
      }

      // Convert file to buffer
      const bytes = await file.arrayBuffer();
      const buffer = Buffer.from(bytes);

      // Upload to S3
      const result = await uploadFileToS3(
        buffer,
        file.name,
        file.type,
        userId
      );

      if (!result.success) {
        return NextResponse.json(
          { error: result.error || "Failed to upload file" },
          { status: 500 }
        );
      }

      uploadedFiles.push({
        filename: file.name,
        fileUrl: result.fileUrl!,
        fileType: file.type,
        fileSize: file.size,
      });
    }

    return NextResponse.json({
      success: true,
      files: uploadedFiles,
    });
  } catch (error: any) {
    console.error("Error uploading files:", error);
    return NextResponse.json(
      { error: error.message || "Internal server error" },
      { status: 500 }
    );
  }
}
