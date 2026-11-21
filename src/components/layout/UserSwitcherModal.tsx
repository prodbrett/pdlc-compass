import React, { useMemo, useState } from 'react';
import type { OrgLevel } from '@/types/pdlc';
import { LEVEL_INFO } from '@/data/framework';
import { useApp } from '@/state/AppContext';
import { getRosterUsers, getUserInitials } from '@/domain/userSession';
import { LevelTag } from '@/components/common/Badges';

const ORG_LEVELS: OrgLevel[] = ['portfolio', 'lab', 'domain', 'squad'];

export const UserSwitcherModal: React.FC = () => {
  const { state, activeUser, selectActiveUser, userSwitcherOpen, setUserSwitcherOpen } = useApp();
  const [query, setQuery] = useState('');

  const allRoster = useMemo(() => getRosterUsers(state), [state]);
  const q = query.trim().toLowerCase();

  const filteredRoster = useMemo(() => {
    if (!q) return allRoster;
    return allRoster.filter((u) =>
      `${u.name} ${u.roleName} ${u.unitName} ${LEVEL_INFO[u.level].label}`.toLowerCase().includes(q)
    );
  }, [allRoster, q]);

  const showAdmin = !q || 'administrator admin system unrestricted all teams'.includes(q);

  const handleClose = () => {
    setUserSwitcherOpen(false);
    setQuery('');
  };

  const handleSelect = (userId: string) => {
    setQuery('');
    selectActiveUser(userId);
  };

  return (
    <div
      className={`qj-backdrop${userSwitcherOpen ? ' open' : ''}`}
      data-testid="user-switcher-backdrop"
      hidden={!userSwitcherOpen}
      aria-hidden={!userSwitcherOpen}
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      {userSwitcherOpen && (
        <div
          className="qj-modal"
          role="dialog"
          aria-modal="true"
          aria-label="Switch Active User"
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              e.preventDefault();
              handleClose();
            }
          }}
        >
          <div className="qj-head">
            <span>👤</span>
            <input
              type="text"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search roster by name, role, or team..."
            />
            <button type="button" className="btn btn-ghost btn-xs" onClick={handleClose}>
              Esc
            </button>
          </div>
          <div className="qj-list" style={{ maxHeight: 420 }}>
            {showAdmin && (
              <>
                <div className="user-switcher-group">System Access (Not in Team Roster)</div>
                <button
                  type="button"
                  className={`qj-item${activeUser.kind === 'admin' ? ' active' : ''}`}
                  onClick={() => handleSelect('admin')}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span className="user-avatar is-admin">🛡️</span>
                    <span>
                      <strong>Administrator</strong>
                      <div style={{ fontSize: 11, color: 'var(--text-soft)' }}>
                        Unrestricted view · Does not auto-filter screens or appear in team rosters
                      </div>
                    </span>
                  </span>
                  {activeUser.kind === 'admin' ? (
                    <span className="badge badge-approved">✓ Active</span>
                  ) : (
                    <span className="badge badge-standard">Unfiltered</span>
                  )}
                </button>
              </>
            )}

            {ORG_LEVELS.map((lv) => {
              const group = filteredRoster.filter((u) => u.level === lv);
              if (!group.length) return null;
              return (
                <React.Fragment key={lv}>
                  <div className="user-switcher-group">
                    {LEVEL_INFO[lv].plural} Roster ({group.length})
                  </div>
                  {group.map((u) => {
                    const isAct = activeUser.id === u.id;
                    return (
                      <button
                        key={u.id}
                        type="button"
                        className={`qj-item${isAct ? ' active' : ''}`}
                        onClick={() => handleSelect(u.id)}
                      >
                        <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <span className="user-avatar">{getUserInitials(u.name)}</span>
                          <span>
                            <strong>{u.name}</strong>{' '}
                            {u.isDeviation && (
                              <span className="badge badge-custom" style={{ fontSize: 10 }}>
                                Deviation
                              </span>
                            )}
                            <div style={{ fontSize: 11, color: 'var(--text-soft)' }}>
                              {u.roleName} · {u.unitName}
                            </div>
                          </span>
                        </span>
                        {isAct ? (
                          <span className="badge badge-approved">✓ Active</span>
                        ) : (
                          <LevelTag level={u.level} />
                        )}
                      </button>
                    );
                  })}
                </React.Fragment>
              );
            })}

            {!showAdmin && filteredRoster.length === 0 && (
              <div style={{ padding: 20, textAlign: 'center', color: 'var(--text-soft)', fontSize: 12.5 }}>
                No matching roster users found.
              </div>
            )}
          </div>
          <div className="qj-foot">
            <span>
              Roster users auto-filter all screens to their team · <strong>Administrator</strong> is unrestricted
            </span>
            <span style={{ color: 'var(--text-muted)' }}>Roadmap ToDo: RBAC</span>
          </div>
        </div>
      )}
    </div>
  );
};
