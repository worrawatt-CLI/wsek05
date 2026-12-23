import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { QueryRestaurantDto } from './restaurant.schema.js';

@Injectable()
export class RestaurantsService {
  constructor(private readonly prisma: PrismaService) {}

  private buildWhere({
    province,
    foodType,
    q,
    michelinOnly,
    hasInstagram,
  }: QueryRestaurantDto): Prisma.RestaurantWhereInput {
    return {
      ...(province ? { district: { province: { name: province } } } : {}),
      ...(foodType
        ? { foodTypes: { some: { foodType: { name: foodType } } } }
        : {}),
      ...(q ? { nameTh: { startsWith: q } } : {}),
      ...(michelinOnly ? { michelinAwards: { some: {} } } : {}),
      ...(hasInstagram ? { instagram: { not: null } } : {}),
    };
  }

  async findAll(query: QueryRestaurantDto) {
    const { page, limit } = query;
    const where = this.buildWhere(query);

    return this.prisma.$transaction(async (tx) => {
      const total = await tx.restaurant.count({ where });
      const totalPages = Math.ceil(total / limit);
      const data =
        page > totalPages
          ? []
          : await tx.restaurant.findMany({
              where,
              skip: (page - 1) * limit,
              take: limit,
              orderBy: { id: 'asc' },
              select: {
                id: true,
                nameTh: true,
                nameEn: true,
                district: {
                  select: {
                    name: true,
                    province: { select: { name: true } },
                  },
                },
                foodTypes: {
                  select: { foodType: { select: { name: true } } },
                },
                _count: { select: { michelinAwards: true } },
              },
            });

      return {
        data: data.map((r) => ({
          id: r.id,
          nameTh: r.nameTh,
          nameEn: r.nameEn,
          district: r.district.name,
          province: r.district.province.name,
          foodTypes: r.foodTypes.map((f) => f.foodType.name),
          michelinCount: r._count.michelinAwards,
        })),
        meta: { page, limit, total, totalPages },
      };
    });
  }

  async findOne(id: number) {
    const restaurant = await this.prisma.restaurant.findUnique({
      where: { id },
      include: {
        district: {
          select: {
            name: true,
            province: {
              select: { name: true, region: { select: { name: true } } },
            },
          },
        },
        foodTypes: {
          select: { foodType: { select: { name: true } } },
        },
        michelinAwards: {
          select: { year: true, level: true },
          orderBy: { year: 'asc' },
        },
      },
    });
    if (!restaurant) {
      throw new NotFoundException(`ไม่พบร้านอาหารรหัส ${id}`);
    }
    const { district, foodTypes, latitude, longitude, ...rest } = restaurant;
    return {
      ...rest,
      latitude: latitude ? latitude.toNumber() : null,
      longitude: longitude ? longitude.toNumber() : null,
      district: district.name,
      province: district.province.name,
      region: district.province.region.name,
      foodTypes: foodTypes.map((f) => f.foodType.name),
    };
  }

  // ข้อ 6.4 — คืนเฉพาะร้านที่เคยได้รางวัลมิชลิน พร้อมรายการปีและระดับรางวัล
  async findMichelin() {
    const rows = await this.prisma.restaurant.findMany({
      where: { michelinAwards: { some: {} } },
      orderBy: { id: 'asc' },
      select: {
        id: true,
        nameTh: true,
        nameEn: true,
        district: {
          select: { name: true, province: { select: { name: true } } },
        },
        michelinAwards: {
          select: { year: true, level: true },
          orderBy: { year: 'asc' },
        },
      },
    });
    return {
      total: rows.length,
      data: rows.map((r) => ({
        id: r.id,
        nameTh: r.nameTh,
        nameEn: r.nameEn,
        district: r.district.name,
        province: r.district.province.name,
        awards: r.michelinAwards,
      })),
    };
  }

  // ตอนที่ 3.2 — แบบที่ 1 เขียนคำสั่งเอง (แยกตัวพิมพ์ใหญ่-เล็กด้วย BINARY)
  async searchRaw(keyword: string) {
    return this.prisma.$queryRaw<{ id: number; nameTh: string }[]>`
      SELECT id, nameTh
      FROM restaurants
      WHERE LOCATE(CAST(${keyword} AS BINARY), CAST(nameTh AS BINARY)) > 0
      ORDER BY id ASC
      LIMIT 20
    `;
  }

  // ตอนที่ 3.2 — แบบที่ 2 เขียนผ่าน ORM (ใช้ utf8mb4_unicode_ci ไม่แยกตัวพิมพ์)
  async searchOrm(keyword: string) {
    return this.prisma.restaurant.findMany({
      where: { nameTh: { contains: keyword } },
      select: { id: true, nameTh: true },
      orderBy: { id: 'asc' },
      take: 20,
    });
  }

  // ตอนที่ 1.6 — แปลงข้อผิดพลาด P2003 (onDelete: Restrict) เป็น 409 Conflict
  toHttpError(error: unknown, id?: number): unknown {
    if (!(error instanceof Prisma.PrismaClientKnownRequestError)) {
      return error;
    }
    if (error.code === 'P2025' && id !== undefined) {
      return new NotFoundException(`ไม่พบร้านอาหารรหัส ${id}`);
    }
    if (error.code === 'P2003') {
      return new ConflictException({
        statusCode: 409,
        message: 'ลบไม่ได้เพราะมีข้อมูลอื่นอ้างถึงอยู่',
        errors: [
          { field: 'id', message: 'ยังมีข้อมูลในตารางอื่นอ้างถึงแถวนี้' },
        ],
      });
    }
    return error;
  }
}
