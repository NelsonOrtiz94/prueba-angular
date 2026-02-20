import React, { useEffect, useState } from 'react';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import { useUserStore } from '../store/userStore';
import type { UserDto } from '../dto/UserDto';
import type { User, DocumentType } from '../user/User';
import './UserComponent.css';

// ── Validation schema ─────────────────────────────────────────────────────

const userValidationSchema = Yup.object({
  name: Yup.string().required('Name is required'),
  documentType: Yup.string()
    .oneOf(['CC', 'TI'], 'Document type must be CC or TI')
    .required('Document type is required'),
  documentNumber: Yup.string()
    .matches(/^\d+$/, 'Document number must contain only digits')
    .max(10, 'Document number cannot exceed 10 digits')
    .required('Document number is required'),
  email: Yup.string()
    .email('Email must be a valid email address')
    .required('Email is required'),
  password: Yup.string().required('Password is required'),
});

const searchValidationSchema = Yup.object({
  documentType: Yup.string()
    .oneOf(['CC', 'TI'], 'Document type must be CC or TI')
    .required('Document type is required'),
  documentNumber: Yup.string()
    .matches(/^\d+$/, 'Document number must contain only digits')
    .max(10, 'Document number cannot exceed 10 digits')
    .required('Document number is required'),
});

// ── Modal ─────────────────────────────────────────────────────────────────

interface ModalProps {
  isOpen: boolean;
  title: string;
  message: string;
  isSuccess: boolean;
  onClose: () => void;
}

const ResultModal: React.FC<ModalProps> = ({ isOpen, title, message, isSuccess, onClose }) => {
  if (!isOpen) return null;
  return (
    <div className="modal-overlay" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <div className="modal-content">
        <h3
          id="modal-title"
          className={isSuccess ? 'modal-title-success' : 'modal-title-error'}
        >
          {title}
        </h3>
        <p className="modal-message">{message}</p>
        <button className="modal-close-btn" onClick={onClose}>
          Close
        </button>
      </div>
    </div>
  );
};

// ── User Form ─────────────────────────────────────────────────────────────

interface UserFormValues {
  name: string;
  documentType: string;
  documentNumber: string;
  email: string;
  password: string;
}

interface UserFormProps {
  editingUser: UserDto | null;
  onCancel: () => void;
}

