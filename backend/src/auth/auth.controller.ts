import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Request, Response } from 'express';
import { ChangePasswordDto, LoginDto, RefreshTokenDto, SignupDto, UpdatePreferencesDto } from './auth.dto';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from './jwt-auth.guard';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('login')
  @HttpCode(HttpStatus.OK)
  login(
    @Body() dto: LoginDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    return this.authService.login(dto, ip, res, req);
  }

  @Post('signup')
  signup(@Body() dto: SignupDto) {
    return this.authService.signup(dto);
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  refresh(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Body() body: RefreshTokenDto,
  ) {
    res.setHeader('Cache-Control', 'no-store');
    return this.authService.refresh(req, res, body?.refreshToken);
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  logout(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Body() body: RefreshTokenDto,
  ) {
    res.setHeader('Cache-Control', 'no-store');
    return this.authService.logout(req, res, body?.refreshToken);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  me(@Req() req: Request & { user?: unknown }, @Res({ passthrough: true }) res: Response) {
    res.setHeader('Cache-Control', 'no-store');
    const parsed = Number(process.env.JWT_ACCESS_TTL_SEC);
    const expiresInSec = Number.isFinite(parsed) && parsed > 0 ? parsed : 900;
    return { user: req.user, expiresInSec };
  }

  @Post('change-password')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  changePassword(
    @Req() req: Request & { user: { id: string } },
    @Body() dto: ChangePasswordDto,
  ) {
    return this.authService.changePassword(req.user.id, dto);
  }

  @Post('preferences')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  updatePreferences(
    @Req() req: Request & { user: { id: string } },
    @Body() dto: UpdatePreferencesDto,
  ) {
    return this.authService.updatePreferences(req.user.id, dto);
  }

  @Get('sessions')
  @UseGuards(JwtAuthGuard)
  sessions(@Req() req: Request & { user: { id: string } }) {
    return this.authService.listSessions(req.user.id);
  }

  @Post('logout-everywhere')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  logoutEverywhere(
    @Req() req: Request & { user: { id: string } },
    @Res({ passthrough: true }) res: Response,
  ) {
    return this.authService.logoutEverywhere(req.user.id, res, req);
  }
}
