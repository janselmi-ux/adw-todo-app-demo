import { render, screen, fireEvent } from '@testing-library/react'
import TaskItem from '../components/TaskItem'

vi.mock('@dnd-kit/sortable', () => ({
  useSortable: () => ({
    attributes: {},
    listeners: {},
    setNodeRef: () => {},
    transform: null,
    transition: null,
    isDragging: false
  })
}))

vi.mock('@dnd-kit/utilities', () => ({
  CSS: {
    Transform: {
      toString: () => undefined
    }
  }
}))

const mockTask = {
  id: 1,
  title: 'Test task',
  completed: false
}

test('renders task with title', () => {
  render(<TaskItem task={mockTask} onToggle={() => {}} onDelete={() => {}} onEdit={() => {}} />)
  expect(screen.getByText('Test task')).toBeInTheDocument()
})

test('shows checked checkbox when task is completed', () => {
  const completedTask = { ...mockTask, completed: true }
  render(<TaskItem task={completedTask} onToggle={() => {}} onDelete={() => {}} onEdit={() => {}} />)

  const checkbox = screen.getByRole('checkbox')
  expect(checkbox).toBeChecked()
})

test('calls onToggle when checkbox is clicked', () => {
  const mockToggle = vi.fn()
  render(<TaskItem task={mockTask} onToggle={mockToggle} onDelete={() => {}} onEdit={() => {}} />)

  fireEvent.click(screen.getByRole('checkbox'))
  expect(mockToggle).toHaveBeenCalledWith(1)
})

test('calls onDelete when delete button is clicked', () => {
  const mockDelete = vi.fn()
  render(<TaskItem task={mockTask} onToggle={() => {}} onDelete={mockDelete} onEdit={() => {}} />)

  fireEvent.click(screen.getByRole('button', { name: /eliminar/i }))
  expect(mockDelete).toHaveBeenCalledWith(1)
})

test('renders drag handle', () => {
  render(<TaskItem task={mockTask} onToggle={() => {}} onDelete={() => {}} onEdit={() => {}} />)
  const handle = document.querySelector('.drag-handle')
  expect(handle).toBeInTheDocument()
})

test('shows deadline when task has deadline', () => {
  const taskWithDeadline = { ...mockTask, deadline: '2026-12-31' }
  render(<TaskItem task={taskWithDeadline} onToggle={() => {}} onDelete={() => {}} onEdit={() => {}} />)
  expect(screen.getByText('2026-12-31')).toBeInTheDocument()
})

test('does not show deadline when task has no deadline', () => {
  render(<TaskItem task={mockTask} onToggle={() => {}} onDelete={() => {}} onEdit={() => {}} />)
  expect(document.querySelector('.task-deadline')).not.toBeInTheDocument()
})

test('applies overdue class when deadline is past and task is not completed', () => {
  const overdueTask = { ...mockTask, deadline: '2020-01-01', completed: false }
  render(<TaskItem task={overdueTask} onToggle={() => {}} onDelete={() => {}} onEdit={() => {}} />)
  expect(document.querySelector('.task-deadline.overdue')).toBeInTheDocument()
})

test('does not apply overdue class when task is completed with past deadline', () => {
  const completedOverdueTask = { ...mockTask, deadline: '2020-01-01', completed: true }
  render(<TaskItem task={completedOverdueTask} onToggle={() => {}} onDelete={() => {}} onEdit={() => {}} />)
  expect(document.querySelector('.task-deadline.overdue')).not.toBeInTheDocument()
})

test('renders Editar button', () => {
  render(<TaskItem task={mockTask} onToggle={() => {}} onDelete={() => {}} onEdit={() => {}} />)
  expect(screen.getByRole('button', { name: /editar/i })).toBeInTheDocument()
})

test('clicking Editar shows edit inputs with current values', () => {
  const taskWithDeadline = { ...mockTask, deadline: '2026-06-15' }
  render(<TaskItem task={taskWithDeadline} onToggle={() => {}} onDelete={() => {}} onEdit={() => {}} />)

  fireEvent.click(screen.getByRole('button', { name: /editar/i }))

  const textInput = screen.getByDisplayValue('Test task')
  expect(textInput).toBeInTheDocument()
  const dateInput = screen.getByDisplayValue('2026-06-15')
  expect(dateInput).toBeInTheDocument()
})

test('clicking Editar shows Guardar and Cancelar buttons', () => {
  render(<TaskItem task={mockTask} onToggle={() => {}} onDelete={() => {}} onEdit={() => {}} />)

  fireEvent.click(screen.getByRole('button', { name: /editar/i }))

  expect(screen.getByRole('button', { name: /guardar/i })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: /cancelar/i })).toBeInTheDocument()
})

test('clicking Cancelar returns to view mode without calling onEdit', () => {
  const mockEdit = vi.fn()
  render(<TaskItem task={mockTask} onToggle={() => {}} onDelete={() => {}} onEdit={mockEdit} />)

  fireEvent.click(screen.getByRole('button', { name: /editar/i }))
  fireEvent.click(screen.getByRole('button', { name: /cancelar/i }))

  expect(mockEdit).not.toHaveBeenCalled()
  expect(screen.getByText('Test task')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: /editar/i })).toBeInTheDocument()
})

test('clicking Guardar with valid title calls onEdit with edited values', () => {
  const mockEdit = vi.fn()
  const taskWithDeadline = { ...mockTask, deadline: '2026-06-15' }
  render(<TaskItem task={taskWithDeadline} onToggle={() => {}} onDelete={() => {}} onEdit={mockEdit} />)

  fireEvent.click(screen.getByRole('button', { name: /editar/i }))

  const textInput = screen.getByDisplayValue('Test task')
  fireEvent.change(textInput, { target: { value: 'Updated task' } })

  fireEvent.click(screen.getByRole('button', { name: /guardar/i }))

  expect(mockEdit).toHaveBeenCalledWith(1, { title: 'Updated task', deadline: '2026-06-15' })
})

test('clicking Guardar with empty title does not call onEdit', () => {
  const mockEdit = vi.fn()
  render(<TaskItem task={mockTask} onToggle={() => {}} onDelete={() => {}} onEdit={mockEdit} />)

  fireEvent.click(screen.getByRole('button', { name: /editar/i }))

  const textInput = screen.getByDisplayValue('Test task')
  fireEvent.change(textInput, { target: { value: '   ' } })

  fireEvent.click(screen.getByRole('button', { name: /guardar/i }))

  expect(mockEdit).not.toHaveBeenCalled()
})

test('clicking Guardar with cleared deadline sends deadline: null', () => {
  const mockEdit = vi.fn()
  const taskWithDeadline = { ...mockTask, deadline: '2026-06-15' }
  render(<TaskItem task={taskWithDeadline} onToggle={() => {}} onDelete={() => {}} onEdit={mockEdit} />)

  fireEvent.click(screen.getByRole('button', { name: /editar/i }))

  const dateInput = screen.getByDisplayValue('2026-06-15')
  fireEvent.change(dateInput, { target: { value: '' } })

  fireEvent.click(screen.getByRole('button', { name: /guardar/i }))

  expect(mockEdit).toHaveBeenCalledWith(1, { title: 'Test task', deadline: null })
})
