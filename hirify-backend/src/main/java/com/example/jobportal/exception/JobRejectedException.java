package com.example.jobportal.exception;

/** A completed moderation decision whose REJECTED status must commit. */
public class JobRejectedException extends BadRequestException {
    private static final long serialVersionUID = 1L;

    public JobRejectedException(String message) {
        super(message);
    }
}
