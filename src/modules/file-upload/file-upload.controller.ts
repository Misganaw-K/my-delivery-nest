import {
  Controller,
  Post,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  UploadedFiles,
  Body,
  BadRequestException,
  Inject,
  Delete,
  Param,
} from "@nestjs/common"
import { FileInterceptor, FilesInterceptor } from "@nestjs/platform-express"
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiConsumes } from "@nestjs/swagger"
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard"
import { RolesGuard } from "../../common/guards/roles.guard"
import { Roles } from "../../common/decorators/roles.decorator"
import { UserRole } from "../../common/enums/user-role.enum"
import { FileUploadService } from "./file-upload.service"
import type { Express } from "express"

@ApiTags("File Upload")
@Controller("file-upload")
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class FileUploadController {
  constructor(
    @Inject(FileUploadService)
    private readonly fileUploadService: FileUploadService
  ) {}

  @Post("upload")
  @UseInterceptors(FileInterceptor("file"))
  @ApiConsumes("multipart/form-data")
  @ApiOperation({ summary: "Upload a file" })
  @ApiResponse({ status: 201, description: "File uploaded successfully" })
  async uploadFile(@UploadedFile() file: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException("No file uploaded")
    }
    return this.fileUploadService.uploadFile(file)
  }

  @Post("image")
  @UseInterceptors(FileInterceptor("file"))
  @ApiConsumes("multipart/form-data")
  @ApiOperation({ summary: "Upload and process an image" })
  @ApiResponse({ status: 201, description: "Image processed and uploaded successfully" })
  async uploadImage(
    @UploadedFile() file: Express.Multer.File,
    @Body("width") width?: number,
    @Body("height") height?: number,
    @Body("quality") quality?: number,
  ) {
    if (!file) {
      throw new BadRequestException("No file uploaded")
    }

    const allowedMimeTypes = ["image/jpeg", "image/png", "image/gif"]
    if (!allowedMimeTypes.includes(file.mimetype)) {
      throw new BadRequestException("Invalid file type. Only JPEG, PNG, and GIF images are allowed.")
    }

    return this.fileUploadService.processImage(file, { width, height, quality })
  }

  @Post("document")
  @UseInterceptors(FileInterceptor("document"))
  @ApiOperation({ summary: "Upload document" })
  @ApiConsumes("multipart/form-data")
  @ApiResponse({ status: 201, description: "Document uploaded successfully" })
  async uploadDocument(@UploadedFile() file: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException("No file uploaded")
    }

    const url = this.fileUploadService.getFileUrl(file.filename)

    return {
      filename: file.filename,
      originalName: file.originalname,
      url,
      size: file.size,
      mimetype: file.mimetype,
    }
  }

  @Post("multiple")
  @UseInterceptors(FilesInterceptor("files", 5))
  @ApiConsumes("multipart/form-data")
  @ApiOperation({ summary: "Upload multiple files" })
  @ApiResponse({ status: 201, description: "Files uploaded successfully" })
  async uploadMultipleFiles(@UploadedFiles() files: Express.Multer.File[]) {
    if (!files || files.length === 0) {
      throw new BadRequestException("No files uploaded")
    }

    const results = await Promise.all(
      files.map(file => this.fileUploadService.uploadFile(file))
    )

    return {
      uploadedFiles: results.map((url, index) => ({
        originalName: files[index].originalname,
        url
      }))
    }
  }

  @Delete(":fileUrl")
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: "Delete a file (Admin only)" })
  @ApiResponse({ status: 200, description: "File deleted successfully" })
  async deleteFile(@Param("fileUrl") fileUrl: string) {
    await this.fileUploadService.deleteFile(fileUrl)
    return { message: "File deleted successfully" }
  }
}
