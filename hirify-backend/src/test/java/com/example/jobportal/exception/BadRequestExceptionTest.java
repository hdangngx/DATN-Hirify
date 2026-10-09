package com.example.jobportal.exception;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.ResponseStatus;

import static org.assertj.core.api.Assertions.assertThat;

class BadRequestExceptionTest {

	@Test
	void preservesMessageAndBadRequestStatus() {
		BadRequestException exception = new BadRequestException("invalid request");

		assertThat(exception).hasMessage("invalid request");
		assertThat(BadRequestException.class.getAnnotation(ResponseStatus.class).value()).isEqualTo(HttpStatus.BAD_REQUEST);
	}
}
