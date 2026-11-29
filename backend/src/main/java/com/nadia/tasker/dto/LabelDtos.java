package com.nadia.tasker.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public final class LabelDtos {

    private LabelDtos() {
    }

    public record LabelRequest(
            @NotBlank @Size(max = 50) String name,
            @NotBlank @Pattern(regexp = "^#[0-9a-fA-F]{6}$", message = "must look like #e03131") String color) {
    }

    public record LabelResponse(Long id, String name, String color) {
    }
}
