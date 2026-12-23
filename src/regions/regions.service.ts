import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type { QueryRestaurantDto } from '../restaurants/restaurant.schema.js';

@Injectable()
export class RegionsService {
  constructor(private readonly prisma: PrismaService) {}

  async findRestaurantsByRegion(
    regionName: string,
    { page, limit, foodType }: QueryRestaurantDto,
  ) {
    const where = {
      district: { province: { region: { name: regionName } } },
      ...(foodType
        ? { foodTypes: { some: { foodType: { name: foodType } } } }
        : {}),
    };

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
                    province: {
                      select: {
                        name: true,
                        region: { select: { name: true } },
                      },
                    },
                  },
                },
                foodTypes: {
                  select: { foodType: { select: { name: true } } },
                },
              },
            });

      return {
        data: data.map((r) => ({
          id: r.id,
          nameTh: r.nameTh,
          nameEn: r.nameEn,
          district: r.district.name,
          province: r.district.province.name,
          region: r.district.province.region.name,
          foodTypes: r.foodTypes.map((f) => f.foodType.name),
        })),
        meta: { page, limit, total, totalPages },
      };
    });
  }
}
