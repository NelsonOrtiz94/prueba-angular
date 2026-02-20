import { describe, it, expect, vi, beforeEach } from 'vitest';
import { UserManagement } from './../../src/userlogic/UserManagement';
import type { UserRepository } from './../../src/gateways/UserRepository';
import type { UserDto } from './../../src/dto/UserDto';
import type { User } from './../../src/user/User';

// ── Helpers ──────────────────────────────────────────────────────────────────

const makeUser = (overrides: Partial<User> = {}): User => ({
  id: 'u1',
  name: 'Test User',
  documentType: 'CC',
  documentNumber: '1234567890',
  accountData: { email: 'test@example.com', password: 'secret' },
  isActive: true,
  ...overrides,
});

const makeDto = (overrides: Partial<UserDto> = {}): UserDto => ({
  id: 'u1',
  name: 'Test User',
  documentType: 'CC',
  documentNumber: '1234567890',
  email: 'test@example.com',
  isActive: true,
  ...overrides,
});

const makeMockRepo = (existingUsers: UserDto[] = []): UserRepository => ({
  save: vi.fn().mockResolvedValue(makeDto()),
  update: vi.fn().mockResolvedValue(makeDto()),
  delete: vi.fn().mockResolvedValue(undefined),
  findAll: vi.fn().mockResolvedValue(existingUsers),
  findByQueryKey: vi.fn().mockResolvedValue(null),
});

// ── Tests ─────────────────────────────────────────────────────────────────────

