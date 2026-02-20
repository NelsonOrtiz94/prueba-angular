import type { User } from './user/User';
import type { UserRepository } from './gateways/UserRepository';
import type { UserDto } from './dto/UserDto';

const generateId = (): string =>
  `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

const INITIAL_MOCK_DATA: UserDto[] = [
  {
    id: 'mock-001',
    name: 'Ana García',
    documentType: 'CC',
    documentNumber: '1020304050',
    email: 'ana.garcia@example.com',
    isActive: true,
  },
  {
    id: 'mock-002',
    name: 'Carlos López',
    documentType: 'TI',
    documentNumber: '987654321',
    email: 'carlos.lopez@example.com',
    isActive: true,
  },
];

let store: UserDto[] = structuredClone(INITIAL_MOCK_DATA);

const simulateLatency = <T>(value: T): Promise<T> =>
  new Promise((resolve) => setTimeout(() => resolve(value), 50));

export class UserImplementation implements UserRepository {
  async save(user: User): Promise<UserDto> {
    const dto: UserDto = {
      id: user.id || generateId(),
      name: user.name,
      documentType: user.documentType,
      documentNumber: user.documentNumber,
      email: user.accountData.email,
      isActive: user.isActive,
    };
    store.push(dto);
    return simulateLatency(structuredClone(dto));
  }

  async update(id: string, data: Partial<User>): Promise<UserDto> {
    const index = store.findIndex((u) => u.id === id);
    if (index === -1) {
      throw new Error(`User with id '${id}' not found`);
    }

    const current = store[index];
    const updated: UserDto = {
      ...current,
      name: data.name ?? current.name,
      documentType: data.documentType ?? current.documentType,
      documentNumber: data.documentNumber ?? current.documentNumber,
      email: data.accountData?.email ?? current.email,
      isActive: data.isActive ?? current.isActive,
    };

    store[index] = updated;
    return simulateLatency(structuredClone(updated));
  }

  async delete(id: string): Promise<void> {
    const index = store.findIndex((u) => u.id === id);
    if (index === -1) {
      throw new Error(`User with id '${id}' not found`);
    }
    store[index] = { ...store[index], isActive: false };
    return simulateLatency(undefined);
  }

  async findAll(): Promise<UserDto[]> {
    return simulateLatency(structuredClone(store));
  }

  async findByQueryKey(
    documentType: string,
    documentNumber: string
  ): Promise<UserDto | null> {
    const found = store.find(
      (u) =>
        u.documentType === documentType &&
        u.documentNumber === documentNumber &&
        u.isActive
    );
    return simulateLatency(found ? structuredClone(found) : null);
  }

  resetStore(): void {
    store = structuredClone(INITIAL_MOCK_DATA);
  }
}

export const userRepository = new UserImplementation();
