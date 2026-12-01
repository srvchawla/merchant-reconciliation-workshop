package com.example.reconciliation;

import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.HttpRequestMethodNotSupportedException;
import org.springframework.web.servlet.resource.NoResourceFoundException;

@RestControllerAdvice
public class ApiExceptionHandler {
    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<Models.ApiError> malformedJson(HttpMessageNotReadableException exception) {
        return ResponseEntity.badRequest().body(new Models.ApiError("BAD_REQUEST", "A valid JSON body is required"));
    }

    @ExceptionHandler(NoResourceFoundException.class)
    public ResponseEntity<Models.ApiError> notFound(NoResourceFoundException exception) {
        return ResponseEntity.status(404).body(new Models.ApiError("NOT_FOUND", "Resource not found"));
    }

    @ExceptionHandler(HttpRequestMethodNotSupportedException.class)
    public ResponseEntity<Models.ApiError> methodNotAllowed(HttpRequestMethodNotSupportedException exception) {
        return ResponseEntity.status(405).body(new Models.ApiError("METHOD_NOT_ALLOWED", "Method not allowed"));
    }
}
