package com.tktkgg.selfcontrol.service.alarm;

import java.time.Clock;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.util.List;
import java.util.Optional;

import org.springframework.stereotype.Service;

import com.tktkgg.selfcontrol.dto.response.AlarmResponse;
import com.tktkgg.selfcontrol.dto.response.TaskResponse;
import com.tktkgg.selfcontrol.entity.Schedule;
import com.tktkgg.selfcontrol.entity.Task;
import com.tktkgg.selfcontrol.repository.ScheduleRepository;
import com.tktkgg.selfcontrol.repository.TaskRepository;
import com.tktkgg.selfcontrol.service.auth.AuthService;

@Service 
public class AlarmService {
    private static final ZoneId APP_ZONE = ZoneId.of("Asia/Tokyo");

    private final Clock clock;
    private final AuthService authService;
    private final ScheduleRepository scheduleRepository;
    private final TaskRepository taskRepository;

    public AlarmService(
        Clock clock,
        AuthService authService, 
        ScheduleRepository scheduleRepository,
        TaskRepository taskRepository
    ) {
        this.clock = clock;
        this.authService = authService;
        this.scheduleRepository = scheduleRepository;
        this.taskRepository = taskRepository;
    }

    private AlarmResponse convertAlarmResponse(Task task, OffsetDateTime nextStartAt) {
        TaskResponse taskResponse = new TaskResponse(
            task.getId(),
            task.getName(),
            task.getStartTime(),
            task.getEndTime(),
            task.getVersion()
        );

        return new AlarmResponse(
            taskResponse,
            nextStartAt
        );
    }

    public AlarmResponse getNextTask() {
        ZonedDateTime now = ZonedDateTime.now(clock.withZone(APP_ZONE));
        LocalDate today = now.toLocalDate();
        LocalTime currentTime = now.toLocalTime();
        DayOfWeek dayOfWeek = today.getDayOfWeek();

        for (int i = 0; i <= 7; i++) {
            DayOfWeek targetDay = dayOfWeek.plus(i);

            Optional<Schedule> scheduleOptional = scheduleRepository.findByUserIdAndDayOfWeek(
                authService.getCurrentUserId(), targetDay
            );

            if (scheduleOptional.isEmpty()) continue;

            Schedule schedule = scheduleOptional.get();
    
            List<Task> tasks = taskRepository.findByScheduleIdOrderByStartTimeAsc(schedule.getId());
    
            if (i == 0) {
                for (Task task : tasks) {
                    if (task.getStartTime().isAfter(currentTime)) {
                        OffsetDateTime nextStartAt = today
                            .atTime(task.getStartTime())
                            .atZone(APP_ZONE)
                            .toOffsetDateTime();
                
                        return convertAlarmResponse(task, nextStartAt);
                    }
                }
            } else {
                if (!tasks.isEmpty()) {
                    Task task = tasks.getFirst();
                    LocalDate nextDate = today.plusDays(i);

                    OffsetDateTime nextStartAt = nextDate
                        .atTime(task.getStartTime())
                        .atZone(APP_ZONE)
                        .toOffsetDateTime();

                    return convertAlarmResponse(task, nextStartAt);
                } 
            }
        }
        return new AlarmResponse(
            null,
            null
        );
    }
}
