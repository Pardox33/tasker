package com.nadia.tasker.exception;

import java.util.Map;

/** JSON body of every error. "errors" contains one message per invalid field (validation only). */
public record ApiError(int status, String message, Map<String, String> errors) {
}
