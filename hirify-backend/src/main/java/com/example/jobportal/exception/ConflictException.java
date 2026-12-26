package com.example.jobportal.exception;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.ResponseStatus;

@ResponseStatus(HttpStatus.CONFLICT)
public class ConflictException extends RuntimeException {

    private static final long serialVersionUID = 1L;

    public static final String JOB_HAS_RELATED_INTERVIEWS =
            "Không thể xóa tin tuyển dụng vì đã có lịch phỏng vấn liên quan. Vui lòng đóng tin tuyển dụng thay thế.";

    public ConflictException(String message) {
        super(message);
    }
}
