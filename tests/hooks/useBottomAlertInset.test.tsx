import { describe, it, expect, afterEach } from 'vitest';
import { render, waitFor } from '@testing-library/react';
import { useBottomAlertInset, BOTTOM_ALERT_VAR } from '../../app/hooks/useBottomAlertInset';

function Probe() {
  useBottomAlertInset();
  return null;
}

const inset = () => document.documentElement.style.getPropertyValue(BOTTOM_ALERT_VAR);

afterEach(() => {
  document.querySelectorAll('salla-bottom-alert').forEach((el) => el.remove());
});

describe('useBottomAlertInset', () => {
  it('follows the alert Salla adds and removes after load', async () => {
    render(<Probe />);
    const alert = document.createElement('salla-bottom-alert');
    alert.getBoundingClientRect = () => ({ height: 158 }) as DOMRect;
    document.body.appendChild(alert);
    await waitFor(() => expect(inset()).toBe('158px'));
    alert.remove();
    await waitFor(() => expect(inset()).toBe('0px'));
  });

  it('clears the variable on unmount', () => {
    const view = render(<Probe />);
    view.unmount();
    expect(inset()).toBe('');
  });
});
