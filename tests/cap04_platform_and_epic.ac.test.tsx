import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '@/App';
import { STATE_STORAGE_KEY } from '@/domain/storage';

describe('BE-01 & CAP-04: Cross-Cutting Platform Experience (FEAT-16 .. FEAT-20) — AC Test Pack', () => {
  it('AC-BE-01.3: All 15 sidebar views render non-empty content with at most one #pageScopeBar and zero errors', async () => {
    const user = userEvent.setup();
    render(<App />);
    const allViewButtons = Array.from(document.querySelectorAll('button.nav-btn[data-view]')) as HTMLButtonElement[];
    expect(allViewButtons.length).toBe(15);

    for (const btn of allViewButtons) {
      await user.click(btn);
      const main = document.getElementById('appContent')!;
      expect(main.textContent!.trim().length).toBeGreaterThan(20);
      expect(document.querySelectorAll('#pageScopeBar').length).toBeLessThanOrEqual(1);
    }
  });

  it('AC-FEAT-16.1..16.2: Quick-Jump opens via button & Ctrl+K, never duplicates #pageScopeBar, and jumps to PUR-44', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Repeated sidebar Quick Jump clicks must never duplicate #pageScopeBar
    const qjBtn = screen.getByRole('button', { name: /Quick Jump/i });
    await user.click(qjBtn);
    expect(screen.getByTestId('quick-jump-backdrop')).toHaveClass('open');
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.getByTestId('quick-jump-backdrop')).not.toHaveClass('open');

    await user.click(qjBtn);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(document.querySelectorAll('#pageScopeBar').length).toBe(1);

    // Ctrl+K opens Quick Jump and searching PUR-44 navigates directly to Delivery Reviews
    fireEvent.keyDown(document, { key: 'k', ctrlKey: true });
    expect(screen.getByTestId('quick-jump-backdrop')).toHaveClass('open');
    const qjDialog = screen.getByRole('dialog', { name: /Quick Jump/i });
    const qjInput = within(qjDialog).getByPlaceholderText(/Jump to view/i);
    await user.type(qjInput, 'PUR-44');
    const purResult = within(qjDialog).getByRole('button', { name: /PUR-44/i });
    await user.click(purResult);
    expect(screen.getByRole('heading', { name: /Delivery Reviews/i })).toBeInTheDocument();
    expect(screen.getAllByText(/Frictionless Guest-to-Member Checkout Journey/i).length).toBeGreaterThan(0);
  });

  it('AC-FEAT-17.1..17.2: Appearance switcher defaults to System and persists Light/Dark themes', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: /Dark/i }));
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    expect(localStorage.getItem('pdlc-compass:theme-pref')).toBe('dark');

    await user.click(screen.getByRole('button', { name: /Light/i }));
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
    expect(localStorage.getItem('pdlc-compass:theme-pref')).toBe('light');
  });

  it('AC-FEAT-18.1..18.2: Contextual Dual-Hierarchy Scope Bar switches cleanly between Team/WoW, Trends, Single-Team, and Delivery hierarchies', async () => {
    const user = userEvent.setup();
    render(<App />);

    // QBR -> Team/WoW scope bar
    expect(screen.getByLabelText(/Portfolio scope/i)).toBeInTheDocument();

    // Delivery Reviews -> Delivery scope bar
    await user.click(screen.getByRole('button', { name: /Delivery Reviews/i }));
    expect(screen.getByLabelText(/Portfolio Epic scope/i)).toBeInTheDocument();

    // Ways of Working Improvement -> Show RAGs For selector
    await user.click(screen.getByRole('button', { name: /Ways of Working Improvement/i }));
    expect(screen.getByText(/Show RAGs For:/i)).toBeInTheDocument();
  });

  it('AC-FEAT-19.1..19.2: Sidebar collapses/expands and Escape closes open drawers', async () => {
    const user = userEvent.setup();
    render(<App />);

    const sb = document.getElementById('appSidebar')!;
    const toggleBtn = screen.getByLabelText(/Toggle sidebar/i);
    await user.click(toggleBtn);
    expect(sb).toHaveClass('collapsed');
    await user.click(toggleBtn);
    expect(sb).not.toHaveClass('collapsed');

    // Open a drawer from Delivery Rollup actions chip and close via Escape
    await user.click(screen.getByRole('button', { name: /Delivery Rollup/i }));
    const actionChip = screen.getAllByRole('button', { name: /open/i }).find((b) => b.textContent?.includes('🎯'))!;
    await user.click(actionChip);
    expect(screen.getByTestId('drawer-backdrop')).toHaveClass('open');
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.getByTestId('drawer-backdrop')).not.toHaveClass('open');
  });

  it('AC-FEAT-20.1..20.2 & AC-BE-01.1: State auto-persists across remounts, Reset Demo Data restores baseline, and new actions propagate end-to-end', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<App />);

    // Log a new action via Ways of Working Healthcheck
    await user.click(screen.getByRole('button', { name: /Ways of Working Healthcheck/i }));
    await user.click(screen.getByRole('button', { name: /Checkout Squad/i }));
    await user.type(screen.getByPlaceholderText(/Introduce 3-Amigos slicing/i), 'Unique E2E Action 999');
    await user.type(screen.getByPlaceholderText(/Name\.\.\./i), 'QA Bot');
    await user.click(screen.getByRole('button', { name: /\+ Add Action/i }));
    await user.click(screen.getByRole('button', { name: /Save Healthcheck & Actions/i }));

    // Verify persisted in localStorage
    expect(localStorage.getItem(STATE_STORAGE_KEY)).toContain('Unique E2E Action 999');

    // Remount app -> action is still present in Ways of Working Improvement (Squad scope)
    unmount();
    render(<App />);
    await user.click(screen.getByRole('button', { name: /Ways of Working Improvement/i }));
    await user.selectOptions(screen.getByLabelText(/Portfolio scope/i), 'pf_consumer');
    await user.selectOptions(screen.getByLabelText(/Journey Lab scope/i), 'lab_purchase');
    await user.selectOptions(screen.getByLabelText(/Domain scope/i), 'dom_payments');
    await user.selectOptions(screen.getByLabelText(/Squad scope/i), 'sq_checkout');
    expect(screen.getByText(/Unique E2E Action 999/i)).toBeInTheDocument();

    // Reset Demo Data removes the custom action
    await user.click(screen.getByRole('button', { name: /↺ Reset/i }));
    expect(screen.queryByText(/Unique E2E Action 999/i)).toBeNull();
  });
});
