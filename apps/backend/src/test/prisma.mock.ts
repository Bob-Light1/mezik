import { DeepMockProxy, mockDeep } from 'jest-mock-extended';
import { PrismaService } from '../prisma/prisma.service';

/**
 * Fully-typed deep mock of PrismaService for unit tests.
 *
 * Every model delegate (`prisma.user.findUnique`, `prisma.$transaction`, …) is an
 * auto-stubbed jest mock, so services can be tested in isolation without a database.
 * Create a fresh instance in each `beforeEach` to avoid cross-test state leakage.
 */
export type MockPrisma = DeepMockProxy<PrismaService>;

export const createPrismaMock = (): MockPrisma => mockDeep<PrismaService>();
