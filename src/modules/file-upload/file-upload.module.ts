import { Module } from "@nestjs/common"
import { MulterModule } from "@nestjs/platform-express"
import { ConfigModule, ConfigService } from "@nestjs/config"
import { FileUploadController } from "./file-upload.controller"
import { FileUploadService } from "./file-upload.service"
import { diskStorage } from "multer"
import * as path from "path"

@Module({
  imports: [
    ConfigModule,
    MulterModule.registerAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => ({
        storage: diskStorage({
          destination: "./uploads",
          filename: (req, file, cb) => {
            const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9)
            cb(null, `${uniqueSuffix}${path.extname(file.originalname)}`)
          },
        }),
        fileFilter: (req, file, cb) => {
          const allowedMimeTypes = [
            "image/jpeg",
            "image/png",
            "image/gif",
            "application/pdf",
            "application/msword",
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
          ]
          
          if (allowedMimeTypes.includes(file.mimetype)) {
            cb(null, true)
          } else {
            cb(new Error("Invalid file type"), false)
          }
        },
        limits: {
          fileSize: 5 * 1024 * 1024, // 5MB
        },
      }),
      inject: [ConfigService],
    }),
  ],
  controllers: [FileUploadController],
  providers: [FileUploadService],
  exports: [FileUploadService],
})
export class FileUploadModule {}
