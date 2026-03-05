import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import App from '../App'
import { fetchTasks, updateTask } from '../services/api'

// Mock del servicio API
vi.mock('../services/api', () => ({
  fetchTasks: vi.fn().mockResolvedValue([]),
  createTask: vi.fn(),
  updateTask: vi.fn().mockResolvedValue({}),
  deleteTask: vi.fn(),
  reorderTasks: vi.fn().mockResolvedValue([])
}))

test('renders Todo List heading', () => {
  render(<App />)
  const heading = screen.getByRole('heading', { name: /todo list/i })
  expect(heading).toBeInTheDocument()
})

test('renders task form', () => {
  render(<App />)
  expect(screen.getByPlaceholderText(/nueva tarea/i)).toBeInTheDocument()
})

test('renders task list', () => {
  render(<App />)
  expect(screen.getByText(/no hay tareas/i)).toBeInTheDocument()
})

test('toggle calls updateTask with completed: true when task is not completed', async () => {
  fetchTasks.mockResolvedValue([{ id: 1, title: 'Test task', completed: false }])

  render(<App />)
  const checkbox = await screen.findByRole('checkbox')
  fireEvent.click(checkbox)

  await waitFor(() => {
    expect(updateTask).toHaveBeenCalledWith(1, { completed: true })
  })
})

test('toggle calls updateTask with completed: false when task is completed', async () => {
  fetchTasks.mockResolvedValue([{ id: 1, title: 'Test task', completed: true }])

  render(<App />)
  const checkbox = await screen.findByRole('checkbox')
  fireEvent.click(checkbox)

  await waitFor(() => {
    expect(updateTask).toHaveBeenCalledWith(1, { completed: false })
  })
})

test('editing a task calls updateTask with the new data', async () => {
  fetchTasks.mockResolvedValue([{ id: 1, title: 'Test task', completed: false, deadline: '2026-06-15' }])
  updateTask.mockResolvedValue({ id: 1, title: 'Updated task', completed: false, deadline: '2026-07-01' })

  render(<App />)
  const editButton = await screen.findByRole('button', { name: 'Editar' })
  fireEvent.click(editButton)

  const textInput = screen.getByDisplayValue('Test task')
  fireEvent.change(textInput, { target: { value: 'Updated task' } })

  const dateInput = screen.getByDisplayValue('2026-06-15')
  fireEvent.change(dateInput, { target: { value: '2026-07-01' } })

  fireEvent.click(screen.getByRole('button', { name: 'Guardar' }))

  await waitFor(() => {
    expect(updateTask).toHaveBeenCalledWith(1, { title: 'Updated task', deadline: '2026-07-01' })
  })
})