describe('UserManagement', () => {
  let repo: UserRepository;
  let sut: UserManagement;

  beforeEach(() => {
    repo = makeMockRepo();
    sut = new UserManagement(repo);
  });

  // ── registerUser ────────────────────────────────────────────────────────────

  describe('registerUser', () => {
    it('should register a valid user and return a UserDto', async () => {
      const user = makeUser();
      const result = await sut.registerUser(user);

      expect(repo.save).toHaveBeenCalledWith(user);
      expect(result).toEqual(makeDto());
    });

    it('should throw when documentType is not CC or TI', async () => {
      const user = makeUser({ documentType: 'PP' as never });

      await expect(sut.registerUser(user)).rejects.toThrow(
        'Document type must be one of: CC, TI'
      );
      expect(repo.save).not.toHaveBeenCalled();
    });

    it('should accept documentType TI', async () => {
      const user = makeUser({ documentType: 'TI' });
      await expect(sut.registerUser(user)).resolves.toBeDefined();
    });

    it('should throw when documentNumber contains letters', async () => {
      const user = makeUser({ documentNumber: '12abc' });

      await expect(sut.registerUser(user)).rejects.toThrow(
        'Document number must contain only numeric digits'
      );
    });

    it('should throw when documentNumber contains special characters', async () => {
      const user = makeUser({ documentNumber: '123-456' });

      await expect(sut.registerUser(user)).rejects.toThrow(
        'Document number must contain only numeric digits'
      );
    });

    it('should throw when documentNumber exceeds 10 digits', async () => {
      const user = makeUser({ documentNumber: '12345678901' });

      await expect(sut.registerUser(user)).rejects.toThrow(
        'Document number cannot exceed 10 digits'
      );
    });

    it('should accept documentNumber with exactly 10 digits', async () => {
      const user = makeUser({ documentNumber: '1234567890' });
      await expect(sut.registerUser(user)).resolves.toBeDefined();
    });

    it('should throw when email is invalid — missing @', async () => {
      const user = makeUser({ accountData: { email: 'invalidemail', password: 'x' } });

      await expect(sut.registerUser(user)).rejects.toThrow(
        'Email address must be in a valid format'
      );
    });

    it('should throw when email is invalid — missing domain', async () => {
      const user = makeUser({ accountData: { email: 'user@', password: 'x' } });

      await expect(sut.registerUser(user)).rejects.toThrow(
        'Email address must be in a valid format'
      );
    });

    it('should throw when email already exists among active users', async () => {
      const existing = makeDto({ id: 'other', email: 'test@example.com', isActive: true });
      repo = makeMockRepo([existing]);
      sut = new UserManagement(repo);

      const user = makeUser({ id: 'new', accountData: { email: 'test@example.com', password: 'y' } });

      await expect(sut.registerUser(user)).rejects.toThrow(
        'An active user with this email address already exists'
      );
    });

    it('should not throw for duplicate email if existing user is inactive', async () => {
      const existing = makeDto({ id: 'other', email: 'test@example.com', isActive: false });
      repo = makeMockRepo([existing]);
      sut = new UserManagement(repo);

      const user = makeUser({ id: 'new', accountData: { email: 'test@example.com', password: 'y' } });

      await expect(sut.registerUser(user)).resolves.toBeDefined();
    });

    it('should throw when query key (documentType + documentNumber) is duplicated among active users', async () => {
      const existing = makeDto({ id: 'other', documentType: 'CC', documentNumber: '1234567890', isActive: true });
      repo = makeMockRepo([existing]);
      sut = new UserManagement(repo);

      const user = makeUser({ id: 'new', accountData: { email: 'new@example.com', password: 'y' } });

      await expect(sut.registerUser(user)).rejects.toThrow(
        'An active user with this document type and document number already exists'
      );
    });

    it('should not throw for duplicate query key if existing user is inactive', async () => {
      const existing = makeDto({ id: 'other', documentType: 'CC', documentNumber: '1234567890', isActive: false });
      repo = makeMockRepo([existing]);
      sut = new UserManagement(repo);

      const user = makeUser({ id: 'new', accountData: { email: 'new@example.com', password: 'y' } });

      await expect(sut.registerUser(user)).resolves.toBeDefined();
    });

    it('should be case-insensitive when checking email uniqueness', async () => {
      const existing = makeDto({ id: 'other', email: 'TEST@EXAMPLE.COM', isActive: true });
      repo = makeMockRepo([existing]);
      sut = new UserManagement(repo);

      const user = makeUser({ id: 'new', accountData: { email: 'test@example.com', password: 'y' } });

      await expect(sut.registerUser(user)).rejects.toThrow(
        'An active user with this email address already exists'
      );
    });
  });

  // ── updateUser ──────────────────────────────────────────────────────────────

  describe('updateUser', () => {
    it('should update a user with valid partial data', async () => {
      const result = await sut.updateUser('u1', { name: 'New Name' });
      expect(repo.update).toHaveBeenCalledWith('u1', { name: 'New Name' });
      expect(result).toBeDefined();
    });

    it('should validate documentType when provided in update', async () => {
      await expect(sut.updateUser('u1', { documentType: 'XX' as never })).rejects.toThrow(
        'Document type must be one of: CC, TI'
      );
    });

    it('should validate documentNumber when provided in update', async () => {
      await expect(sut.updateUser('u1', { documentNumber: 'abc' })).rejects.toThrow(
        'Document number must contain only numeric digits'
      );
    });

    it('should validate documentNumber length when provided in update', async () => {
      await expect(sut.updateUser('u1', { documentNumber: '12345678901' })).rejects.toThrow(
        'Document number cannot exceed 10 digits'
      );
    });

    it('should validate email when provided in update', async () => {
      await expect(
        sut.updateUser('u1', { accountData: { email: 'bad-email', password: 'x' } })
      ).rejects.toThrow('Email address must be in a valid format');
    });

    it('should check email uniqueness against other users when updating', async () => {
      const existing = [
        makeDto({ id: 'u1', email: 'original@example.com', isActive: true }),
        makeDto({ id: 'u2', email: 'taken@example.com', isActive: true }),
      ];
      repo = makeMockRepo(existing);
      sut = new UserManagement(repo);

      await expect(
        sut.updateUser('u1', { accountData: { email: 'taken@example.com', password: 'x' } })
      ).rejects.toThrow('An active user with this email address already exists');
    });

    it('should allow updating email to same value as current user', async () => {
      const existing = [makeDto({ id: 'u1', email: 'test@example.com', isActive: true })];
      repo = makeMockRepo(existing);
      sut = new UserManagement(repo);

      await expect(
        sut.updateUser('u1', { accountData: { email: 'test@example.com', password: 'x' } })
      ).resolves.toBeDefined();
    });

    it('should check query key uniqueness when both documentType and documentNumber are provided', async () => {
      const existing = [
        makeDto({ id: 'u1', documentType: 'CC', documentNumber: '0000000001', isActive: true }),
        makeDto({ id: 'u2', documentType: 'CC', documentNumber: '1234567890', isActive: true }),
      ];
      repo = makeMockRepo(existing);
      sut = new UserManagement(repo);

      await expect(
        sut.updateUser('u1', { documentType: 'CC', documentNumber: '1234567890' })
      ).rejects.toThrow('An active user with this document type and document number already exists');
    });

    it('should skip query key uniqueness check when only one of documentType/documentNumber is provided', async () => {
      const existing = [makeDto({ id: 'u1', isActive: true })];
      repo = makeMockRepo(existing);
      sut = new UserManagement(repo);

      await expect(sut.updateUser('u1', { documentType: 'TI' })).resolves.toBeDefined();
    });
  });

  // ── deleteUser ──────────────────────────────────────────────────────────────

  describe('deleteUser', () => {
    it('should call repository delete with the provided id', async () => {
      await sut.deleteUser('u1');
      expect(repo.delete).toHaveBeenCalledWith('u1');
    });
  });

  // ── getAllUsers ─────────────────────────────────────────────────────────────

  describe('getAllUsers', () => {
    it('should return all users from the repository', async () => {
      const users = [makeDto(), makeDto({ id: 'u2', email: 'b@b.com' })];
      repo = makeMockRepo(users);
      sut = new UserManagement(repo);

      const result = await sut.getAllUsers();
      expect(result).toEqual(users);
    });

    it('should return an empty array when no users exist', async () => {
      repo = makeMockRepo([]);
      sut = new UserManagement(repo);

      const result = await sut.getAllUsers();
      expect(result).toEqual([]);
    });
  });

  // ── getUserByQueryKey ───────────────────────────────────────────────────────

  describe('getUserByQueryKey', () => {
    it('should return a user matching the query key', async () => {
      const dto = makeDto();
      (repo.findByQueryKey as ReturnType<typeof vi.fn>).mockResolvedValue(dto);

      const result = await sut.getUserByQueryKey('CC', '1234567890');
      expect(repo.findByQueryKey).toHaveBeenCalledWith('CC', '1234567890');
      expect(result).toEqual(dto);
    });

    it('should return null when no user matches the query key', async () => {
      const result = await sut.getUserByQueryKey('TI', '9999999999');
      expect(result).toBeNull();
    });

    it('should validate documentType when searching by query key', async () => {
      await expect(sut.getUserByQueryKey('PE', '123')).rejects.toThrow(
        'Document type must be one of: CC, TI'
      );
    });

    it('should validate documentNumber when searching by query key', async () => {
      await expect(sut.getUserByQueryKey('CC', 'abc123')).rejects.toThrow(
        'Document number must contain only numeric digits'
      );
    });

    it('should validate documentNumber length when searching by query key', async () => {
      await expect(sut.getUserByQueryKey('CC', '99999999999')).rejects.toThrow(
        'Document number cannot exceed 10 digits'
      );
    });
  });
});
