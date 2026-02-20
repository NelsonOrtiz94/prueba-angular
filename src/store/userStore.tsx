import { createContext, useContext, useReducer, useCallback } from 'react';
import type { ReactNode, Dispatch } from 'react';
import type { UserDto } from '../dto/UserDto';
import type { User } from '../user/User';
import { UserManagement } from '../userlogic/UserManagement';
import { userRepository } from '../UserImplementation';

// ── State shape ────────────────────────────────────────────────────────────

export interface UserState {
  users: UserDto[];
  selectedUser: UserDto | null;
  loading: boolean;
  error: string | null;
}

const initialState: UserState = {
  users: [],
  selectedUser: null,
  loading: false,
  error: null,
};

// ── Action types ────────────────────────────────────────────────────────────

type UserAction =
  | { type: 'LOADING' }
  | { type: 'SET_USERS'; payload: UserDto[] }
  | { type: 'ADD_USER'; payload: UserDto }
  | { type: 'UPDATE_USER'; payload: UserDto }
  | { type: 'DELETE_USER'; payload: string }
  | { type: 'SELECT_USER'; payload: UserDto | null }
  | { type: 'SET_ERROR'; payload: string }
  | { type: 'CLEAR_ERROR' };

// ── Reducer ─────────────────────────────────────────────────────────────────

function userReducer(state: UserState, action: UserAction): UserState {
  switch (action.type) {
    case 'LOADING':
      return { ...state, loading: true, error: null };
    case 'SET_USERS':
      return { ...state, loading: false, users: action.payload };
    case 'ADD_USER':
      return { ...state, loading: false, users: [...state.users, action.payload] };
    case 'UPDATE_USER':
      return {
        ...state,
        loading: false,
        users: state.users.map((u) =>
          u.id === action.payload.id ? action.payload : u
        ),
      };
    case 'DELETE_USER':
      return {
        ...state,
        loading: false,
        users: state.users.map((u) =>
          u.id === action.payload ? { ...u, isActive: false } : u
        ),
      };
    case 'SELECT_USER':
      return { ...state, selectedUser: action.payload };
    case 'SET_ERROR':
      return { ...state, loading: false, error: action.payload };
    case 'CLEAR_ERROR':
      return { ...state, error: null };
    default:
      return state;
  }
}

// ── Context ─────────────────────────────────────────────────────────────────

interface UserContextValue {
  state: UserState;
  dispatch: Dispatch<UserAction>;
  fetchAllUsers: () => Promise<void>;
  registerUser: (user: User) => Promise<void>;
  updateUser: (id: string, data: Partial<User>) => Promise<void>;
  deleteUser: (id: string) => Promise<void>;
  searchByQueryKey: (documentType: string, documentNumber: string) => Promise<void>;
}

const UserContext = createContext<UserContextValue | undefined>(undefined);

const userManagement = new UserManagement(userRepository);

// ── Provider ─────────────────────────────────────────────────────────────────

export function UserProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(userReducer, initialState);

  const fetchAllUsers = useCallback(async () => {
    dispatch({ type: 'LOADING' });
    try {
      const users = await userManagement.getAllUsers();
      dispatch({ type: 'SET_USERS', payload: users });
    } catch (err) {
      dispatch({ type: 'SET_ERROR', payload: (err as Error).message });
    }
  }, []);

  const registerUser = useCallback(async (user: User) => {
    dispatch({ type: 'LOADING' });
    try {
      const dto = await userManagement.registerUser(user);
      dispatch({ type: 'ADD_USER', payload: dto });
    } catch (err) {
      dispatch({ type: 'SET_ERROR', payload: (err as Error).message });
      throw err;
    }
  }, []);

  const updateUser = useCallback(async (id: string, data: Partial<User>) => {
    dispatch({ type: 'LOADING' });
    try {
      const dto = await userManagement.updateUser(id, data);
      dispatch({ type: 'UPDATE_USER', payload: dto });
    } catch (err) {
      dispatch({ type: 'SET_ERROR', payload: (err as Error).message });
      throw err;
    }
  }, []);

  const deleteUser = useCallback(async (id: string) => {
    dispatch({ type: 'LOADING' });
    try {
      await userManagement.deleteUser(id);
      dispatch({ type: 'DELETE_USER', payload: id });
    } catch (err) {
      dispatch({ type: 'SET_ERROR', payload: (err as Error).message });
      throw err;
    }
  }, []);

  const searchByQueryKey = useCallback(
    async (documentType: string, documentNumber: string) => {
      dispatch({ type: 'LOADING' });
      try {
        const found = await userManagement.getUserByQueryKey(documentType, documentNumber);
        dispatch({ type: 'SELECT_USER', payload: found });
        dispatch({ type: 'LOADING' });
        dispatch({ type: 'SET_USERS', payload: found ? [found] : [] });
      } catch (err) {
        dispatch({ type: 'SET_ERROR', payload: (err as Error).message });
        throw err;
      }
    },
    []
  );

  const value: UserContextValue = {
    state,
    dispatch,
    fetchAllUsers,
    registerUser,
    updateUser,
    deleteUser,
    searchByQueryKey,
  };

  return <UserContext.Provider value={value}>{children}</UserContext.Provider>;
}

export function useUserStore(): UserContextValue {
  const ctx = useContext(UserContext);
  if (!ctx) {
    throw new Error('useUserStore must be used within a UserProvider');
  }
  return ctx;
}
