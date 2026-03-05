import { useState } from 'react'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'

function TaskItem({ task, onToggle, onDelete, onEdit }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging
  } = useSortable({ id: task.id })

  const [isEditing, setIsEditing] = useState(false)
  const [editTitle, setEditTitle] = useState('')
  const [editDeadline, setEditDeadline] = useState('')

  const style = {
    transform: CSS.Transform.toString(transform),
    transition
  }

  const todayStr = new Date().toISOString().split('T')[0]
  const isOverdue = task.deadline && !task.completed && task.deadline < todayStr

  const handleEdit = () => {
    setEditTitle(task.title)
    setEditDeadline(task.deadline || '')
    setIsEditing(true)
  }

  const handleSave = async () => {
    if (!editTitle.trim()) return
    await onEdit(task.id, { title: editTitle.trim(), deadline: editDeadline || null })
    setIsEditing(false)
  }

  const handleCancel = () => {
    setIsEditing(false)
  }

  if (isEditing) {
    return (
      <div
        ref={setNodeRef}
        style={style}
        className="task-item editing"
        {...attributes}
      >
        <span className="drag-handle" {...listeners}>⠿</span>
        <input
          type="text"
          value={editTitle}
          onChange={e => setEditTitle(e.target.value)}
          className="task-edit-input"
        />
        <input
          type="date"
          value={editDeadline}
          onChange={e => setEditDeadline(e.target.value)}
          className="task-edit-date"
        />
        <button onClick={handleSave} className="btn btn-save">Guardar</button>
        <button onClick={handleCancel} className="btn btn-cancel">Cancelar</button>
      </div>
    )
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`task-item${isDragging ? ' dragging' : ''}`}
      {...attributes}
    >
      <span className="drag-handle" {...listeners}>⠿</span>
      <input
        type="checkbox"
        checked={task.completed}
        onChange={() => onToggle(task.id)}
        className="task-checkbox"
      />
      <span className={task.completed ? 'task-title completed' : 'task-title'}>
        {task.title}
      </span>
      {task.deadline && (
        <span className={`task-deadline${isOverdue ? ' overdue' : ''}`}>
          {task.deadline}
        </span>
      )}
      <button onClick={handleEdit} className="btn btn-edit">Editar</button>
      <button
        onClick={() => onDelete(task.id)}
        className="btn btn-delete"
      >
        Eliminar
      </button>
    </div>
  )
}

export default TaskItem
