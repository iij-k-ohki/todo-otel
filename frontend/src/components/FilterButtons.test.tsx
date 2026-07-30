import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';
import FilterButtons from './FilterButtons';

describe('FilterButtons', () => {
  test.each([
    ['All', 'all'],
    ['Active', 'active'],
    ['Completed', 'completed'],
  ] as const)('selects the %s filter', (buttonName, filter) => {
    const onFilterChange = vi.fn();
    render(
      <FilterButtons currentFilter="all" onFilterChange={onFilterChange} />,
    );

    fireEvent.click(screen.getByRole('button', { name: buttonName }));

    expect(onFilterChange).toHaveBeenCalledWith(filter);
  });
});
