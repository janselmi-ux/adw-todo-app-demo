import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import TaskForm from '../components/TaskForm'

test('renders input and button', () => {
  render(<TaskForm onTaskCreated={() => {}} />)
  expect(screen.getByPlaceholderText(/nueva tarea/i)).toBeInTheDocument()
  expect(screen.getByRole('button', { name: /añadir/i })).toBeInTheDocument()
})

test('renders date input', () => {
  render(<TaskForm onTaskCreated={() => {}} />)
  expect(document.querySelector('input[type="date"]')).toBeInTheDocument()
})

test('calls onTaskCreated with { title, deadline } when form is submitted', async () => {
  const mockCreate = vi.fn().mockResolvedValue()
  render(<TaskForm onTaskCreated={mockCreate} />)

  const input = screen.getByPlaceholderText(/nueva tarea/i)
  const dateInput = document.querySelector('input[type="date"]')
  fireEvent.change(input, { target: { value: 'Test task' } })
  fireEvent.change(dateInput, { target: { value: '2026-12-31' } })
  fireEvent.submit(screen.getByRole('button'))

  await waitFor(() => {
    expect(mockCreate).toHaveBeenCalledWith({ title: 'Test task', deadline: '2026-12-31' })
  })
})

test('calls onTaskCreated with empty deadline when no date selected', async () => {
  const mockCreate = vi.fn().mockResolvedValue()
  render(<TaskForm onTaskCreated={mockCreate} />)

  const input = screen.getByPlaceholderText(/nueva tarea/i)
  fireEvent.change(input, { target: { value: 'Test task' } })
  fireEvent.submit(screen.getByRole('button'))

  await waitFor(() => {
    expect(mockCreate).toHaveBeenCalledWith({ title: 'Test task', deadline: '' })
  })
})

test('clears inputs after submission', async () => {
  const mockCreate = vi.fn().mockResolvedValue()
  render(<TaskForm onTaskCreated={mockCreate} />)

  const input = screen.getByPlaceholderText(/nueva tarea/i)
  const dateInput = document.querySelector('input[type="date"]')
  fireEvent.change(input, { target: { value: 'Test task' } })
  fireEvent.change(dateInput, { target: { value: '2026-12-31' } })
  fireEvent.submit(screen.getByRole('button'))

  await waitFor(() => {
    expect(input.value).toBe('')
    expect(dateInput.value).toBe('')
  })
})
