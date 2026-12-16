package com.tktkgg.selfcontrol.service.schedule;

import java.time.LocalTime;
import java.time.DayOfWeek;
import java.util.List;
import java.util.Objects;
import java.util.UUID;

import org.springframework.stereotype.Service;

import com.tktkgg.selfcontrol.entity.Task;
import com.tktkgg.selfcontrol.repository.TaskRepository;
import com.tktkgg.selfcontrol.service.auth.AuthService;

import jakarta.transaction.Transactional;

import com.tktkgg.selfcontrol.repository.ScheduleRepository;
import com.tktkgg.selfcontrol.entity.Schedule;
import com.tktkgg.selfcontrol.exception.ApiException;
import java.time.DateTimeException;

@Service
public class TaskService  {
    private final TaskRepository taskRepository;
    private final ScheduleRepository scheduleRepository;
    private final AuthService authService;

    public TaskService(TaskRepository taskRepository, ScheduleRepository scheduleRepository, AuthService authService) {
        this.taskRepository = taskRepository;
        this.scheduleRepository = scheduleRepository;
        this.authService = authService;
    }

    private boolean isValidTime(
        LocalTime startTime,
        LocalTime endTime,
        UUID scheduleId,
        UUID excludeTaskId
    ) {
        if (!startTime.isBefore(endTime)) {
            return false;
        }
    
        List<Task> tasks = taskRepository.findByScheduleId(scheduleId);
    
        return tasks.stream()
            // 編集時は自分自身を比較対象から除外する
            .filter(task ->
                excludeTaskId == null || !excludeTaskId.equals(task.getId())
            )
            .noneMatch(task ->
                startTime.isBefore(task.getEndTime())
                    && task.getStartTime().isBefore(endTime)
            );
    }

    @Transactional
    public void createTask(
        int dayOfWeek,
        int startHour,
        int startMinute,
        int endHour,
        int endMinute,
        String name
    ) {
        LocalTime startTime = toLocalTime(startHour, startMinute);
        LocalTime endTime = toLocalTime(endHour, endMinute);

        Schedule schedule = 
            scheduleRepository.findByUserIdAndDayOfWeek(
                authService.getCurrentUserId(), toDayOfWeek(dayOfWeek)
            ).orElseThrow(() -> 
                ApiException.notFound("SCHEDULE_NOT_FOUND", "Schedule not found.")
            );
        
        schedule = scheduleRepository.findByIdForUpdate(schedule.getId())
            .orElseThrow(() ->
                ApiException.notFound("SCHEDULE_NOT_FOUND", "Schedule not found.")
            );
        
        if (!isValidTime(startTime, endTime, schedule.getId(), null)) {
            throw ApiException.badRequest(
                "INVALID_TASK_TIME",
                "Start time must be before end time and tasks must not overlap."
            );
        }

        Task task = new Task();
        task.setSchedule(schedule);
        task.setStartTime(startTime);
        task.setEndTime(endTime);
        task.setName(name);
        taskRepository.save(task);
    }

    @Transactional 
    public void updateTask(
        UUID taskId,
        int startHour,
        int startMinute,
        int endHour,
        int endMinute,
        String name,
        Long expectedVersion
    ) {
        UUID scheduleId = taskRepository.findScheduleIdByTaskId(taskId)
            .orElseThrow(() ->
                ApiException.notFound("TASK_NOT_FOUND", "Task not found.")
            );
        
        Schedule lockedSchedule = scheduleRepository.findByIdForUpdate(scheduleId)
            .orElseThrow(() ->
                ApiException.notFound("SCHEDULE_NOT_FOUND", "Schedule not found.")
            );

        Task task = taskRepository.findById(taskId).orElseThrow(() -> 
            ApiException.notFound("TASK_NOT_FOUND", "Task not found.")
        );

        requireTaskOwner(task);

        if (!Objects.equals(task.getVersion(), expectedVersion)) {
            throw ApiException.conflict(
                "RESOURCE_VERSION_CONFLICT",
                "This task was changed. Reload it before updating."
            );
        }

        LocalTime startTime = toLocalTime(startHour, startMinute);
        LocalTime endTime = toLocalTime(endHour, endMinute);

        if (!isValidTime(startTime, endTime, lockedSchedule.getId(), task.getId())) {
            throw ApiException.badRequest(
                "INVALID_TASK_TIME",
                "Start time must be before end time and tasks must not overlap."
            );
        }

        task.setStartTime(startTime);
        task.setEndTime(endTime);
        task.setName(name);

        taskRepository.save(task);
    }

    @Transactional
    public void deleteTask(UUID taskId) {

        UUID scheduleId = taskRepository.findScheduleIdByTaskId(taskId)
            .orElseThrow(() ->
                ApiException.notFound("TASK_NOT_FOUND", "Task not found.")
            );
        
        scheduleRepository.findByIdForUpdate(scheduleId)
            .orElseThrow(() ->
                ApiException.notFound("SCHEDULE_NOT_FOUND", "Schedule not found.")
            );

        Task task = taskRepository.findById(taskId).orElseThrow(() -> 
            ApiException.notFound("TASK_NOT_FOUND", "Task not found.")
        );

        requireTaskOwner(task);

        taskRepository.delete(task);
    }

    private void requireTaskOwner(Task task) {
        if (!task.getSchedule().getUser().getId().equals(authService.getCurrentUserId())) {
            throw ApiException.forbidden(
                "TASK_ACCESS_DENIED",
                "You do not have permission to modify this task."
            );
        }
    }

    private LocalTime toLocalTime(int hour, int minute) {
        try {
            return LocalTime.of(hour, minute);
        } catch (DateTimeException exception) {
            throw ApiException.badRequest(
                "INVALID_TASK_TIME",
                "A task time is invalid."
            );
        }
    }

    private DayOfWeek toDayOfWeek(int dayOfWeek) {
        if (dayOfWeek < 0 || dayOfWeek > 6) {
            throw ApiException.badRequest(
                "INVALID_DAY_OF_WEEK",
                "dayOfWeek must be between 0 and 6."
            );
        }
        return DayOfWeek.values()[dayOfWeek];
    }

}
