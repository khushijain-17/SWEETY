import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import ReadingForm from './ReadingForm.jsx';

afterEach(cleanup);

// Renders the form with a fake request function, so no server is needed.
function setup({ request = vi.fn().mockResolvedValue({}), editing = null } = {}) {
  const onSaved = vi.fn();
  render(
    <ReadingForm date="2026-10-15" editing={editing} request={request} onSaved={onSaved} onCancel={vi.fn()} />
  );
  return { request, onSaved, user: userEvent.setup() };
}

const valueBox = () => screen.getByLabelText('Value (mg/dl)');
const addButton = () => screen.getByRole('button', { name: 'Add reading' });

describe('ReadingForm', () => {
  it('asks for a value and does not call the server', async () => {
    const { user, request } = setup();
    await user.click(addButton());
    expect(screen.getByRole('alert').textContent).toBe('Please enter a glucose value.');
    expect(request).not.toHaveBeenCalled();
  });

  it.each(['39', '601'])('rejects %s as out of range', async (value) => {
    const { user, request } = setup();
    await user.type(valueBox(), value);
    await user.click(addButton());
    expect(screen.getByRole('alert').textContent).toBe('Value must be between 40 and 600 mg/dl.');
    expect(request).not.toHaveBeenCalled();
  });

  it('sends a valid reading to the server', async () => {
    const { user, request, onSaved } = setup();
    await user.selectOptions(screen.getByLabelText('Time slot'), 'after_lunch');
    await user.type(valueBox(), '120');
    await user.click(addButton());
    expect(request).toHaveBeenCalledWith('/readings', {
      method: 'POST',
      body: { date: '2026-10-15', slot: 'after_lunch', value: '120' },
    });
    expect(onSaved).toHaveBeenCalledWith('2026-10-15');
  });

  it('shows the error message from the server', async () => {
    const message = 'You already have an After lunch reading for this date.';
    const { user, onSaved } = setup({ request: vi.fn().mockRejectedValue(new Error(message)) });
    await user.type(valueBox(), '120');
    await user.click(addButton());
    expect((await screen.findByRole('alert')).textContent).toBe(message);
    expect(onSaved).not.toHaveBeenCalled();
  });

  it('updates the reading when editing', async () => {
    const editing = { id: 7, date: '2026-10-15', slot: 'after_dinner', value: 150 };
    const { user, request } = setup({ editing });
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(request).toHaveBeenCalledWith('/readings/7', expect.objectContaining({ method: 'PUT' }));
  });
});
