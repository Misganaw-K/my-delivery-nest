import { Injectable, Inject } from "@nestjs/common"
import { ConfigService } from "@nestjs/config"
import * as sharp from "sharp"
import * as path from "path"
import * as fs from "fs"
import type { Express } from "express"

@Injectable()
export class FileUploadService {
  constructor(
    @Inject(ConfigService)
    private readonly configService: ConfigService
  ) {
    // Ensure uploads directory exists
    const uploadsDir = "./uploads"
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true })
    }
  }

  async processImage(file: Express.Multer.File, options?: { width?: number; height?: number; quality?: number }) {
    const { width = 800, height = 600, quality = 80 } = options || {}

    const outputPath = path.join(
      "uploads",
      `processed-${Date.now()}-${path.basename(file.originalname, path.extname(file.originalname))}.jpg`
    )

    await sharp(file.buffer)
      .resize(width, height, { fit: "inside", withoutEnlargement: true })
      .jpeg({ quality })
      .toFile(outputPath)

    return {
      filename: path.basename(outputPath),
      path: outputPath,
      size: fs.statSync(outputPath).size,
    }
  }

  getFileUrl(filename: string): string {
    const baseUrl = this.configService.get("BASE_URL", "http://localhost:5000")
    return `${baseUrl}/uploads/${filename}`
  }

  async uploadFile(file: Express.Multer.File): Promise<string> {
    const filename = `${Date.now()}-${file.originalname}`
    const filePath = path.join("uploads", filename)

    // Save the file
    fs.writeFileSync(filePath, file.buffer)

    return this.getFileUrl(filename)
  }

  async deleteFile(fileUrl: string): Promise<void> {
    const filename = fileUrl.split("/uploads/")[1]
    const filePath = path.join("uploads", filename)

    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath)
    }
  }
}
