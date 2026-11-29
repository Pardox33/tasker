package com.nadia.tasker.controller;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

/** Public route used by Docker (HEALTHCHECK), by Compose and by the deployment script. */
@RestController
public class HealthController {

    private final String version;

    public HealthController(@Value("${app.version:dev}") String version) {
        this.version = version;
    }

    @GetMapping("/health")
    public Map<String, String> health() {
        return Map.of("status", "UP", "version", version);
    }
}
