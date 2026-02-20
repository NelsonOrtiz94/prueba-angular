import type { User } from '../user/User';
import type { UserRepository } from '../gateways/UserRepository';
import type { UserDto } from '../dto/UserDto';

const VALID_DOCUMENT_TYPES = ['CC', 'TI'] as const;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const NUMERIC_REGEX = /^\d+$/;
const MAX_DOCUMENT_NUMBER_LENGTH = 10;

export class UserManagement {
  constructor(private readonly userRepository: UserRepository) {}

  async registerUser(user: User): Promise<UserDto> {
    this.validateDocumentType(user.documentType);
    this.validateDocumentNumber(user.documentNumber);
    this.validateEmail(user.accountData.email);

    const existingUsers = await this.userRepository.findAll();
    this.assertEmailIsUnique(user.accountData.email, existingUsers);
    this.assertQueryKeyIsUnique(user.documentType, user.documentNumber, existingUsers);

    return this.userRepository.save(user);
  }

  async updateUser(id: string, data: Partial<User>): Promise<UserDto> {
    if (data.documentType !== undefined) {
      this.validateDocumentType(data.documentType);
    }
    if (data.documentNumber !== undefined) {
      this.validateDocumentNumber(data.documentNumber);
    }
    if (data.accountData?.email !== undefined) {
      this.validateEmail(data.accountData.email);
    }

    const existingUsers = await this.userRepository.findAll();
    const otherUsers = existingUsers.filter((u) => u.id !== id);

    if (data.accountData?.email !== undefined) {
      this.assertEmailIsUnique(data.accountData.email, otherUsers);
    }
    if (data.documentType !== undefined && data.documentNumber !== undefined) {
      this.assertQueryKeyIsUnique(data.documentType, data.documentNumber, otherUsers);
    }

    return this.userRepository.update(id, data);
  }

  async deleteUser(id: string): Promise<void> {
    return this.userRepository.delete(id);
  }

  async getAllUsers(): Promise<UserDto[]> {
    return this.userRepository.findAll();
  }

  async getUserByQueryKey(
    documentType: string,
    documentNumber: string
  ): Promise<UserDto | null> {
    this.validateDocumentType(documentType);
    this.validateDocumentNumber(documentNumber);
    return this.userRepository.findByQueryKey(documentType, documentNumber);
  }

  private validateDocumentType(documentType: string): void {
    if (!(VALID_DOCUMENT_TYPES as readonly string[]).includes(documentType)) {
      throw new Error(
        `Document type must be one of: ${VALID_DOCUMENT_TYPES.join(', ')}`
      );
    }
  }

  private validateDocumentNumber(documentNumber: string): void {
    if (!NUMERIC_REGEX.test(documentNumber)) {
      throw new Error('Document number must contain only numeric digits');
    }
    if (documentNumber.length > MAX_DOCUMENT_NUMBER_LENGTH) {
      throw new Error(
        `Document number cannot exceed ${MAX_DOCUMENT_NUMBER_LENGTH} digits`
      );
    }
  }

  private validateEmail(email: string): void {
    if (!EMAIL_REGEX.test(email)) {
      throw new Error('Email address must be in a valid format');
    }
  }

  private assertEmailIsUnique(email: string, users: UserDto[]): void {
    const activeUsers = users.filter((u) => u.isActive);
    const isDuplicate = activeUsers.some(
      (u) => u.email.toLowerCase() === email.toLowerCase()
    );
    if (isDuplicate) {
      throw new Error('An active user with this email address already exists');
    }
  }

  private assertQueryKeyIsUnique(
    documentType: string,
    documentNumber: string,
    users: UserDto[]
  ): void {
    const activeUsers = users.filter((u) => u.isActive);
    const isDuplicate = activeUsers.some(
      (u) => u.documentType === documentType && u.documentNumber === documentNumber
    );
    if (isDuplicate) {
      throw new Error(
        'An active user with this document type and document number already exists'
      );
    }
  }
}
