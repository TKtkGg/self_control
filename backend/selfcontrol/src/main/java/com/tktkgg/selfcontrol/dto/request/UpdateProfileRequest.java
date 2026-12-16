package com.tktkgg.selfcontrol.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record UpdateProfileRequest(
    @NotBlank
    @Size(max = 20)
    String username, 

    @Size(max = 2 * 1024 * 1024)
    byte[] icon, 

    @Size(max = 500)
    String selfIntroduce,

    @NotNull 
    Long expectedUserVersion,

    @NotNull
    Long expectedProfileVersion
) {}
