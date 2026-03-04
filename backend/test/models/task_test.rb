# == Schema Information
#
# Table name: tasks
#
#  id         :bigint           not null, primary key
#  completed  :boolean          default(FALSE), not null
#  deadline   :date
#  position   :integer          default(0), not null
#  title      :string           not null
#  created_at :datetime         not null
#  updated_at :datetime         not null
#
# Indexes
#
#  index_tasks_on_position  (position)
#
require "test_helper"

class TaskTest < ActiveSupport::TestCase
  test "valid task" do
    task = Task.new(title: "Valid task")
    assert task.valid?
  end

  test "completed defaults to false" do
    task = Task.create(title: "New task")
    assert_equal false, task.completed
  end

  test "title presence" do
    task = Task.new(completed: false)
    assert_not task.valid?
    assert_includes task.errors[:title], "can't be blank"
  end

  test "title blank" do
    task = Task.new(title: "")
    assert_not task.valid?
    assert_includes task.errors[:title], "can't be blank"
  end

  test "title too long" do
    task = Task.new(title: "a" * 201)
    assert_not task.valid?
    assert_includes task.errors[:title], "is too long (maximum is 200 characters)"
  end

  test "title max length" do
    task = Task.new(title: "a" * 200)
    assert task.valid?
  end

  test "position defaults to next available" do
    max_position = Task.unscoped.maximum(:position)
    task = Task.create!(title: "New positioned task")
    assert_equal max_position + 1, task.position
  end

  test "tasks are ordered by position" do
    tasks = Task.all
    positions = tasks.map(&:position)
    assert_equal positions.sort, positions
  end

  test "valid task with deadline" do
    task = Task.new(title: "Task with deadline", deadline: Date.today + 7)
    assert task.valid?
  end

  test "valid task without deadline" do
    task = Task.new(title: "Task without deadline")
    assert task.valid?
    assert_nil task.deadline
  end

  test "deadline is serialized as date" do
    task = Task.create!(title: "Task with date", deadline: Date.parse("2026-12-31"))
    task.reload
    assert_equal Date.parse("2026-12-31"), task.deadline
  end
end
