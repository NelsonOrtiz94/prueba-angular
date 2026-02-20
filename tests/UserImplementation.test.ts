import { describe, it, expect, beforeEach } from 'vitest';
import { UserImplementation } from '../src/UserImplementation';
import type { User } from '../src/user/User';

// ── Helpers ──────────────────────────────────────────────────────────────────

const makeUser = (overrides: Partial<User> = {}): User => ({
  id: '',
  name: 'Jane Doe',
  documentType: 'CC',
  documentNumber: '5555555555',
  accountData: { email: 'jane@example.com', password: 'pw123' },
  isActive: true,
  ...overrides,
});

// ── Tests ─────────────────────────────────────────────────────────────────────

describe('UserImplementation', () => {
  let impl: UserImplementation;

  beforeEach(() => {
    impl = new UserImplementation();
    impl.resetStore();
  });

  // ── findAll ─────────────────────────────────────────────────────────────────

  describe('findAll', () => {
    it('should return the initial mock users', async () => {
      const users = await impl.findAll();
      expect(users.length).toBeGreaterThanOrEqual(2);
    });

    it('should return a deep clone (mutations do not affect store)', async () => {
      const users = await impl.findAll();
      users[0].name = 'MUTATED';
      const usersAgain = await impl.findAll();
      expect(usersAgain[0].name).not.toBe('MUTATED');
    });
  });

  // ── save ────────────────────────────────────────────────────────────────────

  describe('save', () => {
    it('should persist a new user and return its dto', async () => {
      const user = makeUser({ id: 'new-001' });
      const dto = await impl.save(user);

      expect(dto.id).toBe('new-001');
      expect(dto.name).toBe('Jane Doe');
      expect(dto.documentType).toBe('CC');
      expect(dto.documentNumber).toBe('5555555555');
      expect(dto.email).toBe('jane@example.com');
      expect(dto.isActive).toBe(true);
    });

    it('should generate an id when user.id is empty', async () => {
      const user = makeUser({ id: '' });
      const dto = await impl.save(user);
      expect(dto.id).toBeTruthy();
      expect(dto.id.length).toBeGreaterThan(0);
    });

    it('should add the user to the store so findAll returns it', async () => {
      const before = await impl.findAll();
      await impl.save(makeUser({ id: 'x1', accountData: { email: 'x1@e.com', password: 'p' } }));
      const after = await impl.findAll();

      expect(after.length).toBe(before.length + 1);
      expect(after.find((u) => u.id === 'x1')).toBeDefined();
    });

    it('should return a deep clone so mutations do not affect the store', async () => {
      const dto = await impl.save(makeUser({ id: 'clone-test' }));
      dto.name = 'MUTATED';
      const all = await impl.findAll();
      const stored = all.find((u) => u.id === 'clone-test');
      expect(stored?.name).toBe('Jane Doe');
    });
  });

  // ── update ──────────────────────────────────────────────────────────────────

  describe('update', () => {
    it('should update an existing user\'s fields', async () => {
      const saved = await impl.save(makeUser({ id: 'upd-1' }));
      const updated = await impl.update(saved.id, { name: 'Updated Name' });

      expect(updated.name).toBe('Updated Name');
      expect(updated.id).toBe('upd-1');
    });

    it('should update email via accountData', async () => {
      const saved = await impl.save(makeUser({ id: 'upd-2' }));
      const updated = await impl.update(saved.id, {
        accountData: { email: 'updated@email.com', password: 'pw' },
      });
      expect(updated.email).toBe('updated@email.com');
    });

    it('should update documentType and documentNumber', async () => {
      const saved = await impl.save(makeUser({ id: 'upd-3' }));
      const updated = await impl.update(saved.id, { documentType: 'TI', documentNumber: '9876543210' });
      expect(updated.documentType).toBe('TI');
      expect(updated.documentNumber).toBe('9876543210');
    });

    it('should update isActive field', async () => {
      const saved = await impl.save(makeUser({ id: 'upd-4' }));
      const updated = await impl.update(saved.id, { isActive: false });
      expect(updated.isActive).toBe(false);
    });

    it('should persist the update so findAll reflects it', async () => {
      const saved = await impl.save(makeUser({ id: 'upd-5' }));
      await impl.update(saved.id, { name: 'Persisted Name' });
      const all = await impl.findAll();
      const found = all.find((u) => u.id === 'upd-5');
      expect(found?.name).toBe('Persisted Name');
    });

    it('should throw when user id is not found', async () => {
      await expect(impl.update('nonexistent-id', { name: 'X' })).rejects.toThrow(
        "User with id 'nonexistent-id' not found"
      );
    });

    it('should return a deep clone', async () => {
      const saved = await impl.save(makeUser({ id: 'clone-upd' }));
      const dto = await impl.update(saved.id, { name: 'Clone Update' });
      dto.name = 'MUTATED';
      const all = await impl.findAll();
      const stored = all.find((u) => u.id === 'clone-upd');
      expect(stored?.name).toBe('Clone Update');
    });
  });

  // ── delete (logical) ────────────────────────────────────────────────────────

  describe('delete', () => {
    it('should set the user isActive to false (logical deletion)', async () => {
      const saved = await impl.save(makeUser({ id: 'del-1' }));
      expect(saved.isActive).toBe(true);

      await impl.delete(saved.id);

      const all = await impl.findAll();
      const found = all.find((u) => u.id === 'del-1');
      expect(found?.isActive).toBe(false);
    });

    it('should not physically remove the user from the store', async () => {
      const before = await impl.findAll();
      const saved = await impl.save(makeUser({ id: 'del-2' }));
      await impl.delete(saved.id);
      const after = await impl.findAll();

      expect(after.length).toBe(before.length + 1);
    });

    it('should throw when user id is not found', async () => {
      await expect(impl.delete('no-such-user')).rejects.toThrow(
        "User with id 'no-such-user' not found"
      );
    });

    it('should work on initial mock users', async () => {
      const all = await impl.findAll();
      const firstId = all[0].id;
      await impl.delete(firstId);
      const updated = await impl.findAll();
      expect(updated.find((u) => u.id === firstId)?.isActive).toBe(false);
    });
  });

  // ── findByQueryKey ──────────────────────────────────────────────────────────

  describe('findByQueryKey', () => {
    it('should return the matching active user', async () => {
      await impl.save(makeUser({ id: 'fq-1', documentType: 'TI', documentNumber: '7777777777', isActive: true }));
      const found = await impl.findByQueryKey('TI', '7777777777');

      expect(found).not.toBeNull();
      expect(found?.id).toBe('fq-1');
    });

    it('should return null when no user matches', async () => {
      const found = await impl.findByQueryKey('CC', '0000000000');
      expect(found).toBeNull();
    });

    it('should return null when user is inactive', async () => {
      await impl.save(makeUser({ id: 'fq-2', documentType: 'CC', documentNumber: '8888888888', isActive: false }));
      const found = await impl.findByQueryKey('CC', '8888888888');
      expect(found).toBeNull();
    });

    it('should return null after a user is logically deleted', async () => {
      await impl.save(makeUser({ id: 'fq-3', documentType: 'TI', documentNumber: '6666666666', isActive: true }));
      await impl.delete('fq-3');
      const found = await impl.findByQueryKey('TI', '6666666666');
      expect(found).toBeNull();
    });

    it('should return a deep clone', async () => {
      await impl.save(makeUser({ id: 'fq-clone', documentType: 'CC', documentNumber: '1111111111', isActive: true }));
      const found = await impl.findByQueryKey('CC', '1111111111');
      found!.name = 'MUTATED';
      const again = await impl.findByQueryKey('CC', '1111111111');
      expect(again?.name).toBe('Jane Doe');
    });

    it('should find users from initial mock data', async () => {
      const all = await impl.findAll();
      const activeUser = all.find((u) => u.isActive);
      if (activeUser) {
        const found = await impl.findByQueryKey(activeUser.documentType, activeUser.documentNumber);
        expect(found).not.toBeNull();
        expect(found?.id).toBe(activeUser.id);
      }
    });
  });

  // ── resetStore ──────────────────────────────────────────────────────────────

  describe('resetStore', () => {
    it('should restore the store to the initial mock data', async () => {
      await impl.save(makeUser({ id: 'extra-user' }));
      const afterAdd = await impl.findAll();

      impl.resetStore();
      const afterReset = await impl.findAll();

      expect(afterReset.length).toBeLessThan(afterAdd.length);
      expect(afterReset.find((u) => u.id === 'extra-user')).toBeUndefined();
    });
  });
});