const UserForm: React.FC<UserFormProps> = ({ editingUser, onCancel }) => {
  const { registerUser, updateUser, dispatch } = useUserStore();
  const [modal, setModal] = useState<{ open: boolean; title: string; message: string; success: boolean }>({
    open: false,
    title: '',
    message: '',
    success: false,
  });

  const initialValues: UserFormValues = {
    name: editingUser?.name ?? '',
    documentType: editingUser?.documentType ?? '',
    documentNumber: editingUser?.documentNumber ?? '',
    email: editingUser?.email ?? '',
    password: '',
  };

  const formik = useFormik<UserFormValues>({
    initialValues,
    enableReinitialize: true,
    validationSchema: userValidationSchema,
    onSubmit: async (values, helpers) => {
      const user: User = {
        id: editingUser?.id ?? '',
        name: values.name,
        documentType: values.documentType as DocumentType,
        documentNumber: values.documentNumber,
        accountData: { email: values.email, password: values.password },
        isActive: true,
      };
      try {
        if (editingUser) {
          await updateUser(editingUser.id, user);
          setModal({ open: true, title: 'User Updated', message: `User "${values.name}" was updated successfully.`, success: true });
        } else {
          await registerUser(user);
          setModal({ open: true, title: 'User Registered', message: `User "${values.name}" was registered successfully.`, success: true });
          helpers.resetForm();
        }
      } catch (err) {
        setModal({ open: true, title: 'Operation Failed', message: (err as Error).message, success: false });
      }
    },
  });

  const closeModal = () => {
    setModal((prev) => ({ ...prev, open: false }));
    dispatch({ type: 'CLEAR_ERROR' });
  };

  return (
    <>
      <div className="form-card">
        <h2 className="form-title">{editingUser ? 'Update User' : 'Register User'}</h2>
        <form onSubmit={formik.handleSubmit} noValidate>
          <div className="form-group">
            <label htmlFor="name">Full Name</label>
            <input
              id="name"
              name="name"
              type="text"
              value={formik.values.name}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              className={formik.touched.name && formik.errors.name ? 'input-error' : ''}
            />
            {formik.touched.name && formik.errors.name && (
              <span className="error-message">{formik.errors.name}</span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="documentType">Document Type</label>
            <select
              id="documentType"
              name="documentType"
              value={formik.values.documentType}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              className={formik.touched.documentType && formik.errors.documentType ? 'input-error' : ''}
            >
              <option value="">-- Select --</option>
              <option value="CC">CC</option>
              <option value="TI">TI</option>
            </select>
            {formik.touched.documentType && formik.errors.documentType && (
              <span className="error-message">{formik.errors.documentType}</span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="documentNumber">Document Number</label>
            <input
              id="documentNumber"
              name="documentNumber"
              type="text"
              maxLength={10}
              value={formik.values.documentNumber}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              className={formik.touched.documentNumber && formik.errors.documentNumber ? 'input-error' : ''}
            />
            {formik.touched.documentNumber && formik.errors.documentNumber && (
              <span className="error-message">{formik.errors.documentNumber}</span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="email">Email Address</label>
            <input
              id="email"
              name="email"
              type="email"
              value={formik.values.email}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              className={formik.touched.email && formik.errors.email ? 'input-error' : ''}
            />
            {formik.touched.email && formik.errors.email && (
              <span className="error-message">{formik.errors.email}</span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              name="password"
              type="password"
              value={formik.values.password}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              className={formik.touched.password && formik.errors.password ? 'input-error' : ''}
            />
            {formik.touched.password && formik.errors.password && (
              <span className="error-message">{formik.errors.password}</span>
            )}
          </div>

          <div className="form-actions">
            <button
              type="submit"
              disabled={!formik.isValid || !formik.dirty || formik.isSubmitting}
              className="btn-primary"
            >
              {formik.isSubmitting ? 'Saving...' : editingUser ? 'Update' : 'Register'}
            </button>
            {editingUser && (
              <button type="button" onClick={onCancel} className="btn-secondary">
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>

      <ResultModal
        isOpen={modal.open}
        title={modal.title}
        message={modal.message}
        isSuccess={modal.success}
        onClose={closeModal}
      />
    </>
  );
};

// ── Search Form ───────────────────────────────────────────────────────────

const SearchForm: React.FC = () => {
  const { searchByQueryKey, fetchAllUsers, state } = useUserStore();
  const [modal, setModal] = useState<{ open: boolean; title: string; message: string; success: boolean }>({
    open: false, title: '', message: '', success: false,
  });

  const formik = useFormik({
    initialValues: { documentType: '', documentNumber: '' },
    validationSchema: searchValidationSchema,
    onSubmit: async (values) => {
      try {
        await searchByQueryKey(values.documentType, values.documentNumber);
        if (state.users.length === 0) {
          setModal({ open: true, title: 'Not Found', message: 'No active user found for the given query key.', success: false });
        }
      } catch (err) {
        setModal({ open: true, title: 'Search Error', message: (err as Error).message, success: false });
      }
    },
  });

  const handleReset = async () => {
    formik.resetForm();
    await fetchAllUsers();
  };

  return (
    <>
      <div className="form-card">
        <h2 className="form-title">Search by Query Key</h2>
        <form onSubmit={formik.handleSubmit} noValidate className="search-form">
          <div className="form-group">
            <label htmlFor="search-documentType">Document Type</label>
            <select
              id="search-documentType"
              name="documentType"
              value={formik.values.documentType}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              className={formik.touched.documentType && formik.errors.documentType ? 'input-error' : ''}
            >
              <option value="">-- Select --</option>
              <option value="CC">CC</option>
              <option value="TI">TI</option>
            </select>
            {formik.touched.documentType && formik.errors.documentType && (
              <span className="error-message">{formik.errors.documentType}</span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="search-documentNumber">Document Number</label>
            <input
              id="search-documentNumber"
              name="documentNumber"
              type="text"
              maxLength={10}
              value={formik.values.documentNumber}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              className={formik.touched.documentNumber && formik.errors.documentNumber ? 'input-error' : ''}
            />
            {formik.touched.documentNumber && formik.errors.documentNumber && (
              <span className="error-message">{formik.errors.documentNumber}</span>
            )}
          </div>

          <div className="form-actions">
            <button
              type="submit"
              disabled={!formik.isValid || !formik.dirty || formik.isSubmitting}
              className="btn-primary"
            >
              Search
            </button>
            <button type="button" onClick={handleReset} className="btn-secondary">
              Show All
            </button>
          </div>
        </form>
      </div>

      <ResultModal
        isOpen={modal.open}
        title={modal.title}
        message={modal.message}
        isSuccess={modal.success}
        onClose={() => setModal((prev) => ({ ...prev, open: false }))}
      />
    </>
  );
};

// ── User List ─────────────────────────────────────────────────────────────

interface UserListProps {
  onEdit: (user: UserDto) => void;
}

const UserList: React.FC<UserListProps> = ({ onEdit }) => {
  const { state, deleteUser, dispatch } = useUserStore();
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [modal, setModal] = useState<{ open: boolean; title: string; message: string; success: boolean }>({
    open: false, title: '', message: '', success: false,
  });

  const handleDelete = async (id: string, name: string) => {
    try {
      await deleteUser(id);
      setModal({ open: true, title: 'User Deactivated', message: `"${name}" has been set to inactive.`, success: true });
    } catch (err) {
      setModal({ open: true, title: 'Delete Failed', message: (err as Error).message, success: false });
    }
    setConfirmDelete(null);
  };

  if (state.loading) {
    return <div className="loading-indicator">Loading users...</div>;
  }

  if (state.error) {
    return (
      <div className="error-banner">
        <strong>Error:</strong> {state.error}
        <button onClick={() => dispatch({ type: 'CLEAR_ERROR' })} className="btn-link">
          Dismiss
        </button>
      </div>
    );
  }

  const displayUsers = state.users;

  if (displayUsers.length === 0) {
    return <p className="empty-state">No users found.</p>;
  }

  return (
    <>
      <div className="table-wrapper">
        <table className="user-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Document Type</th>
              <th>Document Number</th>
              <th>Email</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {displayUsers.map((user) => (
              <tr key={user.id} className={user.isActive ? '' : 'row-inactive'}>
                <td>{user.name}</td>
                <td>{user.documentType}</td>
                <td>{user.documentNumber}</td>
                <td>{user.email}</td>
                <td>
                  <span className={`badge ${user.isActive ? 'badge-active' : 'badge-inactive'}`}>
                    {user.isActive ? 'Active' : 'Inactive'}
                  </span>
                </td>
                <td className="action-cell">
                  {user.isActive && (
                    <>
                      <button onClick={() => onEdit(user)} className="btn-edit">
                        Edit
                      </button>
                      {confirmDelete === user.id ? (
                        <>
                          <button onClick={() => handleDelete(user.id, user.name)} className="btn-confirm-delete">
                            Confirm
                          </button>
                          <button onClick={() => setConfirmDelete(null)} className="btn-secondary">
                            Cancel
                          </button>
                        </>
                      ) : (
                        <button onClick={() => setConfirmDelete(user.id)} className="btn-delete">
                          Delete
                        </button>
                      )}
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ResultModal
        isOpen={modal.open}
        title={modal.title}
        message={modal.message}
        isSuccess={modal.success}
        onClose={() => setModal((prev) => ({ ...prev, open: false }))}
      />
    </>
  );
};

// ── Main User Page ─────────────────────────────────────────────────────────

const UserComponent: React.FC = () => {
  const { fetchAllUsers } = useUserStore();
  const [editingUser, setEditingUser] = useState<UserDto | null>(null);

  useEffect(() => {
    fetchAllUsers();
  }, [fetchAllUsers]);

  const handleEdit = (user: UserDto) => {
    setEditingUser(user);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCancelEdit = () => setEditingUser(null);

  return (
    <div className="user-page">
      <header className="page-header">
        <h1>User Management</h1>
        <p className="page-subtitle">IAS Software — People Registry</p>
      </header>

      <section className="section-grid">
        <div>
          <UserForm editingUser={editingUser} onCancel={handleCancelEdit} />
        </div>
        <div>
          <SearchForm />
        </div>
      </section>

      <section className="section-list">
        <h2 className="section-title">Registered Users</h2>
        <UserList onEdit={handleEdit} />
      </section>
    </div>
  );
};

export default UserComponent;
