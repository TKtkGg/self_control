package com.tktkgg.selfcontrol.dto.response;

import java.time.OffsetDateTime;

public record AlarmResponse(
    TaskResponse task,
    OffsetDateTime nextStartAt
) {}
