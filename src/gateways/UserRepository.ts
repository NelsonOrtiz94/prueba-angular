import type { User } from '../user/User';
import type { UserDto } from '../dto/UserDto';

export interface UserRepository {
  save(user: User): Promise<UserDto>;
  update(id: string, data: Partial<User>): Promise<UserDto>;
  delete(id: string): Promise<void>;
  findAll(): Promise<UserDto[]>;
  findByQueryKey(documentType: string, documentNumber: string): Promise<UserDto | null>;
}
