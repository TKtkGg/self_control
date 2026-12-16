package com.tktkgg.selfcontrol.repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.tktkgg.selfcontrol.entity.Task;

public interface TaskRepository extends JpaRepository<Task, UUID> {
    List<Task> findByScheduleId(UUID scheduleId);
    List<Task> findByScheduleIdOrderByStartTimeAsc(UUID scheduleId);

    @Query("select t.schedule.id from Task t where t.id = :taskId")
    Optional<UUID> findScheduleIdByTaskId(@Param("taskId") UUID taskId);
}
