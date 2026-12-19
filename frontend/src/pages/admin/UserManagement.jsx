import { useCallback, useState } from 'react';
import Button from '../../components/common/Button.jsx';
import ConfirmModal from '../../components/common/ConfirmModal.jsx';
import FilterBar from '../../components/common/FilterBar.jsx';
import PagedList from '../../components/common/PagedList.jsx';
import PageHeader from '../../components/common/PageHeader.jsx';
import { useAuth } from '../../hooks/useAuth.js';
import { useFetch } from '../../hooks/useFetch.js';
import { isOneOf, useListParams } from '../../hooks/useListParams.js';
import { listUsers, setUserStatus } from '../../services/userService.js';
import { ROLE_LABELS } from '../../utils/constants.js';

const ALLOWED = {
  search: Boolean,
  role: isOneOf(Object.keys(ROLE_LABELS)),
  isActive: isOneOf(['true', 'false']),
};

const FILTERS = [
  {
    name: 'role',
    label: 'Role',
    all: 'All roles',
    options: Object.entries(ROLE_LABELS).map(([value, label]) => ({ value, label })),
  },
  {
    name: 'isActive',
    label: 'Account',
    all: 'All accounts',
    options: [
      { value: 'true', label: 'Active' },
      { value: 'false', label: 'Inactive' },
    ],
  },
];

function UserTable({ users, currentUserId, onToggle }) {
  return (
    <div className="table-wrapper">
      <table className="table">
        <thead>
          <tr>
            <th>Name</th>
            <th>Role</th>
            <th>Account</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          {users.map((user) => (
            <tr key={user._id}>
              <td data-label="Name">
                {user.name}
                <span className="table__note">{user.email}</span>
              </td>
              <td data-label="Role">{ROLE_LABELS[user.role]}</td>
              <td data-label="Account">
                <span className={`badge badge--${user.isActive ? 'success' : 'neutral'}`}>
                  {user.isActive ? 'Active' : 'Inactive'}
                </span>
              </td>
              <td data-label="Action">
                {user._id === currentUserId ? (
                  <span className="muted">This is you</span>
                ) : (
                  <Button
                    variant="secondary"
                    aria-label={`${user.isActive ? 'Deactivate' : 'Activate'} ${user.name}`}
                    onClick={() => onToggle(user)}
                  >
                    {user.isActive ? 'Deactivate' : 'Activate'}
                  </Button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function UserManagement() {
  const { user: currentUser } = useAuth();
  const list = useListParams(ALLOWED);
  const [selected, setSelected] = useState(null);
  const request = useFetch(
    useCallback(() => listUsers(list.params), [list.params]),
    { keepPrevious: true },
  );

  async function toggleStatus() {
    const updated = await setUserStatus(selected._id, !selected.isActive);
    request.setData((current) => ({
      ...current,
      items: current.items.map((user) => (user._id === updated._id ? updated : user)),
    }));
  }

  return (
    <>
      <PageHeader title="User management" subtitle="Customers, agents and administrators" />
      <FilterBar list={list} searchLabel="Search name or email" filters={FILTERS} />
      <PagedList request={request} list={list} noun="users" emptyMessage="No users to show.">
        {(users) => (
          <UserTable users={users} currentUserId={currentUser._id} onToggle={setSelected} />
        )}
      </PagedList>
      {selected && (
        <ConfirmModal
          title={`${selected.isActive ? 'Deactivate' : 'Activate'} ${selected.name}?`}
          message={
            selected.isActive
              ? 'They will be logged out immediately and cannot log in again until reactivated.'
              : 'They will be able to log in again.'
          }
          confirmLabel={selected.isActive ? 'Deactivate' : 'Activate'}
          onConfirm={toggleStatus}
          onClose={() => setSelected(null)}
        />
      )}
    </>
  );
}
