import {
  BadRequestException,
  Controller,
  ForbiddenException,
  Get,
  Module,
  NotFoundException,
  Param,
  Post,
  Query,
  Req,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Role } from '@prisma/client';
import { createHmac, randomUUID } from 'crypto';
import { Request, Response } from 'express';
import * as fs from 'fs';
import { diskStorage } from 'multer';
import * as path from 'path';
import { AuthModule } from '../auth/auth.module';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { PrismaService } from '../prisma/prisma.service';

const STORAGE_ROOT = path.resolve(process.cwd(), 'storage', 'uploads');
fs.mkdirSync(STORAGE_ROOT, { recursive: true });

const ALLOWED_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp', 'application/pdf']);

function signingSecret(): string {
  return process.env.JWT_ACCESS_SECRET || 'sanidhyam-dev-access-secret-change-in-prod-32chars';
}

export function createSignedUrlPath(documentId: string): string {
  const exp = Date.now() + 15 * 60 * 1000;
  const sig = createHmac('sha256', signingSecret())
    .update(`${documentId}:${exp}`)
    .digest('hex');
  return `/api/v1/uploads/signed/${documentId}?exp=${exp}&sig=${sig}`;
}

@Controller('uploads')
export class UploadsController {
  constructor(private readonly prisma: PrismaService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: (_req, _file, cb) => cb(null, STORAGE_ROOT),
        filename: (_req, file, cb) => {
          const ext = path.extname(file.originalname || '').replace(/[^a-zA-Z0-9.]/g, '');
          cb(null, `${Date.now()}-${randomUUID()}${ext}`);
        },
      }),
      limits: { fileSize: 10 * 1024 * 1024 },
      fileFilter: (_req, file, cb) => {
        if (!ALLOWED_MIMES.has(file.mimetype)) {
          return cb(new BadRequestException('Only JPG, PNG, WebP or PDF files up to 10 MB are allowed.'), false);
        }
        cb(null, true);
      },
    }),
  )
  async uploadFile(
    @UploadedFile() file: Express.Multer.File,
    @Req() req: Request & { user: { id: string; role: Role } },
  ) {
    if (!file) {
      throw new BadRequestException('No file uploaded.');
    }
    const type = String(req.body?.type || 'OTHER').toUpperCase();
    const title = String(req.body?.title || file.originalname);
    const careRequestId = req.body?.careRequestId ? String(req.body.careRequestId) : null;
    const expiresAt = req.body?.expiresAt ? new Date(String(req.body.expiresAt)) : null;

    const doc = await this.prisma.document.create({
      data: {
        ownerUserId: req.user.id,
        careRequestId,
        type,
        title,
        fileName: file.originalname,
        storageKey: file.filename,
        mimeType: file.mimetype,
        sizeBytes: file.size,
        expiresAt: expiresAt && !Number.isNaN(expiresAt.getTime()) ? expiresAt : null,
      },
    });

    return {
      document: {
        ...doc,
        signedUrl: createSignedUrlPath(doc.id),
      },
    };
  }

  @Get('signed/:id')
  @UseGuards(JwtAuthGuard)
  async downloadSigned(
    @Param('id') id: string,
    @Query('exp') expRaw: string,
    @Query('sig') sig: string,
    @Req() req: Request & { user: { id: string; role: Role } },
    @Res() res: Response,
  ) {
    const exp = Number(expRaw);
    if (!exp || Date.now() > exp) {
      throw new ForbiddenException('Signed link expired.');
    }
    const expected = createHmac('sha256', signingSecret()).update(`${id}:${exp}`).digest('hex');
    if (sig !== expected) {
      throw new ForbiddenException('Invalid file signature.');
    }

    const doc = await this.prisma.document.findUnique({ where: { id } });
    if (!doc) throw new NotFoundException('Document not found.');

    if (req.user.role !== Role.ADMIN && doc.ownerUserId !== req.user.id) {
      if (req.user.role === Role.CARE_REQUESTER) {
        const acceptedLink = await this.prisma.careRequest.findFirst({
          where: {
            requesterUserId: req.user.id,
            assignedPartnerId: doc.ownerUserId,
            status: { in: ['ACCEPTED', 'ACTIVE', 'PAUSED', 'COMPLETED'] },
          },
        });
        if (!acceptedLink) throw new ForbiddenException('Partner documents are visible only after acceptance.');
      } else {
        throw new ForbiddenException('Access denied.');
      }
    }

    if (req.user.role === Role.ADMIN) {
      await this.prisma.auditLog.create({
        data: {
          actorUserId: req.user.id,
          action: 'VIEW_DOCUMENT',
          targetType: 'Document',
          targetId: doc.id,
          details: { fileName: doc.fileName, ownerUserId: doc.ownerUserId },
        },
      });
    }

    const absPath = path.resolve(STORAGE_ROOT, doc.storageKey);
    if (!fs.existsSync(absPath)) throw new NotFoundException('File missing on storage.');
    res.setHeader('Content-Type', doc.mimeType);
    res.setHeader('Content-Disposition', `inline; filename="${doc.fileName.replace(/"/g, '')}"`);
    fs.createReadStream(absPath).pipe(res);
  }
}

@Module({
  imports: [AuthModule],
  controllers: [UploadsController],
  exports: [],
})
export class UploadsModule {}
