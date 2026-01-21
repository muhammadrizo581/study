import {
  Injectable,
  ConflictException,
  UnauthorizedException,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';
import { MailService } from '../mail/mail.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { randomBytes } from 'crypto';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
    private configService: ConfigService,
    private mailService: MailService,
  ) {}

  // Token generatsiya qilish
  private async generateTokens(userId: number) {
    const payload = { sub: userId };

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(payload, {
        secret: this.configService.get('JWT_ACCESS_SECRET'),
        expiresIn: this.configService.get('JWT_ACCESS_EXPIRATION'),
      }),
      this.jwtService.signAsync(payload, {
        secret: this.configService.get('JWT_REFRESH_SECRET'),
        expiresIn: this.configService.get('JWT_REFRESH_EXPIRATION'),
      }),
    ]);

    return { accessToken, refreshToken };
  }

  // Refresh token ni hash qilish va saqlash
  private async updateRefreshToken(userId: number, refreshToken: string) {
    const hashedRefreshToken = await bcrypt.hash(refreshToken, 10);
    await this.prisma.user.update({
      where: { id: userId },
      data: { refreshToken: hashedRefreshToken },
    });
  }

  // Ro'yxatdan o'tish
  async register(dto: RegisterDto) {
    // Telefon raqami mavjudligini tekshirish
    const existingUser = await this.prisma.user.findUnique({
      where: { phone: dto.phone },
    });

    if (existingUser) {
      throw new ConflictException('Bu telefon raqami allaqachon ro\'yxatdan o\'tgan');
    }

    // Email mavjudligini tekshirish (agar email berilgan bo'lsa)
    if (dto.email) {
      const existingEmail = await this.prisma.user.findUnique({
        where: { email: dto.email },
      });

      if (existingEmail) {
        throw new ConflictException('Bu email allaqachon ro\'yxatdan o\'tgan');
      }
    }

    // Parolni hash qilish
    const hashedPassword = await bcrypt.hash(dto.password, 10);

    // Email verification token yaratish
    const emailVerifyToken = dto.email ? randomBytes(32).toString('hex') : null;

    // Foydalanuvchi yaratish
    const user = await this.prisma.user.create({
      data: {
        phone: dto.phone,
        email: dto.email,
        password: hashedPassword,
        fullName: dto.fullName,
        emailVerifyToken,
      },
      select: {
        id: true,
        phone: true,
        email: true,
        fullName: true,
        role: true,
        isEmailVerified: true,
        createdAt: true,
      },
    });

    // Email yuborish (agar email berilgan bo'lsa)
    if (dto.email && emailVerifyToken) {
      try {
        await this.mailService.sendVerificationEmail(dto.email, emailVerifyToken);
      } catch (error) {
        console.error('Email yuborishda xatolik:', error);
        // Email yuborilmasa ham ro'yxatdan o'tish davom etadi
      }
    }

    // Tokenlar generatsiya qilish
    const tokens = await this.generateTokens(user.id);

    // Refresh token ni saqlash
    await this.updateRefreshToken(user.id, tokens.refreshToken);

    return {
      user,
      ...tokens,
    };
  }

  // Tizimga kirish
  async login(dto: LoginDto) {
    // Foydalanuvchini topish
    const user = await this.prisma.user.findUnique({
      where: { phone: dto.phone },
    });

    if (!user) {
      throw new UnauthorizedException('Telefon raqami yoki parol noto\'g\'ri');
    }

    // Parolni tekshirish
    const isPasswordValid = await bcrypt.compare(dto.password, user.password);

    if (!isPasswordValid) {
      throw new UnauthorizedException('Telefon raqami yoki parol noto\'g\'ri');
    }

    // Tokenlar generatsiya qilish
    const tokens = await this.generateTokens(user.id);

    // Refresh token ni saqlash
    await this.updateRefreshToken(user.id, tokens.refreshToken);

    return {
      user: {
        id: user.id,
        phone: user.phone,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
        isEmailVerified: user.isEmailVerified,
      },
      ...tokens,
    };
  }

  // Email ni tasdiqlash
  async verifyEmail(token: string) {
    const user = await this.prisma.user.findFirst({
      where: { emailVerifyToken: token },
    });

    if (!user) {
      throw new BadRequestException('Noto\'g\'ri yoki muddati o\'tgan token');
    }

    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        isEmailVerified: true,
        emailVerifyToken: null,
      },
    });

    return { message: 'Email muvaffaqiyatli tasdiqlandi' };
  }

  // Refresh token orqali yangi access token olish
  async refreshTokens(userId: number, refreshToken: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user || !user.refreshToken) {
      throw new UnauthorizedException('Kirish rad etildi');
    }

    const isRefreshTokenValid = await bcrypt.compare(
      refreshToken,
      user.refreshToken,
    );

    if (!isRefreshTokenValid) {
      throw new UnauthorizedException('Kirish rad etildi');
    }

    const tokens = await this.generateTokens(user.id);
    await this.updateRefreshToken(user.id, tokens.refreshToken);

    return tokens;
  }

  // Tizimdan chiqish
  async logout(userId: number) {
    await this.prisma.user.update({
      where: { id: userId },
      data: { refreshToken: null },
    });

    return { message: 'Tizimdan muvaffaqiyatli chiqildi' };
  }

  // Email verification xabarini qayta yuborish
  async resendVerificationEmail(userId: number) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException('Foydalanuvchi topilmadi');
    }

    if (!user.email) {
      throw new BadRequestException('Email manzil mavjud emas');
    }

    if (user.isEmailVerified) {
      throw new BadRequestException('Email allaqachon tasdiqlangan');
    }

    // Yangi token yaratish
    const emailVerifyToken = randomBytes(32).toString('hex');

    await this.prisma.user.update({
      where: { id: userId },
      data: { emailVerifyToken },
    });

    await this.mailService.sendVerificationEmail(user.email, emailVerifyToken);

    return { message: 'Tasdiqlash xabari qayta yuborildi' };
  }
}