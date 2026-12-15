package com.tktkgg.selfcontrol.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

import com.tktkgg.selfcontrol.entity.Schedule;
import org.springframework.data.repository.query.Param;

import jakarta.persistence.LockModeType;

import java.util.UUID;
import java.util.List;
import java.time.DayOfWeek;
import java.util.Optional;

public interface ScheduleRepository extends JpaRepository<Schedule, UUID> {
    List<Schedule> findByUserId(UUID userId);
    List<Schedule> findByUserIdOrderByDayOfWeekAsc(UUID userId);
    Optional<Schedule> findByUserIdAndDayOfWeek(UUID userId, DayOfWeek dayOfWeek);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select s from Schedule s where s.id = :scheduleId")
    Optional<Schedule> findByIdForUpdate(
        @Param("scheduleId") UUID scheduleId
);
}
