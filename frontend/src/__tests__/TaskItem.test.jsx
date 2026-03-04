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
  render(<TaskItem task={mockTask} onToggle={() => {}} onDelete={() => {}} />)
  expect(screen.getByText('Test task')).toBeInTheDocument()
})

test('shows checked checkbox when task is completed', () => {
  const completedTask = { ...mockTask, completed: true }
  render(<TaskItem task={completedTask} onToggle={() => {}} onDelete={() => {}} />)

  const checkbox = screen.getByRole('checkbox')
  expect(checkbox).toBeChecked()
})

test('calls onToggle when checkbox is clicked', () => {
  const mockToggle = vi.fn()
  render(<TaskItem task={mockTask} onToggle={mockToggle} onDelete={() => {}} />)

  fireEvent.click(screen.getByRole('checkbox'))
  expect(mockToggle).toHaveBeenCalledWith(1)
})

test('calls onDelete when delete button is clicked', () => {
  const mockDelete = vi.fn()
  render(<TaskItem task={mockTask} onToggle={() => {}} onDelete={mockDelete} />)

  fireEvent.click(screen.getByRole('button', { name: /eliminar/i }))
  expect(mockDelete).toHaveBeenCalledWith(1)
})

test('renders drag handle', () => {
  render(<TaskItem task={mockTask} onToggle={() => {}} onDelete={() => {}} />)
  const handle = document.querySelector('.drag-handle')
  expect(handle).toBeInTheDocument()
})

test('shows deadline when task has deadline', () => {
  const taskWithDeadline = { ...mockTask, deadline: '2026-12-31' }
  render(<TaskItem task={taskWithDeadline} onToggle={() => {}} onDelete={() => {}} />)
  expect(screen.getByText('2026-12-31')).toBeInTheDocument()
})

test('does not show deadline when task has no deadline', () => {
  render(<TaskItem task={mockTask} onToggle={() => {}} onDelete={() => {}} />)
  expect(document.querySelector('.task-deadline')).not.toBeInTheDocument()
})

test('applies overdue class when deadline is past and task is not completed', () => {
  const overdueTask = { ...mockTask, deadline: '2020-01-01', completed: false }
  render(<TaskItem task={overdueTask} onToggle={() => {}} onDelete={() => {}} />)
  expect(document.querySelector('.task-deadline.overdue')).toBeInTheDocument()
})

test('does not apply overdue class when task is completed with past deadline', () => {
  const completedOverdueTask = { ...mockTask, deadline: '2020-01-01', completed: true }
  render(<TaskItem task={completedOverdueTask} onToggle={() => {}} onDelete={() => {}} />)
  expect(document.querySelector('.task-deadline.overdue')).not.toBeInTheDocument()
})
