import { ConflictException, NotFoundException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { Prisma } from '../generated/prisma/client.js';
import { mapPrismaError } from '../common/prisma/prisma-error.helper.js';
import {
  QueryRestaurantSchema,
  RestaurantIdParamSchema,
} from './restaurant.schema.js';
import { RestaurantsService } from './restaurants.service.js';

function createKnownError(code: string) {
  return new Prisma.PrismaClientKnownRequestError(`Mock ${code}`, {
    code,
    clientVersion: '7.10.1',
  });
}

describe('Lab 05 — RestaurantsService & Zod Schemas', () => {
  it('validates QueryRestaurantSchema defaults and rejects invalid inputs', () => {
    const ok = QueryRestaurantSchema.parse({});
    expect(ok).toEqual({
      page: 1,
      limit: 20,
      michelinOnly: false,
      hasInstagram: false,
    });

    expect(() => QueryRestaurantSchema.parse({ limit: 5000 })).toThrow();
    expect(() =>
      QueryRestaurantSchema.parse({ michelinOnly: 'yes' }),
    ).toThrow();
    expect(() =>
      QueryRestaurantSchema.parse({ hasInstagram: 'yes' }),
    ).toThrow();
    expect(() => QueryRestaurantSchema.parse({ q: 'a' })).toThrow();
    expect(() => RestaurantIdParamSchema.parse({ id: 'abc' })).toThrow();
    expect(RestaurantIdParamSchema.parse({ id: '42' })).toEqual({ id: 42 });
  });

  it('builds non-duplicating where clauses (some / startsWith / not null) in findAll', async () => {
    const tx = {
      restaurant: {
        count: vi.fn().mockResolvedValue(53),
        findMany: vi.fn().mockResolvedValue([
          {
            id: 1,
            nameTh: 'AIM Phuket',
            nameEn: 'AIM Phuket',
            district: { name: 'เมืองภูเก็ต', province: { name: 'ภูเก็ต' } },
            foodTypes: [{ foodType: { name: 'Seafood' } }],
            _count: { michelinAwards: 0 },
          },
        ]),
      },
    };
    const prismaMock = {
      $transaction: vi.fn(
        async (cb: (client: typeof tx) => Promise<unknown>) => cb(tx),
      ),
    };

    const service = new RestaurantsService(prismaMock as never);
    const result = await service.findAll({
      page: 1,
      limit: 20,
      province: 'ภูเก็ต',
      foodType: 'Seafood',
      q: 'ครัว',
      michelinOnly: true,
      hasInstagram: true,
    });

    expect(tx.restaurant.count).toHaveBeenCalledWith({
      where: {
        district: { province: { name: 'ภูเก็ต' } },
        foodTypes: { some: { foodType: { name: 'Seafood' } } },
        nameTh: { startsWith: 'ครัว' },
        michelinAwards: { some: {} },
        instagram: { not: null },
      },
    });
    expect(result.meta).toEqual({ page: 1, limit: 20, total: 53, totalPages: 3 });
    expect(result.data[0]).toEqual({
      id: 1,
      nameTh: 'AIM Phuket',
      nameEn: 'AIM Phuket',
      district: 'เมืองภูเก็ต',
      province: 'ภูเก็ต',
      foodTypes: ['Seafood'],
      michelinCount: 0,
    });
  });

  it('returns empty data when page exceeds totalPages without querying findMany', async () => {
    const tx = {
      restaurant: {
        count: vi.fn().mockResolvedValue(13032),
        findMany: vi.fn(),
      },
    };
    const prismaMock = {
      $transaction: vi.fn(
        async (cb: (client: typeof tx) => Promise<unknown>) => cb(tx),
      ),
    };

    const service = new RestaurantsService(prismaMock as never);
    const result = await service.findAll({
      page: 99999,
      limit: 20,
      michelinOnly: false,
      hasInstagram: false,
    });

    expect(tx.restaurant.findMany).not.toHaveBeenCalled();
    expect(result).toEqual({
      data: [],
      meta: { page: 99999, limit: 20, total: 13032, totalPages: 652 },
    });
  });

  it('flattens findOne response and throws 404 when not found', async () => {
    const prismaMock = {
      restaurant: {
        findUnique: vi
          .fn()
          .mockResolvedValueOnce({
            id: 1,
            nameTh: 'AIM Phuket',
            latitude: new Prisma.Decimal('7.947895'),
            longitude: new Prisma.Decimal('98.392169'),
            district: {
              name: 'เมืองภูเก็ต',
              province: {
                name: 'ภูเก็ต',
                region: { name: 'ภาคใต้' },
              },
            },
            foodTypes: [{ foodType: { name: 'Seafood' } }],
            michelinAwards: [],
          })
          .mockResolvedValueOnce(null),
      },
    };

    const service = new RestaurantsService(prismaMock as never);
    const found = await service.findOne(1);
    expect(found.district).toBe('เมืองภูเก็ต');
    expect(found.province).toBe('ภูเก็ต');
    expect(found.region).toBe('ภาคใต้');
    expect(found.latitude).toBe(7.947895);
    expect(found.foodTypes).toEqual(['Seafood']);

    await expect(service.findOne(999999)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('maps Prisma P2003 to 409 ConflictException in both service and shared helper', () => {
    const service = new RestaurantsService({} as never);
    const err = createKnownError('P2003');

    const mappedService = service.toHttpError(err);
    expect(mappedService).toBeInstanceOf(ConflictException);

    const mappedHelper = mapPrismaError(err, {
      uniqueField: 'id',
      uniqueMessage: 'duplicate',
    });
    expect(mappedHelper).toBeInstanceOf(ConflictException);
  });
});
