package com.example.jobportal.exception;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.ResponseStatus;

import static org.assertj.core.api.Assertions.assertThat;

class UnauthorizedExceptionTest {

	@Test
	void preservesMessageAndUnauthorizedStatus() {
		UnauthorizedException exception = new UnauthorizedException("access denied");

		assertThat(exception).hasMessage("access denied");
		assertThat(UnauthorizedException.class.getAnnotation(ResponseStatus.class).value()).isEqualTo(HttpStatus.UNAUTHORIZED);
	}
}
