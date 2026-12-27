import { faker } from '@faker-js/faker';
import { DateTime } from 'luxon';
import fs from 'fs';
import { parse } from 'csv-parse/sync';

export type MockUser = {
  fullName: string;
  email: string;
  password: string;
  deliveryDate: string;
};

export type InventoryCsvRow = {
  productId: string;
  stock: number;
};

export function createMockUser(): MockUser {
  const uniqueSuffix = DateTime.utc().toFormat('yyyyLLddHHmmss');
  return {
    fullName: faker.person.fullName(),
    email: `e2e.${uniqueSuffix}.${faker.string.alphanumeric(5).toLowerCase()}@example.com`,
    password: `Test!${faker.string.alphanumeric(10)}`,
    deliveryDate: DateTime.now()
      .setZone('Asia/Kolkata')
      .plus({ days: 3 })
      .toFormat('yyyy-LL-dd'),
  };
}

export function loadInventoryCsv(csvFilePath: string): InventoryCsvRow[] {
  const raw = fs.readFileSync(csvFilePath, 'utf-8');
  return parse(raw, {
    columns: true,
    skip_empty_lines: true,
    trim: true,
    cast: (value, context) =>
      context.column === 'stock' ? Number(value) : value,
  }) as InventoryCsvRow[];
}
