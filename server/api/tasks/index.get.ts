export default defineEventHandler(async (event) => {
  const db = useDB()

  // Get current semester (latest by start_date)
  const semesterResult = await db.execute(
    'SELECT id, display_name as displayName, passing_threshold as passingThreshold FROM semesters ORDER BY start_date DESC LIMIT 1'
  )
  const semester = semesterResult.rows[0]
  if (!semester) {
    return { semester: null, totalTasks: 0, passedCount: 0, tasks: [] }
  }

  // Get all tasks for current semester
  const tasksResult = await db.execute({
    sql: 'SELECT id, serial_num, title, slug, unlock_time, submission_deadline, online_editor_link FROM tasks WHERE semester_id = ? ORDER BY serial_num ASC',
    args: [semester.id as string]
  })

  // Try to resolve the authenticated student
  const student = await resolveStudent(event)
  const studentId = student?.id ?? null

  // Get task states for this student
  const taskStates: Record<string, string> = {}
  let passedCount = 0
  if (studentId) {
    const statesResult = await db.execute({
      sql: 'SELECT task_id, status FROM student_task_states WHERE student_id = ?',
      args: [studentId]
    })
    for (const row of statesResult.rows) {
      taskStates[row.task_id as string] = row.status as string
      if (row.status === 'PASSED') passedCount++
    }
  }

  const tasks = tasksResult.rows.map(task => ({
    id: task.id as string,
    serialNum: Number(task.serial_num),
    title: task.title as string,
    slug: task.slug as string,
    unlockTime: parseDbTimestamp(task.unlock_time as string).toISOString(),
    submissionDeadline: parseDbTimestamp(task.submission_deadline as string).toISOString(),
    onlineEditorLink: task.online_editor_link as string,
    status: taskStates[task.id as string] ?? 'NOT_COMPLETED'
  }))

  return {
    semester: {
      id: semester.id as string,
      displayName: semester.displayName as string,
      passingThreshold: Number(semester.passingThreshold)
    },
    totalTasks: tasks.length,
    passedCount,
    tasks
  }
})
