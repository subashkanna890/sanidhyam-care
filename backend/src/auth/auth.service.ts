import {
  ConflictException,
  ForbiddenException,
  HttpException,
  HttpStatus,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { AccountStatus, Role } from '@prisma/client';
import * as argon2 from 'argon2';
import { createHash, randomUUID } from 'crypto';
import { Request, Response } from 'express';
import { PrismaService } from '../prisma/prisma.service';
import { ChangePasswordDto, LoginDto, PublicSignupRole, SignupDto, UpdatePreferencesDto } from './auth.dto';

export const ACCESS_COOKIE = 'sanidhyam_access';
export const REFRESH_COOKIE = 'sanidhyam_refresh';

const DEFAULT_ACCESS_TTL_SEC = 15 * 60;
const REFRESH_TTL_SEC = 7 * 24 * 60 * 60;
const REMEMBER_ME_REFRESH_TTL_SEC = 30 * 24 * 60 * 60;

@Injectable()
export class AuthService {
  private readonly attempts = new Map<string, number[]>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  private accessSecret(): string {
    return process.env.JWT_ACCESS_SECRET || 'sanidhyam-dev-access-secret-change-in-prod-32chars';
  }

  private refreshSecret(): string {
    return process.env.JWT_REFRESH_SECRET || 'sanidhyam-dev-refresh-secret-change-in-prod-32chars';
  }

  private hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  private checkRateLimit(key: string): void {
    const now = Date.now();
    const windowMs = 60_000;
    const recent = (this.attempts.get(key) ?? []).filter((ts) => now - ts < windowMs);
    if (recent.length >= 5) {
      this.attempts.set(key, recent);
      throw new HttpException(
        {
          code: 'RATE_LIMITED',
          message: 'Too many login attempts. Please wait a minute and try again.',
        },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    recent.push(now);
    this.attempts.set(key, recent);
  }

  private accessTtlSec(): number {
    const parsed = Number(process.env.JWT_ACCESS_TTL_SEC);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : DEFAULT_ACCESS_TTL_SEC;
  }

  private cookieBaseOptions(isHttps: boolean) {
    const domain = process.env.COOKIE_DOMAIN?.trim() || undefined;
    return {
      httpOnly: true,
      sameSite: 'lax' as const,
      secure: isHttps,
      path: '/',
      ...(domain ? { domain } : {}),
    };
  }

  private isHttpsRequest(req?: Request): boolean {
    if (process.env.COOKIE_SECURE === 'true') return true;
    if (process.env.COOKIE_SECURE === 'false') return false;
    if (!req) return process.env.NODE_ENV === 'production';
    const xfProto = req.headers['x-forwarded-proto'];
    if (typeof xfProto === 'string' && xfProto.split(',')[0].trim() === 'https') return true;
    return Boolean(req.secure);
  }

  private setAuthCookies(
    res: Response,
    accessToken: string,
    refreshToken: string,
    isHttps: boolean,
    refreshTtlSec: number,
  ): void {
    const base = this.cookieBaseOptions(isHttps);
    res.cookie(ACCESS_COOKIE, accessToken, {
      ...base,
      maxAge: this.accessTtlSec() * 1000,
    });
    res.cookie(REFRESH_COOKIE, refreshToken, {
      ...base,
      maxAge: refreshTtlSec * 1000,
    });
  }

  clearAuthCookies(res: Response, req?: Request): void {
    const base = this.cookieBaseOptions(this.isHttpsRequest(req));
    res.clearCookie(ACCESS_COOKIE, base);
    res.clearCookie(REFRESH_COOKIE, base);
  }

  private async issueSession(
    user: {
      id: string;
      fullName: string;
      email: string;
      phone: string | null;
      role: Role;
      adminSubRole?: string | null;
      status: AccountStatus;
    },
    res: Response,
    isHttps: boolean,
    rememberMe = false,
    includeMobileTokens = false,
  ) {
    const accessTtlSec = this.accessTtlSec();
    const refreshTtlSec = rememberMe ? REMEMBER_ME_REFRESH_TTL_SEC : REFRESH_TTL_SEC;

    const accessToken = await this.jwtService.signAsync(
      {
        sub: user.id,
        email: user.email,
        role: user.role,
        status: user.status,
      },
      { secret: this.accessSecret(), expiresIn: accessTtlSec },
    );

    const jti = randomUUID();
    const refreshToken = await this.jwtService.signAsync(
      { sub: user.id, jti, rememberMe },
      { secret: this.refreshSecret(), expiresIn: refreshTtlSec },
    );

    await this.prisma.refreshToken.create({
      data: {
        userId: user.id,
        tokenHash: this.hashToken(refreshToken),
        expiresAt: new Date(Date.now() + refreshTtlSec * 1000),
      },
    });

    this.setAuthCookies(res, accessToken, refreshToken, isHttps, refreshTtlSec);
    return {
      user: {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        phone: user.phone,
        role: user.role,
        adminSubRole: user.role === Role.ADMIN ? user.adminSubRole || 'SUPER_ADMIN' : null,
        status: user.status,
      },
      expiresInSec: accessTtlSec,
      ...(includeMobileTokens ? { accessToken, refreshToken } : {}),
    };
  }

  async login(dto: LoginDto, ip: string, res: Response, req?: Request) {
    const email = dto.email.trim().toLowerCase();
    this.checkRateLimit(`${ip}:${email}`);

    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user) {
      throw new UnauthorizedException({
        code: 'INVALID_CREDENTIALS',
        message: 'Invalid email or password',
      });
    }

    const valid = await argon2.verify(user.passwordHash, dto.password);
    if (!valid) {
      throw new UnauthorizedException({
        code: 'INVALID_CREDENTIALS',
        message: 'Invalid email or password',
      });
    }

    if (user.status === AccountStatus.PENDING_VERIFICATION) {
      throw new ForbiddenException({
        code: 'ACCOUNT_NOT_VERIFIED',
        status: user.status,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        infoRequestNote: user.infoRequestNote,
        createdAt: user.createdAt,
        message: 'Account under verification',
      });
    }

    if (user.status === AccountStatus.REJECTED) {
      throw new ForbiddenException({
        code: 'ACCOUNT_REJECTED',
        status: user.status,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        rejectionReason: user.rejectionReason,
        message: 'Your account application was not approved.',
      });
    }

    if (user.status === AccountStatus.SUSPENDED) {
      throw new ForbiddenException({
        code: 'ACCOUNT_SUSPENDED',
        status: user.status,
        message: 'Your account is currently suspended. Please contact Sanidhyam support.',
      });
    }

    this.attempts.delete(`${ip}:${email}`);
    const isMobile = req?.headers['x-client-type'] === 'mobile';
    return this.issueSession(
      user,
      res,
      this.isHttpsRequest(req),
      Boolean(dto.rememberMe),
      isMobile,
    );
  }

  async signup(dto: SignupDto) {
    const email = dto.email.trim().toLowerCase();
    const existing = await this.prisma.user.findUnique({ where: { email } });
    if (existing) {
      throw new ConflictException({
        code: 'EMAIL_EXISTS',
        message: 'An account with this email already exists.',
      });
    }

    const passwordHash = await argon2.hash(dto.password);
    const role = dto.role === PublicSignupRole.CARE_PARTNER ? Role.CARE_PARTNER : Role.CARE_REQUESTER;
    const city = dto.city?.trim() || 'Thiruvananthapuram';

    const user = await this.prisma.user.create({
      data: {
        fullName: dto.fullName.trim(),
        email,
        phone: dto.phone?.trim() || null,
        passwordHash,
        role,
        status: AccountStatus.PENDING_VERIFICATION,
        ...(role === Role.CARE_PARTNER
          ? {
              partnerProfile: {
                create: {
                  city,
                  experienceYears: 1,
                  skills: [dto.primarySkill?.trim() || 'Elderly Companionship'],
                  languages: ['Malayalam', 'English'],
                  idProofName: 'submitted-on-signup.pdf',
                  policeClearanceName: 'pending-upload.pdf',
                  certificateNames: [],
                },
              },
            }
          : {
              requesterProfile: {
                create: {
                  city,
                  relationshipToElder: dto.relationshipToElder?.trim() || 'Family Member',
                  idProofName: 'submitted-on-signup.pdf',
                  ...(dto.elderName
                    ? {
                        elders: {
                          create: {
                            name: dto.elderName.trim(),
                            age: 74,
                            gender: 'Prefer not to say',
                            healthSummary: 'Submitted during registration',
                            mobilityLevel: 'Independent with support',
                            emergencyContact: dto.phone?.trim() || '+91 98470 00108',
                          },
                        },
                      }
                    : {}),
                },
              },
            }),
      },
      select: {
        id: true,
        fullName: true,
        email: true,
        role: true,
        status: true,
        createdAt: true,
      },
    });

    await this.prisma.auditLog.create({
      data: {
        actorUserId: user.id,
        action: 'USER_SIGNUP',
        targetType: 'User',
        targetId: user.id,
        details: { role: user.role, status: user.status },
      },
    });

    const admins = await this.prisma.user.findMany({
      where: { role: Role.ADMIN, status: AccountStatus.VERIFIED },
      select: { id: true },
    });

    if (admins.length > 0) {
      await this.prisma.notification.createMany({
        data: admins.map((admin) => ({
          userId: admin.id,
          title: `New ${user.role === Role.CARE_PARTNER ? 'Sanidhyam Companion' : 'Care Requester'} signup`,
          body: `${user.fullName} (${user.email}) is waiting for verification.`,
        })),
      });
    }

    return {
      user,
      message: 'Thank you, your account is submitted. Our team will verify it shortly.',
    };
  }

  async refresh(req: Request, res: Response, bodyRefreshToken?: string) {
    const raw = req.cookies?.[REFRESH_COOKIE] || bodyRefreshToken;
    if (!raw) {
      throw new UnauthorizedException({ code: 'NO_REFRESH_TOKEN', message: 'Refresh token missing.' });
    }

    let decoded: { sub: string; jti: string; rememberMe?: boolean };
    try {
      decoded = await this.jwtService.verifyAsync(raw, { secret: this.refreshSecret() });
    } catch {
      this.clearAuthCookies(res, req);
      throw new UnauthorizedException({ code: 'INVALID_REFRESH', message: 'Refresh token invalid.' });
    }

    const tokenHash = this.hashToken(raw);
    const stored = await this.prisma.refreshToken.findUnique({ where: { tokenHash } });
    if (!stored || stored.revokedAt || stored.expiresAt < new Date()) {
      const recentlyRotated =
        Boolean(stored?.revokedAt) &&
        Date.now() - (stored!.revokedAt as Date).getTime() < 30_000;
      if (!recentlyRotated) {
        this.clearAuthCookies(res, req);
      }
      throw new UnauthorizedException({ code: 'REFRESH_REVOKED', message: 'Session expired.' });
    }

    await this.prisma.refreshToken.update({
      where: { id: stored.id },
      data: { revokedAt: new Date() },
    });

    const user = await this.prisma.user.findUnique({ where: { id: decoded.sub } });
    if (!user || user.status !== AccountStatus.VERIFIED) {
      this.clearAuthCookies(res, req);
      throw new ForbiddenException({ code: 'ACCOUNT_NOT_VERIFIED', message: 'Account not active.' });
    }

    const isMobile = req.headers['x-client-type'] === 'mobile' || Boolean(bodyRefreshToken);
    return this.issueSession(
      user,
      res,
      this.isHttpsRequest(req),
      Boolean(decoded.rememberMe),
      isMobile,
    );
  }

  async logout(req: Request, res: Response, bodyRefreshToken?: string) {
    const raw = req.cookies?.[REFRESH_COOKIE] || bodyRefreshToken;
    if (raw) {
      const tokenHash = this.hashToken(raw);
      await this.prisma.refreshToken.updateMany({
        where: { tokenHash, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }
    this.clearAuthCookies(res, req);
    return { ok: true, message: 'Signed out cleanly.' };
  }

  async changePassword(userId: string, dto: ChangePasswordDto) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new UnauthorizedException({ message: 'Account not found.' });
    }
    const valid = await argon2.verify(user.passwordHash, dto.currentPassword);
    if (!valid) {
      throw new UnauthorizedException({
        code: 'INVALID_CREDENTIALS',
        message: 'Current password is incorrect.',
      });
    }
    const passwordHash = await argon2.hash(dto.newPassword);
    await this.prisma.user.update({
      where: { id: userId },
      data: { passwordHash },
    });
    await this.prisma.auditLog.create({
      data: {
        actorUserId: userId,
        action: 'PASSWORD_CHANGED',
        targetType: 'User',
        targetId: userId,
      },
    });
    return { ok: true, message: 'Password updated successfully.' };
  }

  async updatePreferences(userId: string, dto: UpdatePreferencesDto) {
    const user = await this.prisma.user.update({
      where: { id: userId },
      data: {
        ...(dto.fullName !== undefined ? { fullName: dto.fullName.trim() } : {}),
        ...(dto.phone !== undefined ? { phone: dto.phone.trim() || null } : {}),
        ...(dto.notifEmail !== undefined ? { notifEmail: dto.notifEmail } : {}),
        ...(dto.notifPush !== undefined ? { notifPush: dto.notifPush } : {}),
        ...(dto.expoPushToken !== undefined ? { expoPushToken: dto.expoPushToken } : {}),
      },
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        role: true,
        status: true,
        notifEmail: true,
        notifPush: true,
      },
    });
    return { user };
  }

  async listSessions(userId: string) {
    return this.prisma.refreshToken.findMany({
      where: { userId, revokedAt: null, expiresAt: { gt: new Date() } },
      orderBy: { createdAt: 'desc' },
      select: { id: true, createdAt: true, expiresAt: true },
    });
  }

  async logoutEverywhere(userId: string, res: Response, req?: Request) {
    await this.prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    this.clearAuthCookies(res, req);
    return { ok: true, message: 'All active sessions revoked.' };
  }
}
